-- Wat Prem Pracha V4. Run on existing database after migrations 01-03.
-- Transactional, rerunnable. No records deleted, no permissions for private data expanded.
BEGIN;
-- Replace the client-side UUID blacklist with an explicit review state.
-- Mark known legacy fixtures ONCE, on first installation of each column.
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT * FROM (VALUES
  ('halls','d3e0a000',3),('funerals','d3e0c000',3),
  ('ceremonies','d3e0d000',5),('services','d3e0e000',6),
  ('announcements','d3e0f000',3)
 ) AS v(tab,prefix,n)
 LOOP
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=r.tab AND column_name='review_required') THEN
   EXECUTE format('ALTER TABLE public.%I ADD COLUMN review_required boolean NOT NULL DEFAULT false',r.tab);
   EXECUTE format('UPDATE public.%I SET review_required=true WHERE id IN (SELECT (%L || ''-0000-4000-8000-'' || lpad(i::text,12,''0''))::uuid FROM generate_series(1,%s) AS i)',r.tab,r.prefix,r.n);
  END IF;
 END LOOP;
END $$;
-- Public SELECT remains narrow. Staff and owner policies from 01 remain intact.
GRANT USAGE ON SCHEMA public TO anon,authenticated;
GRANT SELECT ON public.halls,public.services,public.announcements,public.displays,public.settings,public.ceremonies,public.site_content TO anon;
GRANT SELECT(id,hall_id,start_date,end_date,name,age,photo_path,status,published,created_at,review_required) ON public.funerals TO anon;
ALTER TABLE public.halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funerals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ceremonies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.displays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS halls_public ON public.halls;
CREATE POLICY halls_public ON public.halls FOR SELECT TO anon,authenticated USING(active AND NOT review_required);
DROP POLICY IF EXISTS services_public ON public.services;
CREATE POLICY services_public ON public.services FOR SELECT TO anon,authenticated USING(active AND NOT review_required);
DROP POLICY IF EXISTS announcement_public ON public.announcements;
CREATE POLICY announcement_public ON public.announcements FOR SELECT TO anon,authenticated USING(published AND NOT review_required);
DROP POLICY IF EXISTS funeral_public ON public.funerals;
CREATE POLICY funeral_public ON public.funerals FOR SELECT TO anon,authenticated USING(published AND NOT review_required AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS ceremonies_public ON public.ceremonies;
CREATE POLICY ceremonies_public ON public.ceremonies FOR SELECT TO anon,authenticated USING(NOT review_required AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND f.published AND NOT f.review_required AND f.status IN ('planned','active','completed')));
-- Guard anonymous reads even if other permissive SELECT policies were added.
DROP POLICY IF EXISTS v4_anon_hall_guard ON public.halls;
CREATE POLICY v4_anon_hall_guard ON public.halls AS RESTRICTIVE FOR SELECT TO anon USING(active AND NOT review_required);
DROP POLICY IF EXISTS v4_anon_service_guard ON public.services;
CREATE POLICY v4_anon_service_guard ON public.services AS RESTRICTIVE FOR SELECT TO anon USING(active AND NOT review_required);
DROP POLICY IF EXISTS v4_anon_announcement_guard ON public.announcements;
CREATE POLICY v4_anon_announcement_guard ON public.announcements AS RESTRICTIVE FOR SELECT TO anon USING(published AND NOT review_required);
DROP POLICY IF EXISTS v4_anon_funeral_guard ON public.funerals;
CREATE POLICY v4_anon_funeral_guard ON public.funerals AS RESTRICTIVE FOR SELECT TO anon USING(published AND NOT review_required AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS v4_anon_ceremony_guard ON public.ceremonies;
CREATE POLICY v4_anon_ceremony_guard ON public.ceremonies AS RESTRICTIVE FOR SELECT TO anon USING(NOT review_required AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND f.published AND NOT f.review_required AND f.status IN ('planned','active','completed')));
DROP POLICY IF EXISTS booking_request_own ON public.bookings;
CREATE POLICY booking_request_own ON public.bookings FOR INSERT TO authenticated WITH CHECK(user_id=(SELECT auth.uid()) AND status='pending' AND decision_note='' AND start_date >= (now() AT TIME ZONE 'Asia/Bangkok')::date AND EXISTS(SELECT 1 FROM public.halls h WHERE h.id=hall_id AND h.active AND NOT h.review_required));
CREATE OR REPLACE FUNCTION public.hall_availability(p_start date,p_end date)
RETURNS TABLE(hall_id uuid,reserved_from date,reserved_to date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT b.hall_id,b.start_date,b.end_date FROM public.bookings b JOIN public.halls h ON h.id=b.hall_id
 WHERE h.active AND NOT h.review_required AND b.status='approved' AND p_start<=p_end AND p_end-p_start<=366 AND b.start_date<=p_end AND b.end_date>=p_start;
$$;
REVOKE ALL ON FUNCTION public.hall_availability(date,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hall_availability(date,date) TO anon,authenticated;
DROP POLICY IF EXISTS temple_portrait_public_read ON storage.objects;
CREATE POLICY temple_portrait_public_read ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='funeral-portraits' AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.photo_path=storage.objects.name AND f.published AND NOT f.review_required AND f.status IN ('planned','active','completed')));
-- Keep the original private grants, staff checks, foreign keys and booking exclusion constraint.
COMMIT;
NOTIFY pgrst,'reload schema';
