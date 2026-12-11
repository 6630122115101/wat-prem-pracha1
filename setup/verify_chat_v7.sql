-- Read-only checks after migration 07. Not a substitute for testing with two accounts.
SELECT relname,relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND relname IN ('funeral_packages','consultation_threads','consultation_messages');
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('funeral_packages','consultation_threads','consultation_messages') ORDER BY tablename,policyname;
SELECT pubname,schemaname,tablename FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename IN ('consultation_threads','consultation_messages');
SELECT has_table_privilege('anon','public.consultation_messages','SELECT') AS anon_can_read_chat,has_table_privilege('authenticated','public.consultation_messages','INSERT') AS member_can_bypass_rpc,has_function_privilege('authenticated','public.consultation_send(uuid,uuid,text)','EXECUTE') AS member_can_call_checked_rpc;
SELECT name,price_min,price_max,reference_only,published FROM public.funeral_packages ORDER BY sort_order;
-- Expected: false / false / true for three privilege checks above.
-- If V6 was installed, the following should return false for old submission access:
SELECT CASE WHEN to_regprocedure('public.submit_payment_request(uuid,uuid,numeric,date,text,text)') IS NULL THEN NULL ELSE has_function_privilege('authenticated',to_regprocedure('public.submit_payment_request(uuid,uuid,numeric,date,text,text)'),'EXECUTE') END AS old_payment_submission_enabled;
