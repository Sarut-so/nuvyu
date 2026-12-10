# Nuvyu — Travel Planner

เว็บแอปพลิเคชันวางแผนการเดินทางแบบครบวงจร พัฒนาด้วย **React 19 + Vite + React Router + MapLibre GL + Supabase**

## ฟีเจอร์หลัก
- วางแผนทริป รายการเตรียมเดินทาง และจัดการค่าใช้จ่าย
- เก็บตั๋ว/เอกสาร แชร์แผน และดาวน์โหลดเป็น PDF
- รองรับการเชื่อมต่อและแชร์ข้อมูลทริปผ่าน LINE
- แผนที่โต้ตอบ (Interactive Map) พร้อมระบบสำรวจสถานที่ใกล้ฉันc
- ผู้ช่วย AI วางแผนทริป และรองรับ 10 ภาษา (i18n)
- ระบบโปรไฟล์และซิงก์ข้อมูลผ่าน Supabase

## โครงสร้างโปรเจกต์
- `src/main.jsx` — จุดเริ่มต้นของแอป และโหลดข้อมูลเริ่มต้นเข้า `localStorage`
- `src/nuvyuCore.jsx` — โค้ดหลักของแอป Nuvyu (ทุกหน้า, i18n, ระบบวางแผน, ค่าใช้จ่าย, PDF, AI และ Supabase Sync)
- `src/components/TripMap.jsx` — แผนที่ MapLibre GL + OpenFreeMap (`TripMap`, `TripMapPreview`, `NearbyMap`)
- `src/styles/app.css` — ไฟล์ CSS หลักของแอป
- `src/data/` — ข้อมูลตัวอย่าง (Seed Data) สำหรับเริ่มต้นใช้งาน
- `public/images/places/` — รูปภาพสถานที่ประกอบในแอป
- `.env` — ค่าเชื่อมต่อ Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)

## วิธีรันบนเครื่องของคุณ
```bash
npm install
npm run dev

## วิธี Build สำหรับ Deploy (Vercel / Netlify / Cloudflare Pages)
```bash
npm run build
```
ไฟล์สำหรับขึ้นเว็บจะอยู่ในโฟลเดอร์ `dist/`
