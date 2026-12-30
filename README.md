# Nuvyu — Travel Planner

เว็บแอปพลิเคชันวางแผนการเดินทางแบบครบวงจร พัฒนาด้วย **React 19 + Vite + React Router + MapLibre GL + Supabase** รองรับการซิงก์ข้ามอุปกรณ์ การวางแผนทริปร่วมกับเพื่อนแบบเรียลไทม์ และการใช้งานผ่าน **LINE** ทั้งแชทเดี่ยวและกลุ่มเที่ยว

> 🌐 **เว็บใช้งานจริง (GitHub Pages):** https://sarut-so.github.io/nuvyu/

---

## สารบัญ
- [ฟีเจอร์หลัก](#ฟีเจอร์หลัก)
- [โครงสร้างโปรเจกต์](#โครงสร้างโปรเจกต์)
- [วิธีติดตั้งและรันบนเครื่อง (Local Setup)](#วิธีติดตั้งและรันบนเครื่อง-local-setup)
- [วิธีตั้งค่า Supabase Backend (Cloud Sync, Auth, AI)](#วิธีตั้งค่า-supabase-backend-cloud-sync-auth-ai)
- [วิธีติดตั้งและใช้งานผ่าน LINE](#วิธีติดตั้งและใช้งานผ่าน-line)
  - [1. วิธีใช้งานผ่าน LINE สำหรับผู้ใช้ทั่วไป (ใช้งานได้ทันที)](#1-วิธีใช้งานผ่าน-line-สำหรับผู้ใช้ทั่วไป-ใช้งานได้ทันที)
  - [2. วิธีติดตั้ง LINE Login (เข้าสู่ระบบด้วยบัญชี LINE)](#2-วิธีติดตั้ง-line-login-เข้าสู่ระบบด้วยบัญชี-line)
  - [3. วิธีติดตั้ง LINE LIFF และ LINE OA Bot สำหรับกลุ่มเที่ยว](#3-วิธีติดตั้ง-line-liff-และ-line-oa-bot-สำหรับกลุ่มเที่ยว)
- [วิธี Deploy ขึ้นเว็บจริง](#วิธี-deploy-ขึ้นเว็บจริง)
- [การแก้ปัญหาที่พบบ่อย (Troubleshooting)](#การแก้ปัญหาที่พบบ่อย-troubleshooting)

---

## ฟีเจอร์หลัก
- **วางแผนทริปครบทุกวัน** — จัดตารางเดินทางแต่ละวัน ลากสลับลำดับจุดแวะได้ รายการเตรียมเดินทาง (Checklist) และสรุปค่าใช้จ่าย/งบประมาณ
- **เก็บตั๋วและเอกสาร + แคชออฟไลน์** — แนบไฟล์ PDF/รูปตั๋วและใบจอง พร้อมระบบแคชออฟไลน์ผ่าน IndexedDB และส่งออกแผนเที่ยวเป็น PDF
- **แชร์และวางแผนร่วมกันแบบเรียลไทม์** — แชร์ลิงก์สิทธิ์ `แก้ไขร่วมกัน (Editor)` หรือ `ดูอย่างเดียว (Viewer)` พร้อมแสดงสถานะเพื่อนที่กำลังออนไลน์
- **เชื่อมต่อและใช้งานผ่าน LINE ครบวงจร** — เข้าสู่ระบบด้วย LINE Login, แชร์การ์ดทริปเข้าแชท/กลุ่ม LINE, เปิดแผนเต็มจอผ่าน LINE LIFF และบอท LINE OA ในกลุ่มเที่ยว
- **แผนที่โต้ตอบ (Interactive Map)** — ใช้ MapLibre GL + OpenFreeMap พร้อมระบบสำรวจสถานที่ใกล้ฉัน
- **ผู้ช่วย AI วางแผนทริป** — สร้างและปรับแผนเที่ยวด้วย AI (รองรับ Gemini / OpenAI ผ่าน Supabase Edge Function) และรองรับหลายภาษา (i18n)

---

## โครงสร้างโปรเจกต์
```text
nuvyu/
├── .github/workflows/
│   ├── deploy.yml                 # Build และ Deploy อัตโนมัติขึ้น GitHub Pages
│   ├── deploy-line-bot.yml        # Deploy LINE OA Webhook ขึ้น Supabase อัตโนมัติ
│   └── keep-supabase-alive.yml    # Ping Supabase ทุก 3 วัน ป้องกัน Free Plan Auto-pause
├── docs/
│   └── LINE_OA_GROUP_SETUP.md     # คู่มือตั้งค่า LINE Login, LIFF และ LINE OA Bot ฉบับละเอียด
├── public/images/places/          # รูปภาพสถานที่ประกอบในแอป
├── src/
│   ├── main.jsx                   # จุดเริ่มต้นของแอปและการโหลดข้อมูลเริ่มต้น
│   ├── nuvyuCore.jsx              # โค้ดหลักของแอป Nuvyu (ทุกหน้า, i18n, แผน, งบ, PDF, Sync)
│   ├── components/
│   │   ├── LoginPage.jsx          # หน้าเข้าสู่ระบบ (Email, Google, LINE)
│   │   ├── LineTripButton.jsx     # ปุ่มและหน้าต่างแชร์ทริป / เชื่อมกลุ่ม LINE / ตั้งค่า LIFF
│   │   ├── SharedTripView.jsx     # หน้าดูและร่วมแก้ไขทริปที่แชร์ผ่านลิงก์ / LINE
│   │   └── TripMap.jsx            # แผนที่ MapLibre GL (TripMap, TripMapPreview, NearbyMap)
│   ├── data/                      # จัดการ Auth, LINE Login/LIFF, AI Planner, Cloud Sync, Seed Data
│   └── styles/app.css             # ไฟล์ CSS หลักของแอป
├── supabase/
│   ├── migrations/                # ไฟล์ SQL สร้างตารางและสิทธิ์ (001 - 005)
│   └── functions/
│       ├── ai-planner/            # Edge Function สำหรับผู้ช่วย AI วางแผนทริป
│       ├── line-auth/             # Edge Function สำหรับ LINE Login OAuth 2.0
│       └── line-webhook/          # Edge Function สำหรับ LINE OA Group Bot & Live Share Link
├── .env.example                   # ตัวอย่างไฟล์ตั้งค่า Environment Variables
├── package.json
└── vite.config.js
```

---

## วิธีติดตั้งและรันบนเครื่อง (Local Setup)

### สิ่งที่ต้องเตรียม
- **Node.js** เวอร์ชัน **20 ขึ้นไป** (แนะนำ **Node.js 22 LTS**) พร้อม `npm` — ตรวจสอบได้ด้วยคำสั่ง `node -v`
- **Git** สำหรับดาวน์โหลดซอร์สโค้ด
- *(ไม่บังคับ)* **Supabase CLI** หากต้องการ Deploy Edge Functions หรือเชื่อมต่อ Supabase ของตัวเอง

### ขั้นตอนการติดตั้งทีละขั้น

#### ขั้นที่ 1: ดาวน์โหลดโปรเจกต์
```bash
git clone https://github.com/Sarut-so/nuvyu.git
cd nuvyu
```

#### ขั้นที่ 2: ติดตั้งแพ็กเกจที่จำเป็น
```bash
npm install
```
*(หรือใช้ `npm ci` หากต้องการติดตั้งเวอร์ชันที่ตรงกับ `package-lock.json` เป๊ะ ๆ)*

#### ขั้นที่ 3: สร้างไฟล์ `.env` สำหรับตั้งค่าการเชื่อมต่อ
คัดลอกจากไฟล์ตัวอย่าง:
```bash
cp .env.example .env
```
*(บน Windows PowerShell ใช้ `Copy-Item .env.example .env`)*

จากนั้นเปิดไฟล์ `.env` แล้วใส่ค่าของโปรเจกต์คุณ:
```env
# จำเป็นเมื่อต้องการเชื่อมต่อฐานข้อมูลและบัญชีของ Supabase ตัวเอง
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>

# (ไม่บังคับ) ใส่ LIFF ID เพื่อให้ลิงก์ที่แชร์เปิดเต็มจอในแอป LINE
VITE_LIFF_ID=

# (ไม่บังคับ) ระบุ Base Path ตอน Build เช่น /nuvyu/ สำหรับ GitHub Pages (ค่าเริ่มต้นคือ /)
VITE_BASE=/
```

> **หมายเหตุ:** หากต้องการแค่ลองรันดูหน้าตาแอปบนเครื่องโดยยังไม่สร้าง Supabase ใหม่ สามารถข้ามการแก้ไขค่าใน `.env` ได้ทันที ตัวแอปมีค่าเชื่อมต่อและโหมดใช้งานเบื้องต้นรองรับอยู่แล้ว

#### ขั้นที่ 4: รันแอปในโหมดพัฒนา (Development)
```bash
npm run dev
```
เมื่อรันสำเร็จ ให้เปิดเบราว์เซอร์ไปที่:
- `http://localhost:5173`

#### ขั้นที่ 5: ทดสอบ Build สำหรับใช้งานจริง (Production)
```bash
npm run build
npm run preview
```
ไฟล์ที่พร้อมขึ้นโฮสต์จะถูกสร้างไว้ในโฟลเดอร์ `dist/`

---

## วิธีตั้งค่า Supabase Backend (Cloud Sync, Auth, AI)

หากคุณต้องการโฮสต์ Backend บนบัญชี **Supabase** ของตัวเอง ให้ทำตามขั้นตอนนี้:

### 1. สร้างโปรเจกต์และรันฐานข้อมูล (SQL Migrations)
1. สร้างโปรเจกต์ใหม่ที่ [Supabase Dashboard](https://supabase.com/dashboard)
2. ไปที่ **SQL Editor** แล้วนำไฟล์ SQL ในโฟลเดอร์ `supabase/migrations/` ไปรันตามลำดับ:
   1. `001_collaborative_trips.sql` — ตารางสมาชิกทริปและสิทธิ์ร่วมแก้ไข
   2. `002_line_group_trips.sql` — ตารางผูกกลุ่ม LINE กับทริป
   3. `003_cloud_trip_sharing.sql` — สิทธิ์การแชร์ทริปบนคลาวด์
   4. `004_realtime_and_user_sync.sql` — ซิงก์โปรไฟล์ผู้ใช้และเปิด Realtime
   5. `005_service_role_grants.sql` — สิทธิ์ `service_role` สำหรับบอท LINE ดึงข้อมูลทริปและเอกสาร

### 2. เปิดระบบเข้าสู่ระบบ (Authentication)
ไปที่ **Authentication → URL Configuration** และ **Providers**:
- **Site URL:** `https://<your-domain>/` (เช่น `https://sarut-so.github.io/nuvyu/`)
- **Redirect URLs:** เพิ่ม URL สำหรับกลับมาหลังล็อกอิน เช่น:
  - `http://localhost:5173/profile`
  - `https://<your-domain>/profile`
- **Providers:** เปิดใช้งาน **Email** และ (ถ้าต้องการ) **Google** โดยกรอก Google OAuth Client ID & Secret

### 3. Deploy Edge Functions (AI และ LINE)
ล็อกอินและเชื่อมโปรเจกต์ด้วย Supabase CLI:
```bash
supabase login
supabase link --project-ref <your-project-ref>
```

ตั้งค่า Secrets และ Deploy ฟังก์ชันที่ต้องการใช้:
```bash
# 1) ผู้ช่วย AI วางแผนทริป (เลือกใส่ GEMINI_API_KEY หรือ OPENAI_API_KEY)
supabase secrets set GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
supabase functions deploy ai-planner --no-verify-jwt

# 2) เข้าสู่ระบบด้วย LINE (ดูวิธีรับค่าในหัวข้อ LINE Login ด้านล่าง)
supabase secrets set \
  LINE_LOGIN_CHANNEL_ID="YOUR_LINE_LOGIN_CHANNEL_ID" \
  LINE_LOGIN_CHANNEL_SECRET="YOUR_LINE_LOGIN_CHANNEL_SECRET"
supabase functions deploy line-auth --no-verify-jwt

# 3) บอทกลุ่ม LINE OA (ดูรายละเอียดในหัวข้อ LINE OA ด้านล่าง)
supabase secrets set \
  LINE_CHANNEL_SECRET="YOUR_LINE_MESSAGING_CHANNEL_SECRET" \
  LINE_CHANNEL_ACCESS_TOKEN="YOUR_LINE_CHANNEL_ACCESS_TOKEN" \
  LINE_LIFF_ID="YOUR_LIFF_ID" \
  APP_BASE_URL="https://<your-domain>/"
supabase functions deploy line-webhook --no-verify-jwt
```

> **ป้องกันโปรเจกต์หลับบน Supabase Free Plan:** โปรเจกต์แผนฟรีจะถูก Auto-pause หากไม่มีการใช้งานเกิน 7 วัน โปรเจกต์นี้มีไฟล์ `.github/workflows/keep-supabase-alive.yml` ที่ช่วยส่งคำขอเบา ๆ ทุก 3 วันให้อัตโนมัติเมื่อตั้งค่า `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` ใน GitHub Repository Variables แล้ว

---

## วิธีติดตั้งและใช้งานผ่าน LINE

Nuvyu รองรับการใช้งานร่วมกับ LINE ครบทั้ง **3 รูปแบบ**:
1. **แชร์ทริปและใช้งานในกลุ่ม LINE ทันที** (สำหรับผู้ใช้ทั่วไป)
2. **LINE Login** (เข้าสู่ระบบเว็บ Nuvyu ด้วยบัญชี LINE)
3. **LINE LIFF + LINE OA Group Bot** (เปิดแผนเต็มจอในแอป LINE + เรียกดูแผน/ตั๋ว/ค่าใช้จ่ายผ่านบอทในกลุ่ม)

---

### 1. วิธีใช้งานผ่าน LINE สำหรับผู้ใช้ทั่วไป (ใช้งานได้ทันที)

#### ก. แชร์ทริปให้เพื่อนในแชทหรือกลุ่ม LINE
1. เปิดทริปของคุณบนหน้าเว็บ Nuvyu
2. กดปุ่ม **`ใช้บน LINE`** (ไอคอนแชทสีเขียวด้านบนของหน้าทริป)
3. เลือกสิทธิ์ของเพื่อนที่รับลิงก์:
   - **`แก้ไขร่วมกัน (Editor)`** — เพื่อนช่วยเพิ่ม/แก้แผน รายการเตรียมตัว และค่าใช้จ่ายได้
   - **`ดูอย่างเดียว (Viewer)`** — เพื่อนเปิดดูแผนและเอกสารได้อย่างเดียว
4. เลือกวิธีส่ง:
   - กด **`ส่งเข้าแชท LINE`** เพื่อเลือกเพื่อนหรือกลุ่มที่ต้องการส่งทันที
   - หรือกด **`คัดลอกลิงก์`** เพื่อนำไปวางในแชท/โน้ตกลุ่ม LINE
5. เมื่อเพื่อนกดลิงก์จากกลุ่มแล้วเข้าสู่ระบบ (ด้วย LINE, Google หรืออีเมล) ระบบจะพาเข้าร่วมเป็นสมาชิกทริปและซิงก์ข้อมูลแบบเรียลไทม์อัตโนมัติ

#### ข. เชื่อมทริปเข้ากลุ่ม LINE ที่มีบอท Nuvyu LINE OA
1. สร้างกลุ่ม LINE กับเพื่อนที่ร่วมทริป แล้วเชิญ **LINE OA** ของคุณเข้ากลุ่ม
2. กลับไปที่หน้าเว็บ Nuvyu เปิดทริปที่ต้องการ → กดปุ่ม **`ใช้บน LINE`** → กด **`คัดลอกคำสั่งเชื่อมกลุ่ม LINE`**
3. นำข้อความที่ได้ (รูปแบบ `เชื่อมทริป https://...`) ไปวางส่งในกลุ่ม LINE
4. บอทจะจำทริปนี้ของกลุ่มไว้ทันที พร้อมส่งการ์ด **Nuvyu Trip Passport** ให้ทุกคนในกลุ่มกดเปิดดูได้

#### ค. คำสั่งที่ใช้ได้ในกลุ่ม LINE
สมาชิกทุกคนในกลุ่มสามารถพิมพ์คำสั่งเหล่านี้ในแชทได้ตลอดเวลา:

| คำสั่งที่พิมพ์ในกลุ่ม LINE | สิ่งที่บอทจะตอบกลับ |
| :--- | :--- |
| `แผนทริป` หรือ `เปิดแผน` / `เมนู` | ส่งการ์ดภาพรวมทริป พร้อมปุ่มเปิดหน้าเว็บ, เตรียมตัว, ค่าใช้จ่าย และแผนที่ |
| `ดูแผน 1` .. `ดูแผน 8` หรือ `วันที่ 1` | แสดงตารางเที่ยวของวันนั้น ๆ พร้อมปุ่มเปิดดูวันนั้นเต็มจอ |
| `เตรียมตัว` หรือ `เช็กลิสต์` | แสดงรายการเตรียมเดินทางและจำนวนรายการที่ทำเสร็จแล้ว |
| `ค่าใช้จ่าย` หรือ `งบ` | แสดงสรุปงบประมาณและรายการค่าใช้จ่ายทั้งหมดของทริป |
| `ตั๋วและเอกสาร` หรือ `ตั๋ว` / `ใบจอง` | แสดงไฟล์ PDF/รูปตั๋ว และรายการจองทั้งหมด กดเปิดดูได้จากแชททันที |
| `เชื่อมทริป <ลิงก์แชร์>` | เปลี่ยนหรือผูกทริปใหม่เข้ากับกลุ่ม LINE นี้ |
| `วิธีใช้` หรือ `คำสั่ง` / `help` | ส่งการ์ดคู่มือพร้อมปุ่มกดลัดทุกคำสั่ง |
| `แนะนำ Nuvyu` หรือ `เริ่มใช้งาน` | ส่งการ์ดแนะนำแอปและปุ่มเริ่มสร้างทริปใหม่ |

---

### 2. วิธีติดตั้ง LINE Login (เข้าสู่ระบบด้วยบัญชี LINE)

สำหรับนักพัฒนาที่ต้องการเปิดปุ่ม **"ดำเนินการต่อด้วย LINE"** บนหน้า `/login` ด้วยบัญชี LINE ของตัวเอง:

1. เข้า [LINE Developers Console](https://developers.line.biz/console/) → เลือก Provider → กดสร้าง **LINE Login Channel** (เลือกประเภท **Web app**)
2. ไปที่แท็บ **LINE Login** → ช่อง **Callback URL** ให้ใส่ลิงก์หน้าล็อกอินของแอป:
   - บน GitHub Pages: `https://sarut-so.github.io/nuvyu/login`
   - บนเครื่อง Local: `http://localhost:5173/login`
   *(หากใช้โดเมนของตัวเอง อย่าลืมเพิ่มชื่อโดเมนลงใน `ALLOWED_REDIRECT_HOSTS` ในไฟล์ `supabase/functions/line-auth/index.ts` ด้วย)*
3. ไปที่แท็บ **Basic settings** แล้วคัดลอกค่า:
   - **Channel ID**
   - **Channel secret**
4. เปิดใช้ Email permission (หากต้องการให้ซิงก์กับบัญชีอีเมลเดิมอัตโนมัติ): ไปที่ **Basic settings → OpenID Connect → Email address permission** → กด Apply
5. เปลี่ยนสถานะ Channel จาก *Developing* เป็น **Published** เพื่อให้ผู้ใช้ทั่วไปล็อกอินได้
6. ตั้งค่า Secrets และ Deploy Edge Function `line-auth` บน Supabase:
   ```bash
   supabase secrets set \
     LINE_LOGIN_CHANNEL_ID="YOUR_CHANNEL_ID" \
     LINE_LOGIN_CHANNEL_SECRET="YOUR_CHANNEL_SECRET"

   supabase functions deploy line-auth --no-verify-jwt
   ```

---

### 3. วิธีติดตั้ง LINE LIFF และ LINE OA Bot สำหรับกลุ่มเที่ยว

สรุป 4 ขั้นตอนหลัก (ดูคำแนะนำแบบละเอียดทีละคลิกพร้อมวิธีตั้งค่า GitHub Actions Deploy อัตโนมัติได้ที่ **[docs/LINE_OA_GROUP_SETUP.md](docs/LINE_OA_GROUP_SETUP.md)**):

1. **เปิดสิทธิ์เข้ากลุ่มและ Webhook ให้ LINE OA**
   - เข้า [LINE Official Account Manager](https://manager.line.biz/) → **Settings → Response settings**
   - เปิด **Allow account to join group and multi-person chats = Enabled** และ **Webhooks = Enabled**
2. **สร้าง LINE LIFF (เพื่อให้กดจากแชทแล้วเปิดหน้าเว็บเต็มจอใน LINE)**
   - เข้า **LINE Developers Console → LINE Login Channel → แท็บ LIFF → Add**
   - ตั้ง **Size = `Full`**, **Endpoint URL = URL เว็บของคุณ** (เช่น `https://sarut-so.github.io/nuvyu/`), **Scopes = `profile`, `openid`, `chat_message.write`**, และเปิด **Share Target Picker = On**
   - นำ **LIFF ID** ที่ได้ไปใส่ใน `.env` (`VITE_LIFF_ID`) หรือใส่ใน GitHub Repository Variable `VITE_LIFF_ID` (หรือกรอกตรง ๆ ในหน้าต่าง **`ใช้บน LINE`** บนหน้าเว็บก็ได้)
3. **Deploy `line-webhook` ขึ้น Supabase**
   - รัน SQL migrations (`002_line_group_trips.sql` ถึง `005_service_role_grants.sql`)
   - ตั้งค่า Secrets (`LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_LIFF_ID`, `APP_BASE_URL`) และรัน `supabase functions deploy line-webhook --no-verify-jwt`
4. **เชื่อม Webhook URL ใน LINE Developers Console**
   - เปิด **Messaging API Channel → แท็บ Messaging API → Webhook URL**
   - วาง `https://<your-project-ref>.supabase.co/functions/v1/line-webhook` → กด **Verify** → เปิด **Use webhook = On**

---

## วิธี Deploy ขึ้นเว็บจริง

### 1. Deploy ขึ้น GitHub Pages (แนะนำ — มี Workflow พร้อมแล้ว)
1. ไปที่ GitHub Repository → **Settings → Pages** → เลือก Source เป็น **GitHub Actions**
2. ไปที่ **Settings → Secrets and variables → Actions → แท็บ Variables** แล้วเพิ่ม:
   - `VITE_SUPABASE_URL` — URL โปรเจกต์ Supabase ของคุณ
   - `VITE_SUPABASE_ANON_KEY` — Publishable / Anon Key ของ Supabase
   - `VITE_LIFF_ID` — *(ไม่บังคับ)* LIFF ID สำหรับเปิดเต็มจอใน LINE
3. *(ไม่บังคับ — สำหรับ Deploy บอท LINE อัตโนมัติผ่าน `deploy-line-bot.yml`)* ไปที่แท็บ **Secrets** แล้วเพิ่ม:
   - `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`
4. Push โค้ดขึ้น Branch `main` → ระบบจะ Build และ Deploy ขึ้น GitHub Pages ให้อัตโนมัติ

### 2. Deploy ขึ้น Vercel / Cloudflare Pages / Netlify (ได้ลิงก์สั้นแชร์ง่าย)
- **Deploy ขึ้น Vercel ใน 1 คลิก:** [Deploy Nuvyu on Vercel](https://vercel.com/new/clone?repository-url=https://github.com/Sarut-so/nuvyu&env=VITE_SUPABASE_URL,VITE_SUPABASE_ANON_KEY&project-name=nuvyu)
  - หรือเชื่อม Repo `Sarut-so/nuvyu` ใน [Vercel](https://vercel.com/) / [Cloudflare Pages](https://pages.cloudflare.com/) / [Netlify](https://www.netlify.com/)
  - **Build Command:** `npm run build`
  - **Output Directory:** `dist`
  - **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` และ (ถ้ามี) `VITE_LIFF_ID`
  - โปรเจกต์ตั้งค่า `vercel.json`, `public/_redirects` และ `public/_headers` (SPA Routing + Cache/Security Headers) ไว้ให้พร้อมแล้ว
- **เช็กลิสต์หลังได้โดเมนใหม่ (เช่น `https://nuvyu.vercel.app` หรือ `https://nuvyu.pages.dev`):**
  1. ไปที่ **Supabase → Authentication → URL Configuration → Redirect URLs** แล้วเพิ่ม `https://<your-domain>/profile`
  2. *(ถ้าใช้ LINE Login)* ไปที่ **LINE Developers Console → LINE Login → Callback URL** แล้วเพิ่ม `https://<your-domain>/login` *(โดเมน `nuvyu*.vercel.app` / `nuvyu*.pages.dev` / `nuvyu*.netlify.app` ถูกอนุญาตไว้ใน `line-auth` แล้ว หรือเพิ่มโดเมนเองผ่าน Secret `LINE_ALLOWED_HOSTS`)*
  3. **การป้องกันโควต้า AI (Rate Limit):** ระบบจำกัดการใช้งานอัตโนมัติ (สูงสุด 8 ครั้ง/นาที และ 40–45 เครดิต/วัน) ปรับค่าบนเซิร์ฟเวอร์ได้ด้วย Secret `AI_RATE_LIMIT_PER_MIN` และ `AI_RATE_LIMIT_PER_DAY`

---

## การแก้ปัญหาที่พบบ่อย (Troubleshooting)

- **เข้าสู่ระบบไม่ได้ / ขึ้น `DNS_PROBE_FINISHED_NXDOMAIN` ที่โดเมน `*.supabase.co`**
  - โปรเจกต์ Supabase Free Plan อาจถูกพักอัตโนมัติ (Paused) เพราะไม่มีการใช้งานเกิน 7 วัน
  - แก้ได้โดยเข้า [Supabase Dashboard](https://supabase.com/dashboard) → เลือกโปรเจกต์ → กด **Resume project** แล้วรอ 1–2 นาที (ข้อมูลไม่หาย)
- **กดเข้าสู่ระบบด้วย LINE แล้วแจ้ง `redirect_uri` ไม่ถูกต้อง**
  - ตรวจสอบว่าใน **LINE Developers Console → LINE Login → Callback URL** ใส่ URL ตรงทุกตัวอักษร (เช่น `https://sarut-so.github.io/nuvyu/login` หรือ `http://localhost:5173/login`)
- **เชิญ LINE OA เข้ากลุ่มแล้วบอทไม่ตอบ**
  - ตรวจสอบว่าเปิด **Use webhook = On** ใน LINE Developers Console, เปิด **Webhooks = Enabled** ใน LINE OA Manager และกด **Verify** ผ่านแล้ว
  - ตรวจสอบว่าตอน Deploy `line-webhook` ได้ใส่แฟล็ก `--no-verify-jwt` แล้ว
- **บอทส่งการ์ดได้แต่ดูตั๋ว/เอกสารไม่ขึ้น**
  - ตรวจสอบว่ารัน migration `supabase/migrations/005_service_role_grants.sql` บน Supabase เรียบร้อยแล้ว
