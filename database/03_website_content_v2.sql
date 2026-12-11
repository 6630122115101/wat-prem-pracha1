-- Additive CMS migration for the existing Wat Prem Pracha Supabase project.
-- Run after 01 and 02. No real operational records are deleted.
BEGIN;
CREATE TABLE IF NOT EXISTS public.site_content (
 id integer PRIMARY KEY CHECK(id=1),
 hero_title text NOT NULL DEFAULT '' CHECK(char_length(hero_title)<=160),
 hero_subtitle text NOT NULL DEFAULT '' CHECK(char_length(hero_subtitle)<=1600),
 about_text text NOT NULL DEFAULT '' CHECK(char_length(about_text)<=6000),
 hero_path text CHECK(hero_path IS NULL OR hero_path ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$')
);
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_content FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.site_content TO anon,authenticated;
GRANT UPDATE ON public.site_content TO authenticated;
DROP POLICY IF EXISTS temple_content_read ON public.site_content;
CREATE POLICY temple_content_read ON public.site_content FOR SELECT TO anon,authenticated USING(true);
DROP POLICY IF EXISTS temple_content_write ON public.site_content;
CREATE POLICY temple_content_write ON public.site_content FOR UPDATE TO authenticated
USING ((SELECT temple_private.is_staff())) WITH CHECK ((SELECT temple_private.is_staff()));
INSERT INTO public.site_content(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
DROP TRIGGER IF EXISTS temple_content_audit ON public.site_content;
CREATE TRIGGER temple_content_audit AFTER UPDATE ON public.site_content
FOR EACH ROW EXECUTE FUNCTION temple_private.log_change();
-- Private media: anonymous can read only the currently published banner.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('temple-site-media','temple-site-media',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=5242880,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];
DROP POLICY IF EXISTS temple_media_staff_read ON storage.objects;
CREATE POLICY temple_media_staff_read ON storage.objects FOR SELECT TO authenticated
USING(bucket_id='temple-site-media' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS temple_media_staff_insert ON storage.objects;
CREATE POLICY temple_media_staff_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK(bucket_id='temple-site-media' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS temple_media_staff_delete ON storage.objects;
CREATE POLICY temple_media_staff_delete ON storage.objects FOR DELETE TO authenticated
USING(bucket_id='temple-site-media' AND (SELECT temple_private.is_staff()) AND NOT EXISTS(SELECT 1 FROM public.site_content c WHERE c.hero_path=storage.objects.name));
DROP POLICY IF EXISTS temple_media_public_read ON storage.objects;
CREATE POLICY temple_media_public_read ON storage.objects FOR SELECT TO anon,authenticated
USING(bucket_id='temple-site-media' AND EXISTS(SELECT 1 FROM public.site_content c WHERE c.hero_path=storage.objects.name));
-- Hide only the precisely identified rows inserted by the earlier test-data script.
-- Staff can review and later delete them with the optional cleanup migration.
UPDATE public.funerals SET published=false WHERE id::text IN ('d3e0c000-0000-4000-8000-000000000001','d3e0c000-0000-4000-8000-000000000002','d3e0c000-0000-4000-8000-000000000003') AND published;
UPDATE public.halls SET active=false WHERE id::text IN ('d3e0a000-0000-4000-8000-000000000001','d3e0a000-0000-4000-8000-000000000002','d3e0a000-0000-4000-8000-000000000003') AND active;
UPDATE public.services SET active=false WHERE id::text IN ('d3e0e000-0000-4000-8000-000000000001','d3e0e000-0000-4000-8000-000000000002','d3e0e000-0000-4000-8000-000000000003','d3e0e000-0000-4000-8000-000000000004','d3e0e000-0000-4000-8000-000000000005','d3e0e000-0000-4000-8000-000000000006') AND active;
UPDATE public.announcements SET published=false WHERE id::text IN ('d3e0f000-0000-4000-8000-000000000001','d3e0f000-0000-4000-8000-000000000002','d3e0f000-0000-4000-8000-000000000003') AND published;
COMMIT;
NOTIFY pgrst,'reload schema';
