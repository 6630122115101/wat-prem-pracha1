-- V9.3: Public planning catalog, after 09 and 10.
-- These are market-budget references and consultation topics, NOT temple tariffs.
-- Does not unarchive any booking/funeral, invent halls, or grant access to private data.
-- Run once. Re-runs preserve all later staff edits (ON CONFLICT DO NOTHING).
BEGIN;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.settings WHERE id=1 AND production_ready) THEN
  RAISE EXCEPTION 'Install SQL 10 first';
 END IF;
END $$;
-- Permit explicit publication of reference plans; V9.3 labels these separately.
ALTER TABLE public.funeral_packages DROP CONSTRAINT IF EXISTS v9_confirmed_package;
DROP POLICY IF EXISTS package_public_read ON public.funeral_packages;
CREATE POLICY package_public_read ON public.funeral_packages FOR SELECT TO anon,authenticated USING(published);
DROP POLICY IF EXISTS v9_package_guard ON public.funeral_packages;
CREATE POLICY v9_package_guard ON public.funeral_packages AS RESTRICTIVE FOR SELECT TO anon USING(published);
-- Source for approximate overall budgets and example durations:
-- https://suriya6.com/Blog/funeral-expenses/ (checked 2026-12-12).
INSERT INTO public.funeral_packages(id,name,duration,price_min,price_max,inclusions,extras,notes,reference_only,published,sort_order) VALUES
('f9300000-0000-4000-8000-000000000001','แนวทางจัดงานแบบเรียบง่าย','ประมาณ 3 คืน',35000,50000,E'สอบถามศาลาและกำหนดพิธี\nเลือกหีบศพและดอกไม้แบบสุภาพ\nวางแผนอาหารว่างและน้ำดื่ม\nประสานรายละเอียดวันฌาปนกิจ',E'รถเคลื่อนย้ายร่าง\nเพิ่มอาหารหรือจำนวนแขก\nของชำร่วย', 'เหมาะสำหรับครอบครัวที่ต้องการจัดพิธีแบบเรียบง่าย งบประมาณอ้างอิงจากตลาด ไม่ใช่ราคาของวัด รายการทั้งหมดต้องตกลงกับเจ้าหน้าที่ก่อนจอง',true,true,10),
('f9300000-0000-4000-8000-000000000002','แนวทางจัดงานแบบมาตรฐาน','ประมาณ 3–5 คืน',60000,100000,E'สอบถามศาลาและกำหนดพิธี\nเลือกหีบศพและดอกไม้ตามรูปแบบงาน\nวางแผนอาหารว่างและอาหารรับรอง\nสอบถามของชำร่วยและการจัดวันฌาปนกิจ',E'เพิ่มคืนสวดหรือจำนวนแขก\nตกแต่งหน้าเมรุ\nช่างภาพและบริการเคลื่อนย้ายร่าง','เหมาะกับงานที่ต้องการรายละเอียดการรับรองแขกเพิ่มเติม งบประมาณอ้างอิงจากตลาด ไม่ใช่ราคาของวัด รายการทั้งหมดต้องตกลงกับเจ้าหน้าที่ก่อนจอง',true,true,20),
('f9300000-0000-4000-8000-000000000003','แนวทางจัดงานแบบครบวงจร','ประมาณ 5–7 คืน',120000,NULL,E'วางแผนกำหนดพิธีและสถานที่\nเลือกหีบศพและรูปแบบดอกไม้\nสอบถามอาหารจัดเลี้ยงตามจำนวนแขก\nวางแผนของชำร่วยและการประสานงานวันฌาปนกิจ',E'รถเคลื่อนย้ายร่าง\nช่างภาพหรือวิดีโอ\nพิธีเก็บอัฐิและบริการตามความต้องการ','เหมาะกับครอบครัวที่ต้องการวางแผนหลายส่วน งบประมาณอ้างอิงจากตลาด ไม่ใช่ราคาของวัด รายการทั้งหมดต้องตกลงกับเจ้าหน้าที่ก่อนจอง',true,true,30)
ON CONFLICT(id) DO NOTHING;
-- A zero price is displayed as inquiry, never as free service.
INSERT INTO public.services(id,name,category,price,description,active) VALUES
('f9310000-0000-4000-8000-000000000001','สอบถามการใช้ศาลา','สถานที่และพิธี',0,'แจ้งวันเริ่มงาน จำนวนคืน และจำนวนผู้ร่วมพิธี เพื่อสอบถามศาลาที่เหมาะสมและค่าใช้สถานที่',true),
('f9310000-0000-4000-8000-000000000002','สอบถามพิธีฌาปนกิจ','สถานที่และพิธี',0,'แจ้งวันที่ประสงค์ประกอบพิธี และสอบถามค่าใช้จ่าย เอกสาร และเวลาที่สามารถจัดพิธีได้',true),
('f9310000-0000-4000-8000-000000000003','เลือกหีบศพ','หีบศพและอุปกรณ์',0,'สอบถามขนาด วัสดุ รูปแบบ และรายการอุปกรณ์ที่ต้องใช้ พร้อมขอราคาก่อนตกลง',true),
('f9310000-0000-4000-8000-000000000004','ดอกไม้ประดับพิธี','ดอกไม้และการตกแต่ง',0,'แจ้งโทนสีและภาพตัวอย่างที่ชอบ เพื่อสอบถามแบบดอกไม้หน้าหีบและหน้าเมรุ',true),
('f9310000-0000-4000-8000-000000000005','พวงหรีด','ดอกไม้และการตกแต่ง',0,'สอบถามรูปแบบ ขนาด ข้อความแสดงความอาลัย และการจัดส่งก่อนสั่ง',true),
('f9310000-0000-4000-8000-000000000006','อาหารและเครื่องดื่มรับรอง','อาหารและการรับรอง',0,'แจ้งจำนวนแขกแต่ละวัน รูปแบบอาหาร และข้อจำกัดด้านอาหาร เพื่อประเมินรายการที่เหมาะสม',true),
('f9310000-0000-4000-8000-000000000007','การเคลื่อนย้ายร่าง','การประสานงานเพิ่มเติม',0,'แจ้งต้นทางและปลายทางแก่เจ้าหน้าที่เพื่อสอบถามวิธีดำเนินการ ระยะเวลา และค่าใช้จ่าย',true),
('f9310000-0000-4000-8000-000000000008','ของชำร่วยและอุปกรณ์เพิ่มเติม','การประสานงานเพิ่มเติม',0,'แจ้งจำนวน รูปแบบ และงบประมาณ เพื่อสอบถามความพร้อมและราคาเพิ่มเติม',true)
ON CONFLICT DO NOTHING;
INSERT INTO public.announcements(id,title,body,published) VALUES
('f9320000-0000-4000-8000-000000000001','เตรียมข้อมูลก่อนติดต่อจัดพิธี','ก่อนประสานงาน ควรเตรียมช่วงวันที่ต้องการจัดพิธี จำนวนคืน จำนวนแขกโดยประมาณ และงบประมาณที่ตั้งไว้ เพื่อให้เจ้าหน้าที่ตรวจสอบรายละเอียดและเสนอทางเลือกได้ตรงกับความต้องการ',true),
('f9320000-0000-4000-8000-000000000002','ตรวจสอบกำหนดการก่อนเดินทาง','โปรดตรวจสอบชื่อผู้วายชนม์ วัน เวลา และสถานที่ประกอบพิธีกับเจ้าภาพหรือเจ้าหน้าที่ หากกำหนดการมีการเปลี่ยนแปลง ให้ยึดข้อมูลที่ได้รับการยืนยันล่าสุด',true),
('f9320000-0000-4000-8000-000000000003','สอบถามราคาและยืนยันการจอง','ราคาประมาณการบนเว็บไซต์ใช้เพื่อวางแผนงบเท่านั้น กรุณายืนยันรายการที่รวม ค่าใช้จ่ายเพิ่มเติม และวันใช้สถานที่กับเจ้าหน้าที่ผ่าน LINE หรือโทรศัพท์ก่อนตกลง ไม่มีการรับเงินผ่านเว็บไซต์',true)
ON CONFLICT(id) DO NOTHING;
INSERT INTO public.displays(id,name,mode,hall_id,active,rotation_seconds)
VALUES('f9330000-0000-4000-8000-000000000001','ป้ายกำหนดการพิธีประจำวัน','all',NULL,true,12)
ON CONFLICT DO NOTHING;
COMMIT;
NOTIFY pgrst,'reload schema';
-- Check catalog counts. Operational counts may correctly be zero until real records exist.
SELECT 'packages_published' AS item,count(*) FROM public.funeral_packages WHERE published
UNION ALL SELECT 'services_active',count(*) FROM public.services WHERE active
UNION ALL SELECT 'announcements_published',count(*) FROM public.announcements WHERE published
UNION ALL SELECT 'halls_active',count(*) FROM public.halls WHERE active
UNION ALL SELECT 'funerals_published',count(*) FROM public.funerals WHERE published AND NOT production_archived;
