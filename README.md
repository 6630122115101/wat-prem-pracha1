# วัดเปรมประชา V8 — ติดต่อผ่าน LINE และโทรศัพท์

เว็บไซต์ใช้ GitHub, Netlify และ Supabase เดิม โดยไม่ใช้ระบบแชทในเว็บ การรับชำระเงินออนไลน์ การสมัครสมาชิกสำหรับลูกค้า การส่งอีเมล หรือ OTP ลูกค้าดูแพ็กเกจและตรวจสอบศาลาว่างได้ทันที ก่อนติดต่อเจ้าหน้าที่เพื่อสอบถามราคาและยืนยันการจองผ่าน LINE หรือโทรศัพท์

## ข้อมูลติดต่อ
- โทร 093-881-1566 (`tel:0938811566`)
- LINE ID `025741477` (คงเลข 0 นำหน้า ไม่มี @ เพราะไม่ได้ระบุว่าเป็น LINE OA)
- ลิงก์เริ่มต้นประกอบจาก ID: `https://line.me/ti/p/~025741477` ยังไม่ได้ยืนยันบัญชีปลายทางจริง หากเปิดไม่ได้ ให้ค้นหา ID หรือคัดลอก ID จากหน้าเว็บ ใน LINE ให้เปิด Allow others to add me by ID และคัดลอกลิงก์เพิ่มเพื่อนจริงจาก My QR code แล้วใส่ใน Admin > ตั้งค่า > ลิงก์เพิ่มเพื่อน LINE
- ไม่ใช้ LINE API และไม่สร้าง QR เพิ่มเพื่อนขึ้นเองจากข้อมูลที่ยังไม่ได้ยืนยัน

## อัปเดตจาก V7 หรือ V7.1 (แนะนำ)
1. สำรองฐานข้อมูลและ repository เดิม และทดสอบบัญชี Admin เดิมว่ายังเข้าสู่ระบบได้
2. เข้า Supabase SQL Editor > New query > Run `database/09_line_contact_v8.sql` (ต้องมี SQL 01–05 และ 07 แล้ว, ไม่จำเป็นต้องเคยติดตั้ง 06 หรือ 08) ไม่ต้องรัน migrations เก่าซ้ำ เพราะจะเปิดระบบที่เลิกใช้กลับมาอีก
3. ใน Supabase Authentication > configuration / Sign In settings ปิด Allow new users to sign up และ Allow anonymous sign-ins ถ้าเปิดอยู่ คง Email provider ไว้สำหรับบัญชีเจ้าหน้าที่เดิมเท่านั้น ไม่ต้องส่งอีเมลหรือ OTP ผู้ดูแลระบบจัดการบัญชีและรหัสผ่านโดยตรง คงสิทธิ์ staff/admin ใน temple_private.user_roles
4. อัปโหลดโฟลเดอร์ public ใน patch ทับ repo เดิม (index.html, assets/app.js, assets/content.js, assets/contact-v8.js, assets/contact-v8.css, assets/packages-v8.js) โดยรักษา `public/config.js` เดิม ไม่ต้องแก้ API Key, Netlify หรือรูปภาพ
5. ลบไฟล์เก่า `public/assets/chat-v7.js`, `public/assets/chat-v7.css`, `public/assets/payment-v6.js`, `public/assets/payment-v6.css` หากมีอยู่ (V8 ไม่โหลดแล้ว)
6. Commit changes แล้วตรวจ Netlify ขึ้น Published และ Ctrl+F5
7. เปิดเว็บในหน้าต่าง Incognito ทดลองเมนูแพ็กเกจ ตรวจสอบศาลาว่าง โทร และกด LINE ตรวจว่าถูกบัญชีที่ต้องการ; ทดสอบ Admin `/#admin` หรือ `/#login` ด้วยบัญชีเดิม
8. Admin > ตั้งค่า สามารถแก้ไขเบอร์โทร/LINE ID/ลิงก์เพิ่มเพื่อนจริงได้ โดยไม่ต้อง deploy ใหม่

## ขั้นตอนจองใหม่
ลูกค้าดูแพ็กเกจและศาลาว่าง แล้วติดต่อทาง LINE เจ้าหน้าที่ตกลงรายละเอียดและราคาใน LINE จากนั้นไป Admin > คำขอจอง > บันทึกคำขอจากเจ้าภาพที่ติดต่อโดยตรง > อนุมัติ > ลงทะเบียนงานศพ > เพิ่มกำหนดการ > เปิดเผยแพร่ตามที่ครอบครัวอนุญาต การจองไม่ได้ยืนยันโดยอัตโนมัติจากการคลิกลิงก์

## ข้อมูลเดิมและการรักษาความปลอดภัย
- ไม่มีการลบประวัติการจอง แชท การเงิน หรือรูปไฟล์เก่า; SQL 09 ปิดการเรียกใช้ตาราง/RPC และ bucket ที่เลิกใช้จาก client API (รวมทั้งผู้ใช้เดิม) ข้อมูลประวัติยังอยู่ใน Supabase สำหรับผู้ดูแลฐานข้อมูล
- ยังคง RLS และ staff-only booking policies; ลูกค้าไม่ต้องมีบัญชี และบัญชีเก่าที่ไม่ใช่ staff/admin ถูกปฏิเสธใน UI
- การปิดสมัครสมาชิกต้องทำใน Dashboard เพราะไม่ได้ควบคุมด้วย SQL 09
- ราคาแพ็กเกจอ้างอิงยังไม่ใช่อัตราจริงของวัด จนกว่าวัดยืนยันและแก้ไขใน Admin
- ไม่ได้ทดสอบกับฐานข้อมูลจริง/บัญชี LINE จริง และไม่ได้ deploy ให้แล้ว

## ติดตั้งใหม่ (เฉพาะฐานข้อมูลใหม่เท่านั้น)
ใช้ full ZIP, รัน 01,02,03,04,05,07 แล้ว 09 ตามลำดับ สร้างบัญชีเจ้าหน้าที่และกำหนดสิทธิ์ตามแนวทางเดิมก่อนปิด signup กำหนด `public/config.js` ตาม `setup/config.example.js` (ไม่รวมกุญแจจริงใน ZIP) ตั้ง Netlify publish directory `public` ไม่ต้องใช้ SQL 06 หรือ 08 สำหรับ V8

## แหล่งข้อมูล
- Supabase Auth: https://supabase.com/docs/guides/auth/general-configuration
- LINE ID และการค้นหา: https://help.line.me/line/smartphone?contentId=20000126&lang=en
- LINE URL scheme สำหรับ OA: https://developers.line.biz/en/docs/line-login/using-line-url-scheme/
- แหล่งอ้างอิงราคาและข้อมูลวัดเดิมใน SOURCES.md
