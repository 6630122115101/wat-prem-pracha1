-- V8: public LINE and telephone contact; staff-only operations.
-- Run after migrations 01-05 and 07. 06 and 08 are optional historical migrations.
-- Existing data is preserved; this retires obsolete client access, not records.
BEGIN;
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS contact_phone text NOT NULL DEFAULT '0938811566';
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS contact_line_id text NOT NULL DEFAULT '025741477';
ALTER TABLE public.settings ADD COLUMN IF NOT EXISTS contact_line_url text NOT NULL DEFAULT '';
-- Defaults apply to the existing singleton, without overwriting subsequent Admin changes.
ALTER TABLE public.settings DROP CONSTRAINT IF EXISTS v8_contact_phone_check;
ALTER TABLE public.settings ADD CONSTRAINT v8_contact_phone_check CHECK(contact_phone ~ '^0[0-9]{8,9}$');
ALTER TABLE public.settings DROP CONSTRAINT IF EXISTS v8_line_id_check;
ALTER TABLE public.settings ADD CONSTRAINT v8_line_id_check CHECK(contact_line_id ~ '^@?[a-zA-Z0-9._-]{1,63}$');
ALTER TABLE public.settings DROP CONSTRAINT IF EXISTS v8_line_url_check;
ALTER TABLE public.settings ADD CONSTRAINT v8_line_url_check CHECK(contact_line_url='' OR (char_length(contact_line_url)<=512 AND contact_line_url ~ '^https://(line[.]me|lin[.]ee)/[^[:space:]]+$'));
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.settings TO anon,authenticated;
-- Only staff can create and manage bookings. Keep staff_manage policy.
DROP POLICY IF EXISTS booking_request_own ON public.bookings;
DROP POLICY IF EXISTS booking_read_own ON public.bookings;
DROP POLICY IF EXISTS profile_read_own ON public.profiles;
DROP POLICY IF EXISTS profile_create_own ON public.profiles;
DROP POLICY IF EXISTS profile_update_own ON public.profiles;
DROP POLICY IF EXISTS funeral_owner ON public.funerals;
DROP POLICY IF EXISTS ceremony_owner ON public.ceremonies;
DROP POLICY IF EXISTS charges_owner ON public.charges;
DROP POLICY IF EXISTS payments_owner ON public.payments;
-- Restrictive policies also block other permissive policies on private operational data.
DROP POLICY IF EXISTS v8_bookings_staff_only ON public.bookings;
CREATE POLICY v8_bookings_staff_only ON public.bookings AS RESTRICTIVE FOR ALL TO authenticated USING((SELECT temple_private.is_staff())) WITH CHECK((SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS v8_profiles_staff_only ON public.profiles;
CREATE POLICY v8_profiles_staff_only ON public.profiles AS RESTRICTIVE FOR ALL TO authenticated USING((SELECT temple_private.is_staff())) WITH CHECK((SELECT temple_private.is_staff()));
REVOKE ALL ON public.bookings,public.profiles FROM PUBLIC,anon;
-- Retire all client finance/chat access, including historical V6/V7.1 RPC overloads.
DO $$
DECLARE t text; f record; p text;
BEGIN
 IF to_regclass('public.payment_config') IS NOT NULL THEN
   EXECUTE 'UPDATE public.payment_config SET enabled=false WHERE id=1';
 END IF;
 FOREACH t IN ARRAY ARRAY['charges','payments','payment_config','payment_requests','consultation_threads','consultation_messages'] LOOP
   IF to_regclass('public.'||t) IS NOT NULL THEN
     EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC,anon,authenticated',t);
   END IF;
 END LOOP;
 FOR f IN SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) AS args FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE (n.nspname='public' AND (p.proname LIKE 'consultation_%' OR p.proname IN ('submit_payment_request','review_payment_request'))) OR (n.nspname='temple_private' AND p.proname='chat_image_upload_allowed') LOOP
   EXECUTE format('REVOKE ALL ON FUNCTION %I.%I(%s) FROM PUBLIC,anon,authenticated',f.nspname,f.proname,f.args);
 END LOOP;
 -- Remove old storage policies that could query revoked relations/functions.
 FOREACH p IN ARRAY ARRAY['temple_slip_insert','temple_slip_read','temple_slip_cleanup','temple_qr_admin_insert','temple_qr_read','temple_qr_cleanup','chat_image_read','chat_image_upload','chat_image_read_guard','chat_image_upload_guard','chat_image_anon_guard','chat_image_update_guard','chat_image_delete_guard'] LOOP
   EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects',p);
 END LOOP;
 -- Stop publishing old chat tables to Realtime, if they were added previously.
 FOR f IN SELECT schemaname,tablename FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename IN ('consultation_threads','consultation_messages') LOOP
   EXECUTE format('ALTER PUBLICATION supabase_realtime DROP TABLE %I.%I',f.schemaname,f.tablename);
 END LOOP;
END $$;
-- Keep former payment and chat files private; do not delete any objects.
UPDATE storage.buckets SET public=false WHERE id IN ('chat-attachments','temple-payment-slips','temple-payment-qr');
DROP POLICY IF EXISTS v8_retired_media_guard ON storage.objects;
CREATE POLICY v8_retired_media_guard ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated USING(bucket_id NOT IN ('chat-attachments','temple-payment-slips','temple-payment-qr')) WITH CHECK(bucket_id NOT IN ('chat-attachments','temple-payment-slips','temple-payment-qr'));
-- Preserve package, hall availability, funeral publication, staff CRUD and audit.
COMMIT;
NOTIFY pgrst,'reload schema';
-- Authentication is a separate Supabase Auth setting: disable public sign-ups
-- in Dashboard > Authentication > Providers / Sign In (Allow new users to sign up).
-- Keep the existing authorized staff password account; no email delivery or OTP needed.
