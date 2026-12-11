-- Read-only checks after running 09, in SQL Editor.
SELECT contact_phone,contact_line_id,contact_line_url FROM public.settings WHERE id=1;
SELECT table_name,grantee,privilege_type FROM information_schema.role_table_grants
WHERE table_schema='public' AND table_name IN ('charges','payments','payment_config','payment_requests','consultation_threads','consultation_messages')
AND grantee IN ('anon','authenticated','PUBLIC'); -- expect no rows
SELECT schemaname,tablename,policyname,permissive FROM pg_policies WHERE policyname IN ('v8_bookings_staff_only','v8_profiles_staff_only','v8_retired_media_guard'); -- expect 3
SELECT * FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename IN ('consultation_threads','consultation_messages'); -- expect no rows
