# วิธีเชื่อม LINE OA เข้ากลุ่มเที่ยวกับ Nuvyu

คู่มือนี้ช่วยให้คุณเชิญ **LINE OA ของคุณ** เข้ากลุ่มแชทเที่ยวกับเพื่อน แล้วทุกคนในกลุ่มสามารถ:
- กดปุ่มจากการ์ด Flex Message เพื่อ **เปิดหน้าแผนทริป Nuvyu เต็มจอในรูปแบบเดียวกับหน้าเว็บ** (ดูแผนเที่ยว, เตรียมเดินทาง, ค่าใช้จ่าย, แผนที่)
- พิมพ์คำสั่งในกลุ่ม เช่น `แผนทริป`, `ดูแผน 1`, `เตรียมตัว`, `ค่าใช้จ่าย`
- เปลี่ยนทริปของกลุ่มได้ง่าย ๆ แค่กดปุ่ม **`ใช้บน LINE` → `คัดลอกคำสั่งเชื่อมกลุ่ม LINE`** บนหน้าเว็บแล้ววางในกลุ่ม

---

## ขั้นที่ 1: เปิดสิทธิ์ให้ LINE OA เข้ากลุ่มแชทได้
1. เข้า [LINE Official Account Manager](https://manager.line.biz/) → เลือกบัญชี LINE OA ของคุณ
2. ไปที่ **Settings → Response settings**
   - เปิด **Allow account to join group and multi-person chats** = **Enabled**
   - เปิด **Webhooks** = **Enabled**
   - ปิด Auto-response messages (ถ้าไม่ต้องการให้ตอบข้อความอัตโนมัติซ้อนกัน)

---

## ขั้นที่ 2: สร้าง LINE LIFF (เพื่อให้กดเปิดหน้าแผนเต็มจอในแชทกลุ่ม LINE)
1. เข้า [LINE Developers Console](https://developers.line.biz/console/) เลือก Provider เดียวกับ LINE OA
2. สร้าง/เปิด **LINE Login Channel** → แท็บ **LIFF** → กด **Add**
   - **Size:** `Full`
   - **Endpoint URL:** `https://sarut-so.github.io/nuvyu/`
   - **Scopes:** `profile`, `openid`, `chat_message.write`
   - **Share Target Picker:** **On**
3. คัดลอก **LIFF ID** (เช่น `2001234567-AbCdEfGh`)

---

## ขั้นที่ 3: Deploy Webhook ขึ้น Supabase Edge Functions (ฟรี)
1. รัน SQL migration `supabase/migrations/002_line_group_trips.sql` ใน Supabase SQL Editor
2. ตั้งค่า Secrets ของ Edge Function (ใช้ค่าจากแท็บ Messaging API ของ LINE OA):
   ```bash
   supabase secrets set \
     LINE_CHANNEL_SECRET="YOUR_CHANNEL_SECRET" \
     LINE_CHANNEL_ACCESS_TOKEN="YOUR_CHANNEL_ACCESS_TOKEN" \
     LINE_LIFF_ID="YOUR_LIFF_ID" \
     APP_BASE_URL="https://sarut-so.github.io/nuvyu/"
   ```
3. Deploy Edge Function (ต้องปิด JWT verification เพราะ LINE เรียก Webhook โดยตรงและตรวจสิทธิ์ด้วย `X-Line-Signature`):
   ```bash
   supabase functions deploy line-webhook --no-verify-jwt
   ```
4. คัดลอก Webhook URL ที่ได้:
   `https://<your-project-ref>.supabase.co/functions/v1/line-webhook`

---

## ขั้นที่ 4: วาง Webhook URL ใน LINE Developers Console
1. เข้า **LINE Developers Console** → เลือก **Messaging API Channel** ของ LINE OA
2. แท็บ **Messaging API** → ช่อง **Webhook URL** → วางลิงก์จากขั้นที่ 3
3. กด **Verify** แล้วเปิด **Use webhook = On**

---

## วิธีใช้งานในกลุ่ม LINE
1. สร้างกลุ่ม LINE กับเพื่อน แล้วเชิญ LINE OA ของคุณเข้ากลุ่ม → บอทจะส่งการ์ด **Nuvyu Trip Passport** พร้อมปุ่ม **เปิดหน้าแผนแบบเว็บ (เต็มจอ)** ทันที
2. ถ้าต้องการเชื่อมกลุ่มกับทริปอื่น: เปิดทริปนั้นบนเว็บ Nuvyu → กดปุ่ม **`ใช้บน LINE`** → กด **`คัดลอกคำสั่งเชื่อมกลุ่ม LINE`** → วางในกลุ่ม LINE ได้เลย
3. คำสั่งที่ใช้ได้ในกลุ่ม:
   - `แผนทริป` / `เปิดแผน` — ส่งการ์ดหลักพร้อมปุ่มเปิดหน้าเว็บ, เตรียมตัว, ค่าใช้จ่าย, แผนที่
   - `ดูแผน 1` .. `ดูแผน 8` (หรือ `วันที่ 1`) — ดูตารางเที่ยวของวันนั้น + ปุ่มเปิดวันนั้นในหน้าเว็บ
   - `เตรียมตัว` — ดูรายการเตรียมเดินทางทั้งหมด
   - `ค่าใช้จ่าย` — ดูสรุปงบประมาณและรายการที่มียอดเงิน
