-- Run after the initial migration, once or again safely.
BEGIN;
CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT role FROM temple_private.user_roles WHERE user_id=(SELECT auth.uid());
$$;
REVOKE ALL ON FUNCTION public.current_staff_role() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.staff_audit_log()
RETURNS TABLE(id bigint, actor_id uuid, table_name text, action text, entity_id text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT a.id,a.actor_id,a.table_name,a.action,a.entity_id,a.created_at
  FROM temple_private.audit_logs a
  WHERE EXISTS (SELECT 1 FROM temple_private.user_roles r WHERE r.user_id=(SELECT auth.uid()) AND r.role='admin')
  ORDER BY a.id DESC LIMIT 500;
$$;
REVOKE ALL ON FUNCTION public.staff_audit_log() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_audit_log() TO authenticated;

-- Private portrait bucket. Anonymous access is allowed only to objects attached
-- to a currently published funeral. Signed URLs expire after five minutes.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('funeral-portraits','funeral-portraits',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public=false,file_size_limit=5242880,
  allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS temple_portrait_staff_read ON storage.objects;
CREATE POLICY temple_portrait_staff_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id='funeral-portraits' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS temple_portrait_staff_insert ON storage.objects;
CREATE POLICY temple_portrait_staff_insert ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='funeral-portraits' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS temple_portrait_staff_delete ON storage.objects;
CREATE POLICY temple_portrait_staff_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id='funeral-portraits' AND (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS temple_portrait_public_read ON storage.objects;
CREATE POLICY temple_portrait_public_read ON storage.objects FOR SELECT TO anon,authenticated
USING (bucket_id='funeral-portraits' AND EXISTS (
  SELECT 1 FROM public.funerals f WHERE f.photo_path=storage.objects.name
  AND f.published AND f.status IN ('planned','active','completed')
));

-- Enforce that ceremony dates are within the linked reservation.
CREATE OR REPLACE FUNCTION temple_private.check_ceremony_date()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.funerals f WHERE f.id=NEW.funeral_id
    AND NEW.event_date BETWEEN f.start_date AND f.end_date) THEN
    RAISE EXCEPTION 'Ceremony date is outside reserved dates' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION temple_private.check_ceremony_date() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS temple_check_ceremony_date ON public.ceremonies;
CREATE TRIGGER temple_check_ceremony_date BEFORE INSERT OR UPDATE ON public.ceremonies
FOR EACH ROW EXECUTE FUNCTION temple_private.check_ceremony_date();
COMMIT;
