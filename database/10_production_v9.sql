-- V9: production cutover after 01-05, 07 and 09 (06/08 optional).
-- IMPORTANT: one-time quarantine of ALL existing operational/catalog records,
-- because the owner described the existing public data as mock data.
-- No rows or files are deleted. Existing staff accounts are retained.
-- Review/backup before running. Existing bookings/funerals/ceremonies go to
-- an internal archive; create fresh real records after cutover.
BEGIN;
SET LOCAL search_path = public, extensions, pg_catalog;
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS production_ready boolean NOT NULL DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS production_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.funerals ADD COLUMN IF NOT EXISTS production_archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.ceremonies ADD COLUMN IF NOT EXISTS production_archived boolean NOT NULL DEFAULT false;
-- Lock the singleton so simultaneous runs cannot repeat the reset.
DO $$
DECLARE ready boolean;
BEGIN
 SELECT production_ready INTO ready FROM public.settings WHERE id=1 FOR UPDATE;
 IF ready IS NULL THEN RAISE EXCEPTION 'Missing settings singleton'; END IF;
 IF NOT ready THEN
   UPDATE public.bookings SET production_archived=true;
   UPDATE public.funerals SET production_archived=true,published=false;
   UPDATE public.ceremonies SET production_archived=true,published=false;
   UPDATE public.halls SET active=false;
   UPDATE public.services SET active=false;
   UPDATE public.announcements SET published=false;
   UPDATE public.displays SET active=false;
   UPDATE public.funeral_packages SET published=false;
   -- Remove old CMS copy and banner association, not the stored file.
   UPDATE public.site_content SET hero_title='',hero_subtitle='',about_text='',hero_path=NULL WHERE id=1;
   UPDATE public.settings SET temple_name='วัดเปรมประชา',contact_phone='0938811566',contact_line_id='025741477',contact_line_url='',contact_text='',signage_message='ขอแสดงความอาลัยอย่างสุดซึ้ง' WHERE id=1;
 END IF;
END $$;
-- Old reservations cannot consume new inventory, while the same exclusion
-- rule still atomically protects every non-archived approved reservation.
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS booking_no_overlap;
ALTER TABLE public.bookings ADD CONSTRAINT booking_no_overlap EXCLUDE USING gist
 (hall_id WITH =, daterange(start_date,end_date,'[]') WITH &&)
 WHERE (status='approved' AND NOT production_archived);
ALTER TABLE public.halls ALTER COLUMN active SET DEFAULT false;
ALTER TABLE public.services ALTER COLUMN active SET DEFAULT false;
ALTER TABLE public.displays ALTER COLUMN active SET DEFAULT false;
ALTER TABLE public.ceremonies ALTER COLUMN published SET DEFAULT false;
-- Inactive draft packages stay editable by staff, but market estimates cannot
-- be published as real offers. Staff must confirm the package before publishing.
UPDATE public.funeral_packages SET published=false WHERE reference_only AND published;
ALTER TABLE public.funeral_packages DROP CONSTRAINT IF EXISTS v9_confirmed_package;
ALTER TABLE public.funeral_packages ADD CONSTRAINT v9_confirmed_package CHECK (NOT published OR NOT reference_only);
DROP POLICY IF EXISTS package_public_read ON public.funeral_packages;
CREATE POLICY package_public_read ON public.funeral_packages FOR SELECT TO anon,authenticated USING(published AND NOT reference_only);
DROP POLICY IF EXISTS v9_package_guard ON public.funeral_packages;
CREATE POLICY v9_package_guard ON public.funeral_packages AS RESTRICTIVE FOR SELECT TO anon USING(published AND NOT reference_only);
-- Archived records remain staff-readable, never public, even if an old flag
-- is changed. Keep earlier RLS and narrow grants on private tables.
DROP POLICY IF EXISTS funeral_public ON public.funerals;
CREATE POLICY funeral_public ON public.funerals FOR SELECT TO anon,authenticated USING(NOT production_archived AND published AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS v4_anon_funeral_guard ON public.funerals;
CREATE POLICY v4_anon_funeral_guard ON public.funerals AS RESTRICTIVE FOR SELECT TO anon USING(NOT production_archived AND published AND status IN ('planned','active','completed'));
DROP POLICY IF EXISTS ceremonies_public ON public.ceremonies;
CREATE POLICY ceremonies_public ON public.ceremonies FOR SELECT TO anon,authenticated USING(NOT production_archived AND published AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND NOT f.production_archived AND f.published AND f.status IN ('planned','active','completed')));
DROP POLICY IF EXISTS v4_anon_ceremony_guard ON public.ceremonies;
CREATE POLICY v4_anon_ceremony_guard ON public.ceremonies AS RESTRICTIVE FOR SELECT TO anon USING(NOT production_archived AND published AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=funeral_id AND NOT f.production_archived AND f.published AND f.status IN ('planned','active','completed')));
-- Ceremony policy subqueries require the referenced column's SELECT grant.
-- This is a boolean archive flag, not an internal booking identifier.
GRANT SELECT(production_archived) ON public.funerals TO anon;
CREATE OR REPLACE FUNCTION public.hall_availability(p_start date,p_end date)
RETURNS TABLE(hall_id uuid,reserved_from date,reserved_to date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT b.hall_id,b.start_date,b.end_date FROM public.bookings b JOIN public.halls h ON h.id=b.hall_id
 WHERE h.active AND b.status='approved' AND NOT b.production_archived AND p_start<=p_end AND p_end-p_start<=366 AND b.start_date<=p_end AND b.end_date>=p_start;
$$;
REVOKE ALL ON FUNCTION public.hall_availability(date,date) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.hall_availability(date,date) TO anon,authenticated;
DROP POLICY IF EXISTS temple_portrait_public_read ON storage.objects;
CREATE POLICY temple_portrait_public_read ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='funeral-portraits' AND EXISTS(SELECT 1 FROM public.funerals f WHERE f.photo_path=storage.objects.name AND NOT f.production_archived AND f.published AND f.status IN ('planned','active','completed')));
-- Real gallery: only staff can create/edit; only published photos can be read
-- by anonymous users. The private bucket is separate from legacy uploads.
CREATE TABLE IF NOT EXISTS public.site_gallery (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK(char_length(btrim(title)) BETWEEN 1 AND 150),
 category text NOT NULL CHECK(category IN ('temple','facilities','flowers','wreaths','coffins','guide')),
 photo_path text NOT NULL UNIQUE CHECK(photo_path ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$'),
 published boolean NOT NULL DEFAULT false,
 sort_order integer NOT NULL DEFAULT 0 CHECK(sort_order BETWEEN 0 AND 9999),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_gallery ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_gallery FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.site_gallery TO anon,authenticated;
GRANT INSERT,UPDATE ON public.site_gallery TO authenticated;
DROP POLICY IF EXISTS v9_gallery_public ON public.site_gallery;
CREATE POLICY v9_gallery_public ON public.site_gallery FOR SELECT TO anon,authenticated USING(published);
DROP POLICY IF EXISTS v9_gallery_staff ON public.site_gallery;
CREATE POLICY v9_gallery_staff ON public.site_gallery FOR ALL TO authenticated USING((SELECT temple_private.is_staff())) WITH CHECK((SELECT temple_private.is_staff()));
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('temple-gallery','temple-gallery',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=5242880,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];
DROP POLICY IF EXISTS v9_gallery_photo_public ON storage.objects;
CREATE POLICY v9_gallery_photo_public ON storage.objects FOR SELECT TO anon,authenticated USING(bucket_id='temple-gallery' AND EXISTS(SELECT 1 FROM public.site_gallery g WHERE g.photo_path=storage.objects.name AND g.published));
DROP POLICY IF EXISTS v9_gallery_photo_staff_read ON storage.objects;
CREATE POLICY v9_gallery_photo_staff_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='temple-gallery' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS v9_gallery_photo_staff_insert ON storage.objects;
CREATE POLICY v9_gallery_photo_staff_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='temple-gallery' AND (SELECT temple_private.is_staff()) AND name ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$');
DROP POLICY IF EXISTS v9_gallery_photo_staff_cleanup ON storage.objects;
CREATE POLICY v9_gallery_photo_staff_cleanup ON storage.objects FOR DELETE TO authenticated USING(bucket_id='temple-gallery' AND (SELECT temple_private.is_staff()) AND NOT EXISTS(SELECT 1 FROM public.site_gallery g WHERE g.photo_path=storage.objects.name));
UPDATE public.settings SET production_ready=true WHERE id=1;
COMMIT;
NOTIFY pgrst,'reload schema';
