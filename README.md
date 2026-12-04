# Nuvyu — Travel Planner (Recovered React + Vite Project)

โปรเจกต์ **Nuvyu** ที่กู้คืนกลับมาเป็นโครงสร้าง **React 19 + Vite + React Router + MapLibre GL + Supabase** พร้อมข้อมูลทริป **TOKYO 2026** (8 วัน · 30 จุดหมาย)

## โครงสร้างโปรเจกต์
- `src/main.jsx` — จุดเริ่มต้นของแอป + โหลดข้อมูลทริป `TOKYO 2026` อัตโนมัติเข้า `localStorage`
- `src/nuvyuCore.jsx` — โค้ดหลักทั้งหมดของแอป Nuvyu (ทุกหน้า, i18n 10 ภาษา, ระบบวางแผนทริป, เตรียมเดินทาง, ค่าใช้จ่าย, ตั๋ว/เอกสาร, แชร์แผน, ดาวน์โหลด PDF, ผู้ช่วย AI, สำรวจ, ใกล้ฉัน, โปรไฟล์ และ Supabase Sync)
- `src/components/TripMap.jsx` — แผนที่ MapLibre GL + OpenFreeMap (`TripMap`, `TripMapPreview`, `NearbyMap`) พร้อมจำลองการเดินตามแผน
- `src/styles/app.css` — CSS หลักทั้งหมดของแอป
- `src/data/tokyo2026.json` — ข้อมูลทริป `TOKYO 2026` (8 วัน · 30 จุดหมาย)
- `src/data/seedTokyo2026.js` — ตัวเติมข้อมูลทริปเริ่มต้นเข้า `localStorage`
- `public/images/places/` — รูปภาพสถานที่ที่กู้คืนได้ (`shibuya.jpg`, `disneysea.jpg`, `sensoji.jpg`, `kamakura.jpg`, `fuji.jpg`, `gala.jpg`, `harajuku.jpg`)
- `.env` — ค่าเชื่อมต่อ Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`)

## วิธีรันบนเครื่องของคุณ
```bash
npm install
npm run dev
```

## วิธี Build สำหรับ Deploy (Vercel / Netlify / Cloudflare Pages)
```bash
npm run build
```
ไฟล์สำหรับขึ้นเว็บจะอยู่ในโฟลเดอร์ `dist/`
