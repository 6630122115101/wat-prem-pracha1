-- Wat Prem Pracha V5: publish using the administrator's explicit switches.
-- Run once (safe to repeat) AFTER 01-04 in the existing project.
-- IMPORTANT: records already active/published but held only by the old review
-- flag will become public. Confirm existing publication choices before running.
-- Existing ceremonies inherit the published funeral status by default. A new
-- ceremony switch allows staff to hide individual events.
-- No records are deleted. No private booking/contact/payment grants are added.
BEGIN;
ALTER TABLE public.ceremonies ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT true;
-- Keep legacy review_required columns for compatibility; no longer use them.
-- The normal staff_manage and owner policies remain untouched.
DROP POLICY IF EXISTS halls_public ON public.halls;
CREATE POLICY halls_public ON public.halls FOR SELECT TO anon,authenticated USING(active);
DROP POLICY IF EXISTS services_public ON public.services;
CREATE POLICY services_public ON public.services FOR SELECT TO anon,authenticated USING(active);
DROP POLICY IF EXISTS announcement_public ON public.announcements;
CREATE POLICY announcement_public ON public.announcements FOR SELECT TO anon,authenticated USING(published);
DROP POLICY IF EXISTS funeral_public ON public.funerals;
CREATE POLICY funeral_public ON public.funerals FOR SELECT TO anon,authenticated USING(published AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS ceremonies_public ON public.ceremonies;
CREATE POLICY ceremonies_public ON public.ceremonies FOR SELECT TO anon,authenticated USING(published AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND f.published AND f.status IN ('planned','active','completed')));
-- Replace the old restrictive guards (not just the permissive policies).
DROP POLICY IF EXISTS v4_anon_hall_guard ON public.halls;
CREATE POLICY v4_anon_hall_guard ON public.halls AS RESTRICTIVE FOR SELECT TO anon USING(active);
DROP POLICY IF EXISTS v4_anon_service_guard ON public.services;
CREATE POLICY v4_anon_service_guard ON public.services AS RESTRICTIVE FOR SELECT TO anon USING(active);
DROP POLICY IF EXISTS v4_anon_announcement_guard ON public.announcements;
CREATE POLICY v4_anon_announcement_guard ON public.announcements AS RESTRICTIVE FOR SELECT TO anon USING(published);
DROP POLICY IF EXISTS v4_anon_funeral_guard ON public.funerals;
CREATE POLICY v4_anon_funeral_guard ON public.funerals AS RESTRICTIVE FOR SELECT TO anon USING(published AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS v4_anon_ceremony_guard ON public.ceremonies;
CREATE POLICY v4_anon_ceremony_guard ON public.ceremonies AS RESTRICTIVE FOR SELECT TO anon USING(published AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND f.published AND f.status IN ('planned','active','completed')));
DROP POLICY IF EXISTS booking_request_own ON public.bookings;
CREATE POLICY booking_request_own ON public.bookings FOR INSERT TO authenticated WITH CHECK(user_id=(SELECT auth.uid()) AND status='pending' AND decision_note='' AND start_date >= (now() AT TIME ZONE 'Asia/Bangkok')::date AND EXISTS(SELECT 1 FROM public.halls h WHERE h.id=hall_id AND h.active));
CREATE OR REPLACE FUNCTION public.hall_availability(p_start date,p_end date)
RETURNS TABLE(hall_id uuid,reserved_from date,reserved_to date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT b.hall_id,b.start_date,b.end_date FROM public.bookings b JOIN public.halls h ON h.id=b.hall_id
 WHERE h.active AND b.status='approved' AND p_start<=p_end AND p_end-p_start<=366 AND b.start_date<=p_end AND b.end_date>=p_start;
$$;
REVOKE ALL ON FUNCTION public.hall_availability(date,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hall_availability(date,date) TO anon,authenticated;
DROP POLICY IF EXISTS temple_portrait_public_read ON storage.objects;
CREATE POLICY temple_portrait_public_read ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='funeral-portraits' AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.photo_path=storage.objects.name AND f.published AND f.status IN ('planned','active','completed')));
-- Retain anonymous public columns only, without internal booking identifiers.
GRANT USAGE ON SCHEMA public TO anon,authenticated;
GRANT SELECT ON public.halls,public.services,public.announcements,public.displays,public.settings,public.ceremonies,public.site_content TO anon;
GRANT SELECT(id,hall_id,start_date,end_date,name,age,photo_path,status,published,created_at) ON public.funerals TO anon;
ALTER TABLE public.halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funerals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ceremonies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.displays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
COMMIT;
NOTIFY pgrst,'reload schema';
