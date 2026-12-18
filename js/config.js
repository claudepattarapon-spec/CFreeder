// ใส่ค่าจาก Supabase Dashboard > Project Settings > API
// anon key ออกแบบมาให้เปิดเผยในเว็บได้ (ความปลอดภัยอยู่ที่ RLS ใน supabase/schema.sql)
export const SUPABASE_URL = 'https://ihdvvpnulgctjutqgqno.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR-ANON-KEY';

// เครื่องไม่ติดต่อเกินกี่วินาทีถือว่าออฟไลน์
export const ONLINE_WINDOW_S = 90;
// ภาพกล้องเก่าเกินกี่วินาทีถือว่าหยุดนิ่ง
export const FRAME_STALE_S = 10;
// ดึงภาพกล้องทุกกี่วินาที
export const FRAME_POLL_S = 3;
// ค่ารอผลคำสั่งให้อาหาร (วินาที)
export const CMD_UNCONFIRMED_S = 30;
export const CMD_LOCK_S = 10;
