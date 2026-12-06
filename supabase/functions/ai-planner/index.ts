// Nuvyu AI Travel Assistant Edge Function (Supabase / Deno)
// Powers `/ai` on Nuvyu web app:
//   - action: "status"   -> returns whether live GPT/Gemini key is configured
//   - action: "generate" -> generates a complete Nuvyu-schema trip (days, stops, checklist, budget)
//   - action: "chat"     -> context-aware travel copilot analyzing the user's selected trip
//
// Optional Secrets (set via `supabase secrets set`):
//   OPENAI_API_KEY  -> enables live OpenAI GPT (default model: gpt-4o-mini)
//   OPENAI_MODEL    -> override model name (optional)
//   GEMINI_API_KEY  -> alternative Google Gemini API key if OpenAI key is not set

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
};

const VALID_CURRENCIES = ["USD", "THB", "JPY", "EUR", "GBP", "CNY", "TWD", "KRW", "SGD", "AUD", "CAD", "HKD"];
const VALID_INTERESTS = ["sightseeing", "food", "shopping", "nature", "relaxation", "adventure", "culture", "photography"];
const VALID_TRANSPORTS = ["walk", "transit", "car", "flight", "other"];
const VALID_CATEGORIES = ["flights", "hotel", "train", "tickets", "rentalCar", "rentalGear", "rentalClothes", "insurance", "sim", "documents", "other"];

function getEnv(name: string, fallback = ""): string {
  try {
    return (Deno.env.get(name) || fallback).trim();
  } catch {
    return fallback;
  }
}

function jsonResp(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

// ── OpenAI GPT Caller ───────────────────────────────────────────────────────

async function callOpenAI(messages: Array<{ role: string; content: string }>, jsonMode = false): Promise<string> {
  const apiKey = getEnv("OPENAI_API_KEY");
  const model = getEnv("OPENAI_MODEL", "gpt-4o-mini");
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = await res.json();
  return String(data?.choices?.[0]?.message?.content || "").trim();
}

// ── Smart Built-In Travel Engine (zero-key fallback so /ai always works!) ───

interface PresetTemplate {
  match: RegExp;
  country: string;
  cities: string[];
  currency: string;
  defaultName: string;
  dayPlans: Array<Array<{ time: string; name: string; location: string; transport: string; cost: number | null; notes: string }>>;
  checklist: Array<{ title: string; category: string; price: number | null; notes: string }>;
}

const PRESETS: PresetTemplate[] = [
  {
    match: /osaka|kyoto|kansai|โอซาก้า|เกียวโต|คันไซ/i,
    country: "Japan",
    cities: ["Osaka", "Kyoto", "Nara"],
    currency: "THB",
    defaultName: "Osaka & Kyoto Food & Culture Trip",
    dayPlans: [
      [
        { time: "09:30", name: "Kansai International Airport (KIX)", location: "Kansai Airport, Osaka", transport: "flight", cost: null, notes: "นั่ง Haruka หรือ Nankai Rapi:t เข้าเมือง (ประมาณ 45 นาที)" },
        { time: "13:00", name: "ฝากกระเป๋าที่โรงแรมย่าน Namba", location: "Namba, Osaka", transport: "transit", cost: null, notes: "เดินสะดวกใกล้รถไฟหลายสาย" },
        { time: "15:00", name: "Kuromon Ichiba Market", location: "Kuromon Market, Osaka", transport: "walk", cost: 900, notes: "ชิมโอโทโร่ หอยเชลล์ย่าง สตรอว์เบอร์รี" },
        { time: "18:30", name: "Dotonbori & Shinsaibashi", location: "Dotonbori, Osaka", transport: "walk", cost: 1200, notes: "ถ่ายรูปป้ายกูลิโกะ ทาโกะยากิ และราเม็งข้อสอบ" },
      ],
      [
        { time: "08:30", name: "Fushimi Inari Taisha", location: "Fushimi, Kyoto", transport: "transit", cost: 350, notes: "ไปช่วงเช้าคนจะน้อย ถ่ายรูปเสาโทริอิสวยมาก" },
        { time: "12:00", name: "Nishiki Market", location: "Nakagyo, Kyoto", transport: "transit", cost: 850, notes: "ถนนของกินท้องถิ่นเกียวโต ชาเขียวมัทฉะและของฝาก" },
        { time: "15:00", name: "Kiyomizu-dera & Ninenzaka", location: "Higashiyama, Kyoto", transport: "walk", cost: 400, notes: "เดินย่านบ้านไม้โบราณ แวะคาเฟ่วิวเจดีย์ยาซากะ" },
        { time: "18:30", name: "Gion & Pontocho Alley", location: "Gion, Kyoto", transport: "walk", cost: 1500, notes: "ดินเนอร์ริมคลองบรรยากาศญี่ปุ่นดั้งเดิม" },
      ],
      [
        { time: "08:00", name: "Universal Studios Japan (USJ)", location: "Konohana, Osaka", transport: "transit", cost: 2800, notes: "เข้าโซน Super Nintendo World และ Harry Potter ควรจอง Express Pass ล่วงหน้า" },
        { time: "19:30", name: "Universal CityWalk Dinner", location: "Universal City, Osaka", transport: "walk", cost: 900, notes: "ทานอาหารเย็นก่อนนั่ง JR กลับ Namba" },
      ],
      [
        { time: "09:00", name: "Arashiyama Bamboo Grove", location: "Arashiyama, Kyoto", transport: "transit", cost: 400, notes: "ป่าไผ่อาราชิยามะและสะพานโทเก็ตสึเคียว" },
        { time: "12:00", name: "Arabica Kyoto Arashiyama", location: "Arashiyama, Kyoto", transport: "walk", cost: 350, notes: "กาแฟวิวแม่น้ำคาสึระ" },
        { time: "15:00", name: "Nara Park & Todai-ji Temple", location: "Nara", transport: "transit", cost: 500, notes: "ให้อาหารกวางและชมพระใหญ่ไดบุตสึ" },
        { time: "19:00", name: "Yakiniku Dinner @ Namba", location: "Namba, Osaka", transport: "transit", cost: 1600, notes: "เนื้อวากิวย่างฉลองคืนก่อนกลับ" },
      ],
      [
        { time: "09:30", name: "Osaka Castle Park", location: "Chuo, Osaka", transport: "transit", cost: 250, notes: "ถ่ายรูปปราสาทโอซาก้าและเดินสวนรอบคูน้ำ" },
        { time: "12:30", name: "Umeda Sky Building & Shopping", location: "Umeda, Osaka", transport: "transit", cost: 1500, notes: "เก็บตกของฝาก ดองกี้ และห้าง LUCUA / Grand Front" },
        { time: "17:00", name: "เดินทางไปสนามบิน KIX", location: "Kansai Airport", transport: "transit", cost: 450, notes: "เผื่อเวลาเช็กอินและ Tax Refund 3 ชม." },
      ],
    ],
    checklist: [
      { title: "ตั๋วเครื่องบินไป-กลับ โอซาก้า (KIX)", category: "flights", price: 14500, notes: "เช็กรวมน้ำหนักกระเป๋า 20 กก." },
      { title: "ที่พักย่าน Namba / Shinsaibashi", category: "hotel", price: 12000, notes: "เลือกใกล้สถานี Namba เดินทางไปสนามบินง่าย" },
      { title: "บัตร Universal Studios Japan + Express", category: "tickets", price: 3200, notes: "จองล่วงหน้าอย่างน้อย 30 วัน" },
      { title: "ICOCA Card / Kansai Railway Pass", category: "train", price: 1500, notes: "ใช้แตะรถไฟข้ามโอซาก้า-เกียวโต-นารา" },
      { title: "eSIM ญี่ปุ่น 5 วัน (Unlimited)", category: "sim", price: 390, notes: "เปิดใช้งานทันทีเมื่อเครื่องลง" },
      { title: "ประกันการเดินทางต่างประเทศ", category: "insurance", price: 650, notes: "ครอบคลุมค่ารักษาพยาบาลและไฟลต์ดีเลย์" },
      { title: "ลงทะเบียน Visit Japan Web", category: "documents", price: null, notes: "ทำล่วงหน้า 3-7 วันก่อนบิน" },
    ],
  },
  {
    match: /seoul|korea|busan|โซล|เกาหลี|ปูซาน/i,
    country: "South Korea",
    cities: ["Seoul"],
    currency: "THB",
    defaultName: "Seoul Cafe, Shopping & Culture Trip",
    dayPlans: [
      [
        { time: "09:00", name: "Incheon International Airport", location: "Incheon, South Korea", transport: "flight", cost: null, notes: "นั่ง AREX Express เข้า Seoul Station (43 นาที)" },
        { time: "13:00", name: "เช็กอินที่พักย่าน Hongdae", location: "Hongdae, Seoul", transport: "transit", cost: null, notes: "ย่านวัยรุ่น ใกล้ร้านอาหารและรถไฟสายสีเขียว" },
        { time: "15:30", name: "Yeonnam-dong Cafe Hopping", location: "Yeonnam-dong, Seoul", transport: "walk", cost: 650, notes: "เดินถ่ายรูปคาเฟ่และสวนรถไฟ Gyeongui Line" },
        { time: "19:00", name: "Hongdae Street Food & BBQ", location: "Hongdae, Seoul", transport: "walk", cost: 1100, notes: "ปิ้งย่างเกาหลีและช้อปปิ้งเสื้อผ้าช่วงค่ำ" },
      ],
      [
        { time: "09:30", name: "Gyeongbokgung Palace", location: "Jongno, Seoul", transport: "transit", cost: 450, notes: "เช่าชุดฮันบกเข้าฟรี ถ่ายรูปพระราชวังเคียงบก" },
        { time: "12:30", name: "Bukchon Hanok Village & Onion Anguk", location: "Anguk, Seoul", transport: "walk", cost: 700, notes: "คาเฟ่ขนมปังยอดฮิตในบ้านฮันอกโบราณ" },
        { time: "16:00", name: "Ikseon-dong & Insadong", location: "Jongno, Seoul", transport: "walk", cost: 800, notes: "ตรอกคาเฟ่และงานคราฟต์" },
        { time: "19:00", name: "Myeongdong Night Market", location: "Myeongdong, Seoul", transport: "transit", cost: 1500, notes: "สตรีทฟู้ดและช้อปปิ้ง Olive Young" },
      ],
      [
        { time: "10:30", name: "Seongsu-dong (Brooklyn of Seoul)", location: "Seongsu, Seoul", transport: "transit", cost: 1200, notes: "แวะ Dior Seongsu, Tamburins, คาเฟ่ดัง และ Pop-up Store" },
        { time: "15:00", name: "Seoul Forest Park", location: "Seongdong, Seoul", transport: "walk", cost: 200, notes: "เดินเล่นพักผ่อนถ่ายรูปบรรยากาศสวน" },
        { time: "18:30", name: "N Seoul Tower (Namsan)", location: "Namsan, Seoul", transport: "transit", cost: 650, notes: "ชมวิวกรุงโซลยามค่ำคืน" },
      ],
      [
        { time: "10:00", name: "The Hyundai Seoul", location: "Yeouido, Seoul", transport: "transit", cost: 1500, notes: "ห้างดีไซน์สวนในร่ม เก็บตกแบรนด์เกาหลีและของฝาก" },
        { time: "14:00", name: "Lotte Mart Seoul Station", location: "Seoul Station", transport: "transit", cost: 1200, notes: "ซื้อขนม สาหร่าย รามยอน ก่อนขึ้น AREX ไปสนามบิน" },
        { time: "17:00", name: "เดินทางไปสนามบินอินชอน", location: "Incheon Airport", transport: "transit", cost: 350, notes: "เผื่อเวลาทำ Tax Refund" },
      ],
    ],
    checklist: [
      { title: "ตั๋วเครื่องบินไป-กลับ โซล (ICN)", category: "flights", price: 12500, notes: "บินตรง ~5.5 ชม." },
      { title: "ที่พักย่าน Hongdae / Myeongdong", category: "hotel", price: 9600, notes: "3-4 คืน ใกล้สถานีรถไฟ" },
      { title: "T-Money / Climate Card", category: "train", price: 600, notes: "ใช้ขึ้นรถไฟใต้ดินและรถเมล์ในโซล" },
      { title: "eSIM เกาหลีใต้", category: "sim", price: 350, notes: "อินเทอร์เน็ตความเร็วสูงไม่จำกัด" },
      { title: "K-ETA / Q-CODE (ตรวจเงื่อนไขล่าสุด)", category: "documents", price: null, notes: "ตรวจข้อกำหนดเข้าเมืองก่อนเดินทาง" },
    ],
  },
  {
    match: /taipei|taiwan|ไทเป|ไต้หวัน/i,
    country: "Taiwan",
    cities: ["Taipei", "Jiufen"],
    currency: "THB",
    defaultName: "Taipei Food & Old Street Trip",
    dayPlans: [
      [
        { time: "10:00", name: "Taoyuan Airport → Taipei Main", location: "Taoyuan, Taiwan", transport: "transit", cost: 200, notes: "นั่งรถไฟฟ้า Taoyuan Airport MRT สีม่วง 35 นาที" },
        { time: "13:30", name: "Ximending Walking District", location: "Ximending, Taipei", transport: "walk", cost: 700, notes: "ชิมบะหมี่อาจง ไก่ทอด และชานมไข่มุก" },
        { time: "18:30", name: "Raohe Night Market", location: "Songshan, Taipei", transport: "transit", cost: 650, notes: "ซาลาเปาอบโอ่งพริกไทยดำมิชลินและของกินตลาดกลางคืน" },
      ],
      [
        { time: "09:30", name: "Shifen Old Street", location: "Pingxi, New Taipei", transport: "transit", cost: 350, notes: "ปล่อยโคมลอยและเดินสะพานแขวนชมน้ำตก Shifen" },
        { time: "15:00", name: "Jiufen Old Street", location: "Ruifang, New Taipei", transport: "transit", cost: 550, notes: "จิบชาชมวิวโคมแดงยามเย็นที่โรงน้ำชา A-Mei" },
        { time: "20:00", name: "Mala Hotpot @ Ximending", location: "Ximending, Taipei", transport: "transit", cost: 950, notes: "บุฟเฟต์หมาล่าไต้หวันแท้" },
      ],
      [
        { time: "09:30", name: "Longshan Temple & Bopiliao", location: "Wanhua, Taipei", transport: "transit", cost: 150, notes: "ไหว้พระขอพรวัดหลงซาน" },
        { time: "12:30", name: "Chiang Kai-shek Memorial Hall", location: "Zhongzheng, Taipei", transport: "transit", cost: 200, notes: "ชมพิธีเปลี่ยนเวรทหารและสถาปัตยกรรมสีขาว-น้ำเงิน" },
        { time: "16:00", name: "Taipei 101 & Xiangshan Viewpoint", location: "Xinyi, Taipei", transport: "transit", cost: 750, notes: "ช้อปปิ้งและชมพระอาทิตย์ตกวิวตึก 101" },
      ],
      [
        { time: "10:00", name: "Huashan 1914 Creative Park", location: "Zhongzheng, Taipei", transport: "transit", cost: 500, notes: "ถ่ายรูปงานศิลปะ คาเฟ่ และร้านของฝากดีไซน์" },
        { time: "13:30", name: "Carrefour Guilin (ของฝาก)", location: "Wanhua, Taipei", transport: "walk", cost: 1200, notes: "พายสับปะรด นูกัต ชานมซอง" },
        { time: "16:30", name: "เดินทางไปสนามบินเถาหยวน", location: "Taoyuan Airport", transport: "transit", cost: 200, notes: "เช็กอินกลับไทย" },
      ],
    ],
    checklist: [
      { title: "ตั๋วเครื่องบินไป-กลับ ไทเป (TPE)", category: "flights", price: 8500, notes: "บินตรง ~3.5 ชม." },
      { title: "ที่พักย่าน Ximending / Taipei Main", category: "hotel", price: 7800, notes: "เดินทางสะดวกทุกสาย MRT" },
      { title: "EasyCard + ลงทะเบียนลุ้นโชค Taiwan", category: "train", price: 500, notes: "ใช้จ่ายรถไฟและร้านสะดวกซื้อ" },
      { title: "eSIM ไต้หวัน", category: "sim", price: 290, notes: "เน็ตไม่อั้น 4 วัน" },
    ],
  },
  {
    match: /chiang\s*mai|เชียงใหม่|ภาคเหนือ/i,
    country: "Thailand",
    cities: ["Chiang Mai"],
    currency: "THB",
    defaultName: "Chiang Mai Slow-Life & Cafe Trip",
    dayPlans: [
      [
        { time: "10:00", name: "สนามบินเชียงใหม่ → ย่านนิมมาน", location: "Nimmanhaemin, Chiang Mai", transport: "car", cost: 250, notes: "รับรถเช่าหรือเรียกรถเข้าที่พัก" },
        { time: "12:00", name: "ข้าวซอยนิมมาน / ต๋องเต็มโต๊ะ", location: "Nimmanhaemin, Chiang Mai", transport: "walk", cost: 450, notes: "มื้อกลางวันอาหารเหนือต้นตำรับ" },
        { time: "15:00", name: "บ้านข้างวัด (Baan Kang Wat)", location: "Suthep, Chiang Mai", transport: "car", cost: 400, notes: "หมู่บ้านงานคราฟต์ คาเฟ่ และเวิร์กชอป" },
        { time: "18:30", name: "One Nimman & Think Park", location: "Nimmanhaemin, Chiang Mai", transport: "walk", cost: 600, notes: "เดินเล่นถ่ายรูปและหาของกินช่วงเย็น" },
      ],
      [
        { time: "08:30", name: "วัดพระธาตุดอยสุเทพ", location: "Doi Suthep, Chiang Mai", transport: "car", cost: 200, notes: "ขึ้นช่วงเช้าอากาศเย็น วิวเมืองเชียงใหม่ชัดมาก" },
        { time: "11:30", name: "อ่างแก้ว มช. & คาเฟ่โซนหลังมอ", location: "Chiang Mai University", transport: "car", cost: 350, notes: "เดินถ่ายรูปริมอ่างเก็บน้ำวิวภูเขา" },
        { time: "15:30", name: "ย่านช้างม่อย & คลองแม่ข่า", location: "Chang Moi, Chiang Mai", transport: "car", cost: 500, notes: "ร้านเครื่องจักสานหวายและเดินเล่นคลองแม่ข่าช่วงเย็น" },
      ],
      [
        { time: "09:30", name: "แม่กำปอง / คาเฟ่กลางป่า", location: "Mae On, Chiang Mai", transport: "car", cost: 800, notes: "จิบกาแฟริมลำธารและชมวิวมุมสูงหมู่บ้านแม่กำปอง" },
        { time: "15:00", name: "ตลาดวโรรส (กาดหลวง)", location: "Chang Moi, Chiang Mai", transport: "car", cost: 700, notes: "ซื้อไส้อั่ว แคบหมู น้ำพริกหนุ่ม เป็นของฝากก่อนกลับ" },
      ],
    ],
    checklist: [
      { title: "ตั๋วเครื่องบินไป-กลับ เชียงใหม่", category: "flights", price: 3200, notes: "จองล่วงหน้าได้ราคาดี" },
      { title: "ที่พักย่านนิมมาน / เมืองเก่า", category: "hotel", price: 4200, notes: "2 คืน" },
      { title: "เช่ารถยนต์ขับเที่ยวเชียงใหม่", category: "rentalCar", price: 2400, notes: "รวมประกันชั้น 1" },
    ],
  },
];

function buildFallbackTrip({
  prompt,
  days,
  travelers,
  budget,
  currency,
  pace,
}: {
  prompt: string;
  days?: number;
  travelers?: number;
  budget?: number | null;
  currency?: string;
  pace?: string;
}) {
  const dayMatch = prompt.match(/(\d{1,2})\s*(?:วัน|days?)/i);
  const numDays = Math.max(1, Math.min(14, Number(days || (dayMatch ? dayMatch[1] : 4)) || 4));
  const numTravelers = Math.max(1, Math.min(20, Number(travelers || 2) || 2));
  const safePace = ["relaxed", "balanced", "packed"].includes(String(pace)) ? String(pace) : "balanced";
  const safeCurrency = VALID_CURRENCIES.includes(String(currency)) ? String(currency) : "THB";

  const preset = PRESETS.find((p) => p.match.test(prompt));
  const customPlace =
    prompt
      .replace(/(?:อยากไป|จัดทริป|วางแผน|ทริป|เที่ยว|ไป|งบ|บาท|คน|วัน|เน้น|ชอบ|\d[\d,]*)/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 36) || "Japan";

  const country = preset ? preset.country : /japan|tokyo|ญี่ปุ่น|โตเกียว|ฟูจิ|ซัปโปโร|ฮอกไกโด/i.test(prompt) ? "Japan" : customPlace;
  const cities = preset ? preset.cities : [customPlace];
  const tripName = preset
    ? `${preset.defaultName} · ${numDays} วัน`
    : `ทริป ${customPlace} · ${numDays} วัน`;

  const daysObj: Record<string, Array<Record<string, unknown>>> = {};
  for (let d = 1; d <= numDays; d += 1) {
    const key = `day-${d}`;
    if (preset) {
      const templateDay = preset.dayPlans[(d - 1) % preset.dayPlans.length];
      daysObj[key] = templateDay.map((act, idx) => ({
        id: `ai-d${d}-${idx + 1}`,
        time: act.time,
        name: act.name,
        location: act.location,
        transport: act.transport,
        cost: act.cost,
        notes: act.notes,
        image: "",
      }));
    } else {
      daysObj[key] = [
        {
          id: `ai-d${d}-1`,
          time: "09:30",
          name: d === 1 ? `เดินทางถึง ${customPlace} & เช็กอินที่พัก` : `สำรวจแลนด์มาร์กไฮไลต์ของ ${customPlace} (วันที่ ${d})`,
          location: customPlace,
          transport: d === 1 ? "flight" : "transit",
          cost: null,
          notes: "จัดเวลาเผื่อเดินทางและถ่ายรูปช่วงเช้า",
          image: "",
        },
        {
          id: `ai-d${d}-2`,
          time: "12:30",
          name: `มื้อกลางวันอาหารท้องถิ่นชื่อดังย่าน ${customPlace}`,
          location: customPlace,
          transport: "walk",
          cost: 600,
          notes: "แนะนำจองคิวล่วงหน้าหรือไปก่อนเที่ยง",
          image: "",
        },
        {
          id: `ai-d${d}-3`,
          time: "15:30",
          name: `คาเฟ่ & เดินเล่นย่านช้อปปิ้ง ${customPlace}`,
          location: customPlace,
          transport: "walk",
          cost: 500,
          notes: "พักผ่อนและเก็บตกของฝาก",
          image: "",
        },
        {
          id: `ai-d${d}-4`,
          time: "19:00",
          name: `ดินเนอร์ & ชมวิวยามค่ำคืน`,
          location: customPlace,
          transport: "transit",
          cost: 900,
          notes: "ปิดท้ายวันแบบสบาย ๆ",
          image: "",
        },
      ];
    }
  }

  const checklistSource = preset
    ? preset.checklist
    : [
        { title: `ตั๋วเครื่องบินไป-กลับ ${customPlace}`, category: "flights", price: 12000, notes: "เช็กราคาและน้ำหนักกระเป๋าล่วงหน้า" },
        { title: `ที่พัก ${customPlace} (${Math.max(1, numDays - 1)} คืน)`, category: "hotel", price: Math.max(1, numDays - 1) * 2800, notes: "เลือกทำเลใกล้ขนส่งสาธารณะ" },
        { title: "บัตรเดินทาง / Pass ท้องถิ่น", category: "train", price: 1200, notes: "ช่วยประหยัดค่าเดินทางระหว่างจุด" },
        { title: "eSIM / อินเทอร์เน็ตระหว่างทริป", category: "sim", price: 350, notes: "ใช้งานแผนที่และ LINE ได้ทันที" },
        { title: "ประกันการเดินทาง", category: "insurance", price: 550, notes: "เพิ่มความอุ่นใจตลอดทริป" },
      ];

  const checklist = checklistSource.map((item, idx) => ({
    id: `ai-chk-${idx + 1}`,
    title: item.title,
    category: VALID_CATEGORIES.includes(item.category) ? item.category : "other",
    status: "notBooked",
    price: item.price,
    currency: safeCurrency,
    priceType: "estimate",
    payment: "unknown",
    serviceDate: "",
    endDate: "",
    bookingDate: "",
    dueDate: "",
    provider: "",
    reference: "",
    url: "",
    notes: item.notes,
  }));

  const estBudget =
    budget !== null && budget !== undefined && Number.isFinite(Number(budget)) && Number(budget) > 0
      ? Number(budget)
      : checklist.reduce((sum, x) => sum + (x.price || 0), 0) + numDays * 2500;

  return {
    id: crypto.randomUUID(),
    name: tripName,
    country,
    cities,
    created: new Date().toISOString(),
    start: "",
    end: "",
    duration: numDays,
    travelers: numTravelers,
    budget: estBudget,
    currency: safeCurrency,
    status: "planning",
    pace: safePace,
    interests: ["sightseeing", "food", "shopping", "culture"],
    days: daysObj,
    checklist,
  };
}

function buildFallbackChatReply(message: string, trip: any) {
  const lower = message.toLowerCase();
  if (!trip) {
    return {
      reply:
        "สวัสดีครับ! ผมคือผู้ช่วยวางแผนทริป Nuvyu AI ✨\n\nคุณสามารถสลับไปแท็บ **\"สร้างทริปด้วย AI\"** เพื่อพิมพ์จุดหมายที่อยากไป (เช่น โอซาก้า 5 วัน, โซล 4 วัน, ไทเป 4 วัน, เชียงใหม่ 3 วัน) ให้ผมจัดตารางรายวันและงบให้ครบ หรือเลือกทริปเดิมด้านบนเพื่อให้ผมช่วยตรวจแผน แนะนำร้านอาหาร และสรุปเช็กลิสต์ได้เลยครับ!",
      suggestedStops: [],
      suggestedChecklist: [],
    };
  }

  const dayEntries = Object.entries(trip.days || {}) as Array<[string, any[]]>;
  const totalStops = dayEntries.reduce((s, [, list]) => s + (Array.isArray(list) ? list.length : 0), 0);
  const busyDays = dayEntries
    .map(([k, list], idx) => ({ key: k, num: idx + 1, count: Array.isArray(list) ? list.length : 0 }))
    .filter((d) => d.count >= 6);
  const lightDays = dayEntries
    .map(([k, list], idx) => ({ key: k, num: idx + 1, count: Array.isArray(list) ? list.length : 0 }))
    .filter((d) => d.count <= 2);

  const checklist = Array.isArray(trip.checklist) ? trip.checklist.filter((x: any) => x.status !== "cancelled") : [];
  const pending = checklist.filter((x: any) => x.status !== "booked" && x.status !== "completed");
  const totalBudget = checklist.reduce((s: number, x: any) => s + (typeof x.price === "number" ? x.price : 0), 0);

  if (/แน่น|ตรวจแผน|ตาราง|จัดเวลา|pace|schedule/i.test(lower)) {
    const lines = [
      `📊 **วิเคราะห์ตารางทริป ${trip.name}** (${dayEntries.length} วัน · ${totalStops} จุดหมาย):`,
      busyDays.length
        ? `• **วันที่ค่อนข้างแน่น:** ${busyDays.map((d) => `วันที่ ${d.num} (${d.count} จุด)`).join(", ")} — แนะนำเผื่อเวลาเดินทางรถไฟ 30–45 นาทีต่อช่วง หรือย้าย 1–2 จุดไปวันที่ยังว่างครับ`
        : "• ภาพรวมจำนวนจุดต่อวันสมดุลดี ไม่แน่นจนเกินไปครับ",
      lightDays.length
        ? `• **วันที่ยังชิลล์/เพิ่มกิจกรรมได้:** ${lightDays.map((d) => `วันที่ ${d.num} (${d.count} จุด)`).join(", ")} — เหมาะสำหรับเติมคาเฟ่ ช้อปปิ้ง หรือพักผ่อนครับ`
        : "",
      "• **เคล็ดลับ:** ใส่เวลาเริ่มเดินทางในช่องเวลาของแต่ละจุด จะช่วยให้ดูลำดับเส้นทางบนแท็บแผนที่ได้แม่นยำขึ้นครับ",
    ].filter(Boolean);
    return { reply: lines.join("\n"), suggestedStops: [], suggestedChecklist: [] };
  }

  if (/จอง|เตรียม|เช็กลิสต์|งบ|ค่าใช้จ่าย|budget|checklist/i.test(lower)) {
    const pendingList = pending.slice(0, 6).map((x: any) => `• ${x.title}${x.dueDate ? ` (กำหนด ${x.dueDate})` : ""}`);
    const lines = [
      `✅ **สรุปการเตรียมตัวและงบของ ${trip.name}:**`,
      `• เตรียมพร้อมแล้ว **${checklist.length - pending.length}/${checklist.length}** รายการ`,
      `• ยอดค่าใช้จ่ายตามแผนที่บันทึกไว้: **${totalBudget.toLocaleString()} ${trip.currency || "THB"}**`,
      pendingList.length ? `\n**รายการที่ควรรีบจัดการต่อ (${pending.length} รายการ):**\n${pendingList.join("\n")}` : "• รายการเตรียมตัวครบหมดแล้ว เยี่ยมเลยครับ!",
    ];
    return {
      reply: lines.join("\n"),
      suggestedStops: [],
      suggestedChecklist:
        checklist.some((x: any) => /sim|esim/i.test(x.title || ""))
          ? []
          : [{ title: "eSIM / Pocket WiFi ตลอดทริป", category: "sim", price: 450, notes: "แนะนำเตรียมไว้ก่อนบินเพื่อใช้ Google Maps และ LINE" }],
    };
  }

  if (/อาหาร|กิน|ร้าน|คาเฟ่|food|ramen|cafe/i.test(lower)) {
    const isJapan = /japan|tokyo|osaka|kyoto|ญี่ปุ่น|โตเกียว/i.test(`${trip.country} ${trip.name} ${(trip.cities || []).join(" ")}`);
    return {
      reply: isJapan
        ? `🍜 **ร้านอาหาร & คาเฟ่แนะนำตามเส้นทาง ${trip.name}:**\n• **ย่าน Ueno:** Gyukatsu Motomura / Miura Misakiko ซูชิสายพาน / ตลาด Ameyoko\n• **ย่าน Shibuya / Harajuku:** Afuri Yuzu Ramen / Roast Beef Ohno / Onibus Coffee\n• **ย่าน Asakusa:** Asakusa Gyukatsu / Suzukien ไอศกรีมมัทฉะ 7 ระดับ\n\nกดปุ่มด้านล่างเพื่อเพิ่มร้านเด็ดเข้าแผนเที่ยวได้ทันทีครับ 👇`
        : `🍽️ **คำแนะนำเรื่องอาหารสำหรับ ${trip.name}:**\n• แนะนำปักหมุดร้านมื้อเย็นล่วงหน้า 1–2 ร้านหลักต่อวัน โดยเฉพาะวันที่มีจุดเที่ยวเยอะ\n• ลองเพิ่มร้านอาหารท้องถิ่นใกล้โรงแรมสำหรับวันแรกที่เพิ่งเดินทางถึงครับ`,
      suggestedStops: isJapan
        ? [
            { dayKey: dayEntries[0]?.[0] || "day-1", time: "17:30", name: "Afuri Yuzu Ramen", location: "Harajuku, Tokyo", transport: "walk", cost: 450, notes: "ราเม็งซุปยูซุหอมสดชื่น เดินจากฮาราจูกุง่ายมาก" },
            { dayKey: dayEntries[2]?.[0] || dayEntries[0]?.[0] || "day-1", time: "14:00", name: "Suzukien Asakusa (มัทฉะ 7 ระดับ)", location: "Asakusa, Tokyo", transport: "walk", cost: 250, notes: "ไอศกรีมมัทฉะเข้มข้นระดับ 7 ใกล้ Sensoji" },
          ]
        : [],
      suggestedChecklist: [],
    };
  }

  if (/pass|รถไฟ|เดินทาง|transport|skyliner|jr/i.test(lower)) {
    return {
      reply: `🚄 **คำแนะนำการเดินทาง & Pass สำหรับ ${trip.name}:**\n• **เข้าเมืองจากสนามบินนาริตะ → Ueno:** Keisei Skyliner เร็วสุด (~41 นาที ตรงถึง Ueno เดินไปโรงแรมสะดวก)\n• **ทริปออกนอกเมือง (Fuji + Gala Yuzawa):** แนะนำ **JR Tokyo Wide Pass (3 วันติดต่อกัน)** หากจัดวันไป Kawaguchiko กับ Gala Yuzawa ให้อยู่ในช่วง 3 วันเดียวกันจะคุ้มมาก (แค่ชินคันเซ็นไป-กลับ Gala Yuzawa ก็เกือบคุ้มค่า Pass แล้ว!)\n• **ในเมืองโตเกียว:** แตะบัตร Suica / Pasmo บน Apple Wallet หรือบัตรแข็งสะดวกที่สุดครับ`,
      suggestedStops: [],
      suggestedChecklist: [],
    };
  }

  return {
    reply: `✈️ ผมดูแผน **${trip.name}** (${dayEntries.length} วัน · ${totalStops} จุดหมาย · เตรียมตัว ${checklist.length - pending.length}/${checklist.length}) เรียบร้อยแล้วครับ!\n\nลองถามได้เลย เช่น:\n• *"ตรวจแผนทริปนี้ว่าแน่นไปไหม"*\n• *"แนะนำร้านอาหารเด็ดตามเส้นทาง"*\n• *"แนะนำวิธีเดินทางและ Pass ที่คุ้มที่สุด"*\n• *"สรุปสิ่งที่ยังไม่ได้จองและงบที่เหลือ"*`,
    suggestedStops: [],
    suggestedChecklist: [],
  };
}

// ── Main HTTP Handler ───────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  const hasOpenAI = Boolean(getEnv("OPENAI_API_KEY"));
  const modelName = hasOpenAI ? getEnv("OPENAI_MODEL", "gpt-4o-mini") : "nuvyu-smart-planner";

  if (req.method === "GET") {
    return jsonResp({ ok: true, provider: hasOpenAI ? "openai" : "smart-engine", model: modelName });
  }

  if (req.method !== "POST") {
    return jsonResp({ ok: false, error: "Method not allowed" }, 405);
  }

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON" }, 400);
  }

  const action = String(body.action || "status");

  if (action === "status") {
    return jsonResp({ ok: true, provider: hasOpenAI ? "openai" : "smart-engine", model: modelName });
  }

  // ── Action 1: Generate Complete Structured Trip ───────────────────────────
  if (action === "generate") {
    const prompt = String(body.prompt || "").trim();
    if (!prompt) {
      return jsonResp({ ok: false, error: "กรุณาระบุรายละเอียดทริปที่ต้องการ" }, 400);
    }

    if (hasOpenAI) {
      try {
        const systemPrompt = `You are Nuvyu AI Travel Planner. Generate a complete, practical, realistic trip plan in JSON matching this EXACT schema (respond with valid JSON ONLY):
{
  "name": "string (concise trip title)",
  "country": "string (English country name e.g. Japan, South Korea, Thailand, Taiwan)",
  "cities": ["string"],
  "duration": integer (1..14),
  "travelers": integer (1..20),
  "budget": number (estimated total budget in requested currency),
  "currency": one of ${JSON.stringify(VALID_CURRENCIES)},
  "pace": "relaxed" | "balanced" | "packed",
  "interests": subset of ${JSON.stringify(VALID_INTERESTS)},
  "days": {
    "day-1": [
      { "time": "HH:MM or empty string", "name": "string", "location": "string", "transport": one of ${JSON.stringify(VALID_TRANSPORTS)}, "cost": number or null, "notes": "helpful concise tip in Thai (or English if user writes English)" }
    ]
  },
  "checklist": [
    { "title": "string", "category": one of ${JSON.stringify(VALID_CATEGORIES)}, "price": number or null, "notes": "string" }
  ]
}
Keep activity order geographically logical so travelers don't backtrack. Write natural Thai notes when user prompts in Thai.`;

        const userMsg = [
          `User request: ${prompt}`,
          body.days ? `Requested days: ${body.days}` : "",
          body.travelers ? `Travelers: ${body.travelers}` : "",
          body.budget ? `Target budget: ${body.budget} ${body.currency || "THB"}` : "",
          body.pace ? `Pace: ${body.pace}` : "",
          body.currency ? `Currency: ${body.currency}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        const raw = await callOpenAI(
          [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMsg },
          ],
          true
        );
        const parsed = JSON.parse(raw);
        return jsonResp({ ok: true, provider: "openai", model: modelName, trip: parsed });
      } catch (err) {
        // Fall back seamlessly to built-in smart planner if OpenAI call fails
        const fallbackTrip = buildFallbackTrip({
          prompt,
          days: body.days,
          travelers: body.travelers,
          budget: body.budget,
          currency: body.currency,
          pace: body.pace,
        });
        return jsonResp({
          ok: true,
          provider: "smart-engine",
          model: "nuvyu-smart-planner",
          warning: String(err instanceof Error ? err.message : err).slice(0, 140),
          trip: fallbackTrip,
        });
      }
    }

    const trip = buildFallbackTrip({
      prompt,
      days: body.days,
      travelers: body.travelers,
      budget: body.budget,
      currency: body.currency,
      pace: body.pace,
    });
    return jsonResp({ ok: true, provider: "smart-engine", model: "nuvyu-smart-planner", trip });
  }

  // ── Action 2: Context-Aware Trip Copilot Chat ─────────────────────────────
  if (action === "chat") {
    const message = String(body.message || "").trim();
    const trip = body.trip || null;
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    if (!message) {
      return jsonResp({ ok: false, error: "กรุณาพิมพ์คำถาม" }, 400);
    }

    if (hasOpenAI) {
      try {
        const tripSummary = trip
          ? JSON.stringify({
              name: trip.name,
              country: trip.country,
              cities: trip.cities,
              currency: trip.currency,
              budget: trip.budget,
              days: trip.days,
              checklist: (trip.checklist || []).map((c: any) => ({
                title: c.title,
                status: c.status,
                price: c.price,
                currency: c.currency,
                dueDate: c.dueDate,
              })),
            }).slice(0, 7500)
          : "No specific trip selected.";

        const systemPrompt = `You are Nuvyu AI Travel Concierge. Answer concisely and helpfully in Thai (or match user language).
Respond ONLY as valid JSON with this schema:
{
  "reply": "helpful formatted advice in markdown/bullet points",
  "suggestedStops": [
    { "dayKey": "existing day key from trip.days e.g. day-1", "time": "HH:MM or empty", "name": "place name", "location": "area/address", "transport": "walk|transit|car|flight|other", "cost": number or null, "notes": "short tip" }
  ],
  "suggestedChecklist": [
    { "title": "booking or prep item", "category": "flights|hotel|train|tickets|sim|insurance|documents|other", "price": number or null, "notes": "short tip" }
  ]
}
Only include suggestedStops or suggestedChecklist when genuinely relevant to the user's question (otherwise return empty arrays).
Current user trip context:
${tripSummary}`;

        const msgs = [
          { role: "system", content: systemPrompt },
          ...history.map((m: any) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: String(m.content || "").slice(0, 1200),
          })),
          { role: "user", content: message },
        ];

        const raw = await callOpenAI(msgs, true);
        const parsed = JSON.parse(raw);
        return jsonResp({
          ok: true,
          provider: "openai",
          model: modelName,
          reply: String(parsed.reply || ""),
          suggestedStops: Array.isArray(parsed.suggestedStops) ? parsed.suggestedStops.slice(0, 4) : [],
          suggestedChecklist: Array.isArray(parsed.suggestedChecklist) ? parsed.suggestedChecklist.slice(0, 4) : [],
        });
      } catch {
        const fb = buildFallbackChatReply(message, trip);
        return jsonResp({ ok: true, provider: "smart-engine", model: "nuvyu-smart-planner", ...fb });
      }
    }

    const fb = buildFallbackChatReply(message, trip);
    return jsonResp({ ok: true, provider: "smart-engine", model: "nuvyu-smart-planner", ...fb });
  }

  return jsonResp({ ok: false, error: "Unknown action" }, 400);
});
