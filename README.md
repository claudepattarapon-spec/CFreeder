# CFreeder

เว็บแอปควบคุมเครื่องให้อาหารแมวอัตโนมัติ (HTML/CSS/JS ล้วน + Supabase) · TH/EN

## ติดตั้ง
1. สร้างโปรเจกต์ที่ supabase.com
2. SQL Editor → รัน `supabase/schema.sql` ทั้งไฟล์
3. Authentication → Providers: เปิด Email (และ Google ถ้าต้องการ) · URL Configuration: ใส่ URL เว็บของคุณใน Site URL / Redirect URLs
4. แก้ `js/config.js` ใส่ `SUPABASE_URL` และ `SUPABASE_ANON_KEY`
5. เสิร์ฟเป็นไฟล์สถิต เช่น `npx serve .` (ต้อง http/https ไม่ใช่เปิดไฟล์ตรงๆ) หรือ deploy ขึ้น GitHub Pages / Vercel / Netlify
6. (ไม่บังคับ) บันทึกรอบที่พลาดอัตโนมัติ: เปิด extension `pg_cron` แล้วรัน
   `select cron.schedule('missed-feeds','*/5 * * * *','select public.mark_missed_schedules()');`

## ลงทะเบียนเครื่อง
SQL Editor:
```sql
select public.register_device('CF-0001', 'PAIR1234', 'รหัสลับของบอร์ด');
```
ผู้ใช้กรอก `CF-0001` + `PAIR1234` ที่หน้าจับคู่ในเว็บ · รหัสลับใส่ในเฟิร์มแวร์ ESP32 (เก็บเป็น hash ในฐานข้อมูล)

## API สำหรับ ESP32 (REST ผ่าน anon key)
`POST {URL}/rest/v1/rpc/<fn>` header `apikey: <anon key>`, `Content-Type: application/json`

| ฟังก์ชัน | พารามิเตอร์ | หน้าที่ |
|---|---|---|
| `device_sync` | p_code, p_secret, p_ssid?, p_rssi?, p_food? | heartbeat ทุก ~3 วิ (เว็บถือว่าออนไลน์ถ้า <90 วิ) คืน commands/schedules/เวลาท้องถิ่น |
| `device_command_update` | p_code, p_secret, p_cmd, p_status (`dispensing`/`done`/`failed`), p_error? | รายงานผลคำสั่งมือ |
| `device_log_schedule` | p_code, p_secret, p_schedule, p_status (`success`/`failed`), p_note? | รายงานผลรอบตามเวลา |
| `device_cam_seen` | p_code, p_secret | ESP32-CAM แจ้งว่าอัปโหลดภาพแล้ว |

ภาพกล้อง: `POST {URL}/storage/v1/object/cam/<DEVICE_CODE>/latest.jpg` (header `x-upsert: true`, `apikey`, `Authorization: Bearer <anon key>`) ทุก 2–3 วินาที

## ขีดจำกัดและหมายเหตุ
- ค่าเริ่มต้น 30 g/ครั้ง, 100 g/วัน (ปรับได้ในตั้งค่า) · ตรวจซ้ำที่ฝั่งฐานข้อมูล
- ระดับอาหารเป็นค่าประมาณ ส่งมาจากบอร์ดผ่าน `p_food` (`full|half|low|empty`)
- ล็อกอินด้วยชื่อผู้ใช้ใช้ฟังก์ชัน `login_email` (เปิดให้ anon เรียก จึงเดาอีเมลจากชื่อผู้ใช้ได้)
