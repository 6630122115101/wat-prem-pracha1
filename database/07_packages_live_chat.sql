-- V7: package catalog + authenticated private consultation chat.
-- Requires 01-05. Works with or without optional migration 06.
-- No deletion of payment, booking, funeral, or service history.
BEGIN;
CREATE TABLE IF NOT EXISTS public.funeral_packages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
 duration text NOT NULL CHECK (char_length(btrim(duration)) BETWEEN 1 AND 120),
 price_min numeric(12,2) NOT NULL CHECK (price_min >= 0),
 price_max numeric(12,2) CHECK (price_max >= price_min),
 inclusions text NOT NULL CHECK (char_length(btrim(inclusions)) BETWEEN 1 AND 4000),
 extras text NOT NULL DEFAULT '' CHECK (char_length(extras)<=4000),
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes)<=2000),
 reference_only boolean NOT NULL DEFAULT true,
 published boolean NOT NULL DEFAULT false,
 sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 9999),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.funeral_packages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.funeral_packages FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.funeral_packages TO anon,authenticated;
GRANT INSERT,UPDATE ON public.funeral_packages TO authenticated;
DROP POLICY IF EXISTS package_public_read ON public.funeral_packages;
CREATE POLICY package_public_read ON public.funeral_packages FOR SELECT TO anon,authenticated USING(published);
DROP POLICY IF EXISTS package_staff_read ON public.funeral_packages;
CREATE POLICY package_staff_read ON public.funeral_packages FOR SELECT TO authenticated USING((SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS package_staff_insert ON public.funeral_packages;
CREATE POLICY package_staff_insert ON public.funeral_packages FOR INSERT TO authenticated WITH CHECK((SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS package_staff_update ON public.funeral_packages;
CREATE POLICY package_staff_update ON public.funeral_packages FOR UPDATE TO authenticated USING((SELECT temple_private.is_staff())) WITH CHECK((SELECT temple_private.is_staff()));
-- Clearly marked market-budget examples, not actual temple tariffs or commitments.
-- Source: https://suriya6.com/Blog/funeral-expenses/ ; service scope is a proposed checklist.
INSERT INTO public.funeral_packages(id,name,duration,price_min,price_max,inclusions,extras,notes,reference_only,published,sort_order) VALUES
('f7000000-0000-4000-8000-000000000001','แพ็กเกจเรียบง่าย','สวดพระอภิธรรมประมาณ 3 คืน',35000,50000,E'ประสานงานศาลาและพิธี\nหีบศพแบบพื้นฐาน\nดอกไม้ตกแต่งหน้าหีบแบบเรียบง่าย\nอาหารว่างและน้ำดื่มตามจำนวนแขกที่ตกลง\nประสานงานวันฌาปนกิจ',E'อาหารหรือจำนวนแขกเพิ่มเติม\nรถเคลื่อนย้ายร่าง\nของชำร่วยและบริการเฉพาะอื่น ๆ','กรอบงบอ้างอิงจากตลาด รายการเป็นแนวทางพูดคุย ไม่ใช่ข้อเสนอผูกพันของวัด ต้องยืนยันค่าใช้ศาลา ค่าพิธี และค่าเมรุแยกก่อนตกลง',true,true,10),
('f7000000-0000-4000-8000-000000000002','แพ็กเกจมาตรฐาน','สวดพระอภิธรรมประมาณ 3–5 คืน',60000,100000,E'ประสานงานศาลาและพิธี\nหีบศพตามแบบที่ตกลง\nดอกไม้หน้าหีบและตกแต่งพื้นที่\nอาหารว่างและอาหารรับรองตามจำนวนแขก\nประสานงานวันฌาปนกิจและของชำร่วย',E'เพิ่มวันสวด\nเพิ่มชุดอาหารและดอกไม้\nรถเคลื่อนย้ายร่างหรือช่างภาพ','กรอบงบอ้างอิงจากตลาด รายการเป็นแนวทางพูดคุย ไม่ใช่ข้อเสนอผูกพันของวัด ต้องยืนยันค่าใช้ศาลา ค่าพิธี และค่าเมรุแยกก่อนตกลง',true,true,20),
('f7000000-0000-4000-8000-000000000003','แพ็กเกจครบวงจร','สวดพระอภิธรรมประมาณ 5–7 คืน',120000,NULL,E'วางแผนและประสานงานพิธีตามความต้องการ\nหีบศพและชุดดอกไม้ตามแบบที่ตกลง\nอาหารรับรองหรือจัดเลี้ยงตามจำนวนแขก\nของชำร่วยตามแบบที่ตกลง\nประสานงานเคลื่อนย้ายร่างและวันฌาปนกิจ',E'ช่างภาพหรือวิดีโอ\nพิธีเก็บอัฐิและลอยอังคาร\nการตกแต่งหรือบริการพิเศษ','กรอบงบอ้างอิงจากตลาด รายการเป็นแนวทางพูดคุย ไม่ใช่ข้อเสนอผูกพันของวัด ต้องยืนยันค่าใช้ศาลา ค่าพิธี และค่าเมรุแยกก่อนตกลง',true,true,30)
ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS public.consultation_threads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
 customer_label text NOT NULL CHECK(char_length(customer_label) BETWEEN 1 AND 150),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 last_sender text NOT NULL DEFAULT 'customer' CHECK(last_sender IN ('customer','staff'))
);
CREATE TABLE IF NOT EXISTS public.consultation_messages (
 id uuid PRIMARY KEY,
 thread_id uuid NOT NULL REFERENCES public.consultation_threads(id) ON DELETE CASCADE,
 sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 sender_role text NOT NULL CHECK(sender_role IN ('customer','staff')),
 body text NOT NULL CHECK(char_length(btrim(body)) BETWEEN 1 AND 2000),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS consultation_threads_updated_idx ON public.consultation_threads(updated_at DESC,id);
CREATE INDEX IF NOT EXISTS consultation_messages_thread_time_idx ON public.consultation_messages(thread_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS consultation_messages_sender_time_idx ON public.consultation_messages(sender_id,created_at DESC);
ALTER TABLE public.consultation_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.consultation_threads,public.consultation_messages FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.consultation_threads,public.consultation_messages TO authenticated;
DROP POLICY IF EXISTS consultation_thread_read ON public.consultation_threads;
CREATE POLICY consultation_thread_read ON public.consultation_threads FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()) OR (SELECT temple_private.is_staff()));
DROP POLICY IF EXISTS consultation_message_read ON public.consultation_messages;
CREATE POLICY consultation_message_read ON public.consultation_messages FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.consultation_threads t WHERE t.id=thread_id AND (t.user_id=(SELECT auth.uid()) OR (SELECT temple_private.is_staff()))));
-- All writes go through one checked RPC; no client-supplied sender role/user.
CREATE OR REPLACE FUNCTION public.consultation_send(p_thread uuid,p_message_id uuid,p_body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); staff boolean; t uuid; label text; msg text:=btrim(coalesce(p_body,'')); prior public.consultation_messages%ROWTYPE; stamp timestamptz;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'CHAT_AUTH_REQUIRED'; END IF;
 IF p_message_id IS NULL OR char_length(msg) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'CHAT_INVALID_MESSAGE'; END IF;
 staff:=temple_private.is_staff();
 -- Serialize sends per authenticated sender, including retries.
 PERFORM pg_advisory_xact_lock(hashtextextended(u::text, 7001));
 IF staff THEN
   IF p_thread IS NULL THEN RAISE EXCEPTION 'CHAT_THREAD_REQUIRED'; END IF;
   SELECT id INTO t FROM public.consultation_threads WHERE id=p_thread FOR UPDATE;
 ELSE
   IF p_thread IS NULL THEN
     SELECT left(coalesce(nullif(btrim(p.full_name),''),'เจ้าภาพ'),150) INTO label FROM public.profiles p WHERE p.id=u;
     INSERT INTO public.consultation_threads(user_id,customer_label) VALUES(u,coalesce(label,'เจ้าภาพ')) ON CONFLICT(user_id) DO NOTHING;
     SELECT id INTO t FROM public.consultation_threads WHERE user_id=u FOR UPDATE;
   ELSE
     SELECT id INTO t FROM public.consultation_threads WHERE id=p_thread AND user_id=u FOR UPDATE;
   END IF;
 END IF;
 IF t IS NULL THEN RAISE EXCEPTION 'CHAT_FORBIDDEN'; END IF;
 SELECT * INTO prior FROM public.consultation_messages WHERE id=p_message_id;
 IF FOUND THEN
   IF prior.thread_id=t AND prior.sender_id=u AND prior.body=msg THEN RETURN t; END IF;
   RAISE EXCEPTION 'CHAT_INVALID_MESSAGE';
 END IF;
 IF (SELECT count(*) FROM public.consultation_messages WHERE sender_id=u AND created_at>clock_timestamp()-interval '1 minute')>=30 THEN RAISE EXCEPTION 'CHAT_RATE_LIMIT'; END IF;
 stamp:=clock_timestamp();
 INSERT INTO public.consultation_messages(id,thread_id,sender_id,sender_role,body,created_at) VALUES(p_message_id,t,u,CASE WHEN staff THEN 'staff' ELSE 'customer' END,msg,stamp);
 UPDATE public.consultation_threads SET updated_at=stamp,last_sender=CASE WHEN staff THEN 'staff' ELSE 'customer' END WHERE id=t;
 RETURN t;
END;
$$;
REVOKE ALL ON FUNCTION public.consultation_send(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consultation_send(uuid,uuid,text) TO authenticated;
-- Postgres Changes uses table SELECT RLS. Subscribe only to INSERT/UPDATE,
-- never to DELETE, which has different RLS semantics.
DO $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime') THEN
   RAISE EXCEPTION 'supabase_realtime publication not found';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='consultation_threads') THEN
   ALTER PUBLICATION supabase_realtime ADD TABLE public.consultation_threads;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='consultation_messages') THEN
   ALTER PUBLICATION supabase_realtime ADD TABLE public.consultation_messages;
 END IF;
END;
$$;
-- Retire V6 online payment submission, if installed. Preserve all existing
-- payments/slips/requests; authorized staff may reconcile old pending records.
DO $$
BEGIN
 IF to_regclass('public.payment_config') IS NOT NULL THEN
   EXECUTE 'UPDATE public.payment_config SET enabled=false WHERE id=1';
   EXECUTE 'REVOKE UPDATE ON public.payment_config FROM PUBLIC,anon,authenticated';
 END IF;
 IF to_regprocedure('public.submit_payment_request(uuid,uuid,numeric,date,text,text)') IS NOT NULL THEN
   EXECUTE 'REVOKE ALL ON FUNCTION public.submit_payment_request(uuid,uuid,numeric,date,text,text) FROM PUBLIC,anon,authenticated';
 END IF;
END;
$$;
DROP POLICY IF EXISTS temple_slip_insert ON storage.objects;
DROP POLICY IF EXISTS temple_qr_admin_insert ON storage.objects;
COMMIT;
NOTIFY pgrst,'reload schema';
