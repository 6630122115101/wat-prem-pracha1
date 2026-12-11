# V8 — ผลการทดสอบ
- Node syntax check: app.js, content.js, contact-v8.js, packages-v8.js ผ่าน
- Mock API / VM: `node setup/test_v8.cjs` ผ่าน 27 กรณี รวม 19 กรณีเดิม และ 8 กรณี V8 (ติดต่อทุกหน้า, route เดิม, login staff-only, ปฏิเสธ action เก่า, แพ็กเกจ, รายงาน, แก้ข้อมูลติดต่อ, บันทึกจอง staff)
- Chromium/Playwright แบบ inline fixture + mock API: ผ่าน 5 routes ทั้ง viewport 1440px และ 390px, ตรวจ href, ไม่พบ JS error และไม่ล้นแนวนอน การเข้าถึง localhost ถูกจำกัดในสภาพแวดล้อม จึงใช้ inline fixture แทน ไม่ใช่การ deploy หรือโหลด CDN จริง
- SQL 09 ตรวจทานกับ SQL 01–08 เดิม แต่ไม่ได้ execute ใน Supabase/PostgreSQL จริง ต้องสำรองฐานข้อมูลและทดสอบก่อนเผยแพร่
- LINE ID/เบอร์โทรจากผู้ใช้โดยตรง ยังไม่ได้ยืนยันบัญชีปลายทางหรือโทรจริง ลิงก์ที่สร้างจาก ID เป็นค่าเริ่มต้นและแก้เป็นลิงก์เพิ่มเพื่อนจริงได้
