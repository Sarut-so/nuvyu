# คู่มือการติดตั้งและใช้งาน Nuvyu ผ่าน LINE ฉบับสมบูรณ์

คู่มือนี้ครอบคลุมทั้ง **การติดตั้ง (Setup)** และ **การใช้งานจริง (Usage)** บน LINE ครบทั้ง 3 ส่วน:
1. **LINE Login** — ให้สมาชิกเข้าสู่ระบบ Nuvyu ด้วยบัญชี LINE ได้ในคลิกเดียว
2. **LINE LIFF** — เปิดหน้าแผนทริป Nuvyu เต็มจอภายในแอป LINE (ดูแผน, เตรียมตัว, ค่าใช้จ่าย, ตั๋ว/เอกสาร, แผนที่)
3. **LINE OA Group Bot** — เชิญบอทเข้ากลุ่มเที่ยวเพื่อเรียกดูแผนรายวัน เช็กลิสต์ ค่าใช้จ่าย และตั๋ว/ใบจองผ่านการ์ด Flex Message ได้ตลอดเวลา

---

## ส่วนที่ 1: สิ่งที่ต้องเตรียมก่อนติดตั้ง
- บัญชี [LINE Developers Console](https://developers.line.biz/console/) และ [LINE Official Account Manager](https://manager.line.biz/)
- โปรเจกต์ **Supabase** ที่รัน SQL migrations ครบแล้ว (`001` ถึง `005` ใน `supabase/migrations/`) โดยเฉพาะ:
  - `002_line_group_trips.sql` — เก็บการผูกกลุ่ม LINE กับทริป
  - `005_service_role_grants.sql` — ให้บอทอ่านข้อมูลทริปและเอกสาร/ตั๋วผ่าน `service_role` ได้
- URL ของหน้าเว็บ Nuvyu ที่เปิดใช้งานจริง (เช่น `https://sarut-so.github.io/nuvyu/`)

---

## ส่วนที่ 2: การติดตั้งทีละขั้นตอน

### ขั้นที่ 1: เปิดสิทธิ์ให้ LINE OA เข้ากลุ่มแชทและรับ Webhook
1. เข้า [LINE Official Account Manager](https://manager.line.biz/) → เลือกบัญชี LINE OA ของคุณ
2. ไปที่ **Settings → Response settings**
   - เปิด **Allow account to join group and multi-person chats** = **Enabled**
   - เปิด **Webhooks** = **Enabled**
   - ปิด **Auto-response messages** (เพื่อไม่ให้ข้อความตอบกลับอัตโนมัติตีกับคำสั่งของบอท Nuvyu)

---

### ขั้นที่ 2: ตั้งค่า LINE Login และ LINE LIFF
1. เข้า [LINE Developers Console](https://developers.line.biz/console/) → เลือก **Provider เดียวกับ LINE OA**
2. สร้างหรือเปิด **LINE Login Channel** (เลือกประเภท **Web app**)
3. **ตั้งค่า LINE Login (สำหรับล็อกอินเข้าเว็บด้วยบัญชี LINE):**
   - แท็บ **LINE Login → Callback URL** → เพิ่ม URL หน้าล็อกอินของคุณ:
     - เว็บจริง: `https://sarut-so.github.io/nuvyu/login`
     - เครื่องทดสอบ Local: `http://localhost:5173/login`
   - แท็บ **Basic settings** → คัดลอก **Channel ID** และ **Channel secret**
   - *(แนะนำ)* แท็บ **Basic settings → OpenID Connect → Email address permission** → กด Apply เพื่อให้เชื่อมกับบัญชีอีเมลเดิมอัตโนมัติ
   - กดเปลี่ยนสถานะ Channel เป็น **Published**
4. **สร้าง LINE LIFF (สำหรับเปิดหน้าแผนเต็มจอในแชทกลุ่ม LINE):**
   - ไปที่แท็บ **LIFF** ใน Channel เดียวกัน → กด **Add**
   - **Size:** `Full`
   - **Endpoint URL:** `https://sarut-so.github.io/nuvyu/` *(เปลี่ยนเป็น URL เว็บของคุณหากโฮสต์เอง)*
   - **Scopes:** เลือก `profile`, `openid`, `chat_message.write`
   - **Share Target Picker:** **On**
   - กดบันทึก แล้วคัดลอก **LIFF ID** (รูปแบบ `2001234567-AbCdEfGh`)

---

### ขั้นที่ 3: Deploy Edge Functions ขึ้น Supabase (ฟรี)

#### วิธี ก: Deploy ผ่าน Supabase CLI ด้วยตนเอง
```bash
# ล็อกอินและผูกโปรเจกต์
supabase login
supabase link --project-ref <your-project-ref>

# 1) ตั้งค่าและ Deploy LINE Login (line-auth)
supabase secrets set \
  LINE_LOGIN_CHANNEL_ID="YOUR_LINE_LOGIN_CHANNEL_ID" \
  LINE_LOGIN_CHANNEL_SECRET="YOUR_LINE_LOGIN_CHANNEL_SECRET"

supabase functions deploy line-auth --no-verify-jwt

# 2) ตั้งค่าและ Deploy LINE OA Group Bot (line-webhook)
# ใช้ Channel Secret และ Channel Access Token จากแท็บ Messaging API ของ LINE OA
supabase secrets set \
  LINE_CHANNEL_SECRET="YOUR_MESSAGING_CHANNEL_SECRET" \
  LINE_CHANNEL_ACCESS_TOKEN="YOUR_MESSAGING_CHANNEL_ACCESS_TOKEN" \
  LINE_LIFF_ID="YOUR_LIFF_ID" \
  APP_BASE_URL="https://sarut-so.github.io/nuvyu/"

supabase functions deploy line-webhook --no-verify-jwt
```

> **สำคัญ:** ต้องใส่ `--no-verify-jwt` เสมอ เพราะ LINE ยิง Webhook เข้ามาตรง ๆ และฟังก์ชันจะตรวจสอบความถูกต้องด้วยลายเซ็น `X-Line-Signature` ภายในโค้ดอยู่แล้ว

#### วิธี ข: ให้ GitHub Actions Deploy `line-webhook` ให้อัตโนมัติ
โปรเจกต์มีไฟล์ `.github/workflows/deploy-line-bot.yml` พร้อมใช้งานแล้ว เพียงไปที่ GitHub Repository → **Settings → Secrets and variables → Actions**:
- แท็บ **Variables** เพิ่ม `VITE_LIFF_ID`
- แท็บ **Secrets** เพิ่ม:
  - `SUPABASE_ACCESS_TOKEN`
  - `SUPABASE_PROJECT_REF`
  - `LINE_CHANNEL_SECRET`
  - `LINE_CHANNEL_ACCESS_TOKEN`

เมื่อตั้งครบแล้ว สามารถกด **Run workflow** ในแท็บ **Actions → Deploy Nuvyu LINE OA Webhook (Supabase)** หรือแก้ไขไฟล์ใน `supabase/functions/line-webhook/` แล้ว push ขึ้น `main` ได้ทันที

---

### ขั้นที่ 4: วาง Webhook URL ใน LINE Developers Console
1. เข้า **LINE Developers Console** → เลือก **Messaging API Channel** ของ LINE OA
2. แท็บ **Messaging API** → ช่อง **Webhook URL** → วางลิงก์:
   ```text
   https://<your-project-ref>.supabase.co/functions/v1/line-webhook
   ```
3. กด **Verify** (ต้องขึ้น **Success**)
4. เปิด **Use webhook = On**

---

### ขั้นที่ 5: เชื่อม LIFF ID เข้ากับหน้าเว็บ Nuvyu
เลือกทำวิธีใดวิธีหนึ่ง (หรือทั้งสองวิธี):
- **ตั้งค่าถาวรสำหรับทุกคน:** เพิ่ม `VITE_LIFF_ID=<your-liff-id>` ใน `.env` (ตอนรัน Local) หรือใน **GitHub Repository Variables** แล้ว re-deploy
- **ตั้งค่าเฉพาะเครื่องบนหน้าเว็บ:** เปิดทริปใดก็ได้ → กดปุ่ม **`ใช้บน LINE`** → กรอก **LIFF ID** ในช่องตั้งค่า LIFF แล้วกดบันทึก

---

## ส่วนที่ 3: วิธีใช้งานผ่าน LINE (สำหรับผู้ใช้และเพื่อนร่วมทริป)

### 1. ส่งทริปเข้าแชท/กลุ่ม LINE แบบรวดเร็ว (ไม่ต้องมีบอทก็ได้)
1. เปิดทริปบนหน้าเว็บ Nuvyu → กดปุ่ม **`ใช้บน LINE`**
2. เลือกสิทธิ์ให้เพื่อน:
   - **`แก้ไขร่วมกัน (Editor)`** — แก้แผน เพิ่มรายการเตรียมตัว และบันทึกค่าใช้จ่ายร่วมกันได้
   - **`ดูอย่างเดียว (Viewer)`** — เปิดดูแผน ตั๋ว และแผนที่ได้โดยไม่เผลอแก้ไข
3. กด **`ส่งเข้าแชท LINE`** (หรือกด **`คัดลอกลิงก์`** ไปวางในแชท/โน้ตกลุ่ม)
4. เพื่อนที่กดลิงก์แล้วเข้าสู่ระบบ (ด้วย LINE / Google / อีเมล) จะถูกเพิ่มเป็นสมาชิกทริปและซิงก์การแก้ไขแบบเรียลไทม์อัตโนมัติ

### 2. ใช้งานร่วมกับบอท Nuvyu LINE OA ในกลุ่มเที่ยว
1. สร้างกลุ่ม LINE กับเพื่อนแล้วเชิญ **LINE OA** ของคุณเข้ากลุ่ม → บอทจะส่งการ์ด **Nuvyu Trip Passport** พร้อมปุ่มเปิดหน้าแผนเต็มจอทันที
2. **ผูกทริปของคุณเข้ากับกลุ่ม:**
   - เปิดทริปนั้นบนเว็บ Nuvyu → กด **`ใช้บน LINE`** → กด **`คัดลอกคำสั่งเชื่อมกลุ่ม LINE`**
   - วางส่งในกลุ่ม LINE (ข้อความจะขึ้นต้นด้วย `เชื่อมทริป https://...`) → บอทจะตอบยืนยัน **`✅ เชื่อมทริปเข้ากลุ่ม LINE เรียบร้อย`** และอัปเดตการ์ดเป็นทริปของคุณทันที
   - *(หรือจะวางลิงก์แชร์ของ Nuvyu ลงในกลุ่มโดยตรง บอทก็จับและเชื่อมทริปให้อัตโนมัติเช่นกัน)*

### 3. รายการคำสั่งทั้งหมดที่ใช้ในกลุ่ม LINE

| คำสั่ง (พิมพ์แบบไหนก็ได้ในแถวเดียวกัน) | คำอธิบาย |
| :--- | :--- |
| `แผนทริป`, `เปิดแผน`, `ดูแผน`, `ทริป`, `เมนู`, `nuvyu`, `menu` | ส่งการ์ดหลักของทริปพร้อมปุ่มเปิดหน้าเว็บเต็มจอ, เตรียมตัว, ค่าใช้จ่าย และแผนที่ |
| `ดูแผน 1` .. `ดูแผน 8`, `วันที่ 1`, `แผนวัน 1`, `day 1` | ดูตารางเที่ยวของวันนั้น ๆ พร้อมปุ่มเปิดดูวันนั้นบนหน้าเว็บ |
| `เตรียมตัว`, `เตรียมเดินทาง`, `เช็กลิสต์`, `checklist` | ดูรายการเตรียมเดินทางทั้งหมดและสถานะที่ทำเสร็จแล้ว |
| `ค่าใช้จ่าย`, `งบ`, `งบประมาณ`, `budget` | ดูสรุปงบประมาณและรายการที่มีค่าใช้จ่าย |
| `ตั๋วและเอกสาร`, `ตั๋ว`, `เอกสาร`, `ตั๋ว/เอกสาร`, `ใบจอง`, `บอร์ดดิ้งพาส`, `tickets`, `docs` | ดูไฟล์ PDF/รูปตั๋วและรายการจองทั้งหมด พร้อมปุ่มกดเปิดดูเอกสารจากแชทได้ทันที |
| `เชื่อมทริป <ลิงก์แชร์ Nuvyu>` | ผูกหรือเปลี่ยนทริปที่ใช้งานอยู่ในกลุ่ม LINE นี้ |
| `วิธีใช้`, `คำสั่ง`, `ช่วยเหลือ`, `คู่มือ`, `help`, `guide` | ส่งการ์ดคู่มือและปุ่มกดลัดคำสั่งทั้งหมด |
| `แนะนำ Nuvyu`, `เริ่มใช้งาน`, `สร้างทริป`, `start` | ส่งการ์ดแนะนำ Nuvyu พร้อมปุ่มสร้างทริปใหม่ |

---

## ส่วนที่ 4: การแก้ปัญหาที่พบบ่อย (Troubleshooting)

- **กด Verify Webhook แล้วไม่ผ่าน (ขึ้น 401 หรือ Timeout)**
  - ตรวจสอบว่า Deploy ด้วยคำสั่ง `supabase functions deploy line-webhook --no-verify-jwt`
  - ตรวจสอบว่าโปรเจกต์ Supabase ไม่ได้อยู่ในสถานะ **Paused** (ถ้าพักอยู่ ให้กด **Resume project** บน Supabase Dashboard)
- **เชิญบอทเข้ากลุ่มไม่ได้ หรือบอทไม่ตอบข้อความในกลุ่ม**
  - ตรวจที่ LINE OA Manager → **Settings → Response settings** ว่าเปิดทั้ง **Allow account to join group and multi-person chats = Enabled** และ **Webhooks = Enabled**
  - ตรวจที่ LINE Developers Console → แท็บ **Messaging API** ว่าเปิด **Use webhook = On** และตั้งค่า `LINE_CHANNEL_SECRET` / `LINE_CHANNEL_ACCESS_TOKEN` ใน Supabase Secrets ถูกต้อง
- **พิมพ์ `ตั๋วและเอกสาร` แล้วข้อมูลไม่ขึ้น**
  - รัน SQL migration `supabase/migrations/005_service_role_grants.sql` ใน Supabase SQL Editor เพื่อให้ Edge Function อ่านตาราง `trips` ได้
- **กดลิงก์จากกลุ่มแล้วเปิดในเบราว์เซอร์ภายนอกแทนที่จะเต็มจอใน LINE**
  - ตรวจสอบว่าตั้งค่า `LINE_LIFF_ID` ใน Supabase Secrets และ `VITE_LIFF_ID` บนหน้าเว็บแล้ว และ Endpoint URL ของ LIFF ตรงกับโดเมนเว็บจริง
- **เข้าสู่ระบบด้วย LINE แล้วแจ้ง Callback URL ไม่ตรง**
  - ตรวจสอบใน LINE Developers Console → แท็บ **LINE Login → Callback URL** ว่าใส่ลงท้ายด้วย `/login` ตรงกับเว็บที่ใช้ (เช่น `https://sarut-so.github.io/nuvyu/login`)
