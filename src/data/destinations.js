// Curated popular destinations for Nuvyu.
// Every `image` is an Unsplash photo ID that was downloaded and visually checked
// to show the named city / landmark (see commit notes). Keep it that way when adding more.

export const DESTINATIONS = [
  // ── Japan ──
  { id: "tokyo", name: "Tokyo", th: "โตเกียว", country: "JP", category: "city", image: "photo-1540959733332-eab4deabeeaf", aliases: ["shinjuku", "shibuya", "akihabara", "โตเกียว"] },
  { id: "kyoto", name: "Kyoto", th: "เกียวโต", country: "JP", category: "culture", image: "photo-1493976040374-85c8e12f0c0e", aliases: ["เกียวโต"] },
  { id: "osaka", name: "Osaka", th: "โอซาก้า", country: "JP", category: "city", image: "photo-1590559899731-a382839e5549", aliases: ["โอซาก้า", "โอซากะ"] },
  { id: "fuji", name: "Mt. Fuji", th: "ภูเขาไฟฟูจิ", country: "JP", category: "nature", image: "photo-1578271887552-5ac3a72752bc", aliases: ["fuji", "kawaguchiko", "fujiyoshida", "ฟูจิ", "คาวากุจิโกะ"] },
  // ── East Asia ──
  { id: "seoul", name: "Seoul", th: "โซล", country: "KR", category: "city", image: "photo-1546874177-9e664107314e", aliases: ["โซล"] },
  { id: "taipei", name: "Taipei", th: "ไทเป", country: "TW", category: "city", image: "photo-1470004914212-05527e49370b", aliases: ["ไทเป"] },
  { id: "hongkong", name: "Hong Kong", th: "ฮ่องกง", country: "HK", category: "city", image: "photo-1536599018102-9f803c140fc1", aliases: ["ฮ่องกง"] },
  { id: "greatwall", name: "Great Wall · Beijing", th: "กำแพงเมืองจีน · ปักกิ่ง", country: "CN", category: "culture", image: "photo-1508804185872-d7badad00f7d", aliases: ["beijing", "great wall", "ปักกิ่ง", "กำแพงเมืองจีน"] },
  // ── Thailand ──
  { id: "bangkok", name: "Bangkok", th: "กรุงเทพฯ", country: "TH", category: "culture", image: "photo-1598970605070-a38a6ccd3a2d", aliases: ["กรุงเทพ", "กรุงเทพฯ", "กรุงเทพมหานคร"] },
  { id: "chiangmai", name: "Chiang Mai", th: "เชียงใหม่", country: "TH", category: "culture", image: "photo-1528181304800-259b08848526", aliases: ["เชียงใหม่"] },
  { id: "krabi", name: "Krabi", th: "กระบี่", country: "TH", category: "beach", image: "photo-1552465011-b4e21bf6e79a", aliases: ["railay", "ao nang", "กระบี่", "ไร่เลย์", "อ่าวนาง"] },
  { id: "phiphi", name: "Phi Phi Islands", th: "หมู่เกาะพีพี", country: "TH", category: "beach", image: "photo-1589394815804-964ed0be2eb5", aliases: ["phi phi", "koh phi phi", "เกาะพีพี", "พีพี"] },
  // ── Southeast & South Asia ──
  { id: "singapore", name: "Singapore", th: "สิงคโปร์", country: "SG", category: "city", image: "photo-1525625293386-3f8f99389edd", aliases: ["สิงคโปร์"] },
  { id: "bali", name: "Bali", th: "บาหลี", country: "ID", category: "beach", image: "photo-1537996194471-e657df975ab4", aliases: ["ubud", "denpasar", "บาหลี"] },
  { id: "danang", name: "Da Nang", th: "ดานัง", country: "VN", category: "nature", image: "photo-1559592413-7cec4d0cae2b", aliases: ["ba na hills", "ดานัง"] },
  { id: "halong", name: "Ha Long Bay", th: "อ่าวฮาลอง", country: "VN", category: "nature", image: "photo-1528127269322-539801943592", aliases: ["ha long", "halong", "ฮาลอง"] },
  { id: "agra", name: "Taj Mahal · Agra", th: "ทัชมาฮาล · อัครา", country: "IN", category: "culture", image: "photo-1564507592333-c60657eea523", aliases: ["agra", "taj mahal", "ทัชมาฮาล"] },
  { id: "maldives", name: "Maldives", th: "มัลดีฟส์", country: "MV", category: "beach", image: "photo-1514282401047-d79a71a590e8", aliases: ["male", "มัลดีฟส์"] },
  // ── Middle East & Africa ──
  { id: "dubai", name: "Dubai", th: "ดูไบ", country: "AE", category: "city", image: "photo-1512453979798-5ea266f8880c", aliases: ["ดูไบ"] },
  { id: "istanbul", name: "Istanbul", th: "อิสตันบูล", country: "TR", category: "culture", image: "photo-1527838832700-5059252407fa", aliases: ["อิสตันบูล"] },
  { id: "cappadocia", name: "Cappadocia", th: "คัปปาโดเกีย", country: "TR", category: "nature", image: "photo-1641128324972-af3212f0f6bd", aliases: ["goreme", "göreme", "คัปปาโดเกีย"] },
  { id: "petra", name: "Petra", th: "เพตรา", country: "JO", category: "culture", image: "photo-1579606032821-4e6161c81bd3", aliases: ["wadi musa", "เพตรา"] },
  { id: "giza", name: "Giza Pyramids · Cairo", th: "พีระมิดกีซา · ไคโร", country: "EG", category: "culture", image: "photo-1539650116574-8efeb43e2750", aliases: ["cairo", "giza", "ไคโร", "กีซา"] },
  { id: "marrakech", name: "Marrakech", th: "มาร์ราเกช", country: "MA", category: "culture", image: "photo-1597212618440-806262de4f6b", aliases: ["marrakesh", "มาร์ราเกช"] },
  // ── Europe ──
  { id: "paris", name: "Paris", th: "ปารีส", country: "FR", category: "city", image: "photo-1502602898657-3e91760cbb34", aliases: ["ปารีส"] },
  { id: "london", name: "London", th: "ลอนดอน", country: "GB", category: "city", image: "photo-1513635269975-59663e0ac1ad", aliases: ["ลอนดอน"] },
  { id: "rome", name: "Rome", th: "โรม", country: "IT", category: "culture", image: "photo-1552832230-c0197dd311b5", aliases: ["roma", "โรม"] },
  { id: "venice", name: "Venice", th: "เวนิส", country: "IT", category: "culture", image: "photo-1514890547357-a9ee288728e0", aliases: ["venezia", "เวนิส"] },
  { id: "cinqueterre", name: "Cinque Terre", th: "ชิงเควเทอร์เร", country: "IT", category: "beach", image: "photo-1516483638261-f4dbaf036963", aliases: ["manarola", "ชิงเควเทอร์เร"] },
  { id: "barcelona", name: "Barcelona", th: "บาร์เซโลนา", country: "ES", category: "city", image: "photo-1583422409516-2895a77efded", aliases: ["บาร์เซโลนา"] },
  { id: "santorini", name: "Santorini", th: "ซานโตรินี", country: "GR", category: "beach", image: "photo-1570077188670-e3a8d69ac5ff", aliases: ["oia", "fira", "ซานโตรินี"] },
  { id: "swiss", name: "Lauterbrunnen", th: "เลาเทอร์บรุนเนน", country: "CH", category: "nature", image: "photo-1530122037265-a5f1f91d3b99", aliases: ["wengen", "เลาเทอร์บรุนเนน"] },
  { id: "amsterdam", name: "Amsterdam", th: "อัมสเตอร์ดัม", country: "NL", category: "city", image: "photo-1534351590666-13e3e96b5017", aliases: ["อัมสเตอร์ดัม"] },
  { id: "prague", name: "Prague", th: "ปราก", country: "CZ", category: "culture", image: "photo-1519677100203-a0e668c92439", aliases: ["praha", "ปราก"] },
  { id: "lisbon", name: "Lisbon", th: "ลิสบอน", country: "PT", category: "city", image: "photo-1585208798174-6cedd86e019a", aliases: ["lisboa", "ลิสบอน"] },
  { id: "iceland", name: "South Iceland", th: "ไอซ์แลนด์ใต้", country: "IS", category: "nature", image: "photo-1476610182048-b716b8518aae", aliases: ["seljalandsfoss", "vik", "ไอซ์แลนด์"] },
  { id: "geiranger", name: "Geirangerfjord", th: "ฟยอร์ดไกรังเงร์", country: "NO", category: "nature", image: "photo-1601439678777-b2b3c56fa627", aliases: ["geiranger", "ไกรังเงร์"] },
  // ── Americas ──
  { id: "newyork", name: "New York", th: "นิวยอร์ก", country: "US", category: "city", image: "photo-1496442226666-8d4d0e62e6e9", aliases: ["new york city", "nyc", "manhattan", "นิวยอร์ก"] },
  { id: "sanfrancisco", name: "San Francisco", th: "ซานฟรานซิสโก", country: "US", category: "city", image: "photo-1501594907352-04cda38ebc29", aliases: ["ซานฟรานซิสโก"] },
  { id: "banff", name: "Banff", th: "แบนฟ์", country: "CA", category: "nature", image: "photo-1503614472-8c93d56e92ce", aliases: ["lake louise", "moraine lake", "แบนฟ์"] },
  { id: "machupicchu", name: "Machu Picchu", th: "มาชูปิกชู", country: "PE", category: "culture", image: "photo-1587595431973-160d0d94add1", aliases: ["cusco", "cuzco", "มาชูปิกชู"] },
  { id: "rio", name: "Rio de Janeiro", th: "ริโอเดจาเนโร", country: "BR", category: "beach", image: "photo-1483729558449-99ef09a8c325", aliases: ["rio", "ริโอ"] },
  // ── Oceania ──
  { id: "sydney", name: "Sydney", th: "ซิดนีย์", country: "AU", category: "city", image: "photo-1506973035872-a4ec16b8e8d9", aliases: ["ซิดนีย์"] },
  { id: "auckland", name: "Auckland", th: "โอ๊คแลนด์", country: "NZ", category: "city", image: "photo-1507699622108-4be3abd695ad", aliases: ["โอ๊คแลนด์"] },
];

// Names for the original four destinations in other UI languages (kept from v1).
const LOCALIZED = {
  ja: { kyoto: "京都", bali: "バリ島", paris: "パリ", swiss: "ラウターブルンネン", tokyo: "東京", osaka: "大阪", fuji: "富士山", seoul: "ソウル" },
  "zh-CN": { kyoto: "京都", bali: "巴厘岛", paris: "巴黎", swiss: "劳特布伦嫩", tokyo: "东京", osaka: "大阪", seoul: "首尔" },
  "zh-TW": { kyoto: "京都", bali: "峇里島", paris: "巴黎", swiss: "勞特布倫嫩", tokyo: "東京", osaka: "大阪", seoul: "首爾" },
  ko: { kyoto: "교토", bali: "발리", paris: "파리", swiss: "라우터브루넨", tokyo: "도쿄", osaka: "오사카", seoul: "서울" },
};

export const unsplashUrl = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;

export function destinationName(id, locale) {
  const d = DESTINATIONS.find((x) => x.id === id);
  if (!d) return id;
  if (locale === "th") return d.th || d.name;
  return LOCALIZED[locale]?.[id] || d.name;
}

const norm = (v) => String(v || "").trim().toLowerCase();

/** Find a destination whose name / Thai name / alias equals (or starts) the given place text. */
export function findDestinationByPlace(place) {
  const p = norm(place);
  if (!p) return undefined;
  const keys = (d) => [d.name, d.th, d.id, ...(d.aliases || [])].map(norm);
  return (
    DESTINATIONS.find((d) => keys(d).includes(p)) ||
    DESTINATIONS.find((d) => keys(d).some((k) => k.length > 3 && (p.startsWith(k + " ") || p.startsWith(k + ",") || p.startsWith(k + " ·"))))
  );
}

/** First (signature) destination photo for a country code. */
export function countryCoverUrl(code, w = 1200) {
  const d = code && DESTINATIONS.find((x) => x.country === code);
  return d ? unsplashUrl(d.image, w) : undefined;
}

/** Trip cover: match the trip's cities first, then the trip name, then the country. */
export function tripCoverUrl({ cities = [], name = "" } = {}, w = 1200) {
  for (const city of cities || []) {
    const d = findDestinationByPlace(city);
    if (d) return unsplashUrl(d.image, w);
  }
  const n = norm(name);
  if (n) {
    const d = DESTINATIONS.find((x) => [x.name, x.th, ...(x.aliases || [])].map(norm).some((k) => k.length > 3 && new RegExp("(^|[\\s·,/(—-])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[\\s·,/)—-])").test(n)));
    if (d) return unsplashUrl(d.image, w);
  }
  return undefined;
}

// Landmark keywords → verified photo, used for itinerary stop / day thumbnails.
// Only explicit landmark names are matched (never bare city names), so "Flight to Tokyo" stays photo-less.
const LANDMARKS = [
  [/eiffel|หอไอเฟล/, "photo-1502602898657-3e91760cbb34", "Eiffel Tower · Paris"],
  [/tower bridge|big ben|ทาวเวอร์บริดจ์|บิ๊กเบน/, "photo-1513635269975-59663e0ac1ad", "Tower Bridge · London"],
  [/colosseum|colosseo|โคลอสเซียม/, "photo-1552832230-c0197dd311b5", "Colosseum · Rome"],
  [/grand canal|rialto|san marco|แกรนด์คาแนล/, "photo-1514890547357-a9ee288728e0", "Grand Canal · Venice"],
  [/manarola|cinque terre/, "photo-1516483638261-f4dbaf036963", "Manarola · Cinque Terre"],
  [/eixample|sagrada/, "photo-1583422409516-2895a77efded", "Barcelona"],
  [/\boia\b|santorini|ซานโตรินี/, "photo-1570077188670-e3a8d69ac5ff", "Oia · Santorini"],
  [/staubbach|lauterbrunnen|เลาเทอร์บรุนเนน/, "photo-1530122037265-a5f1f91d3b99", "Lauterbrunnen Valley"],
  [/charles bridge|สะพานชาร์ลส์/, "photo-1519677100203-a0e668c92439", "Charles Bridge · Prague"],
  [/tram 28|alfama/, "photo-1585208798174-6cedd86e019a", "Tram 28 · Lisbon"],
  [/amsterdam canal|jordaan/, "photo-1534351590666-13e3e96b5017", "Canals · Amsterdam"],
  [/seljalandsfoss/, "photo-1476610182048-b716b8518aae", "Seljalandsfoss · Iceland"],
  [/geiranger/, "photo-1601439678777-b2b3c56fa627", "Geirangerfjord"],
  [/blue mosque|sultanahmet|สุเหร่าสีน้ำเงิน/, "photo-1527838832700-5059252407fa", "Blue Mosque · Istanbul"],
  [/galata/, "photo-1524231757912-21f4fe3a7200", "Galata Tower · Istanbul"],
  [/cappadocia|goreme|göreme|คัปปาโดเกีย/, "photo-1641128324972-af3212f0f6bd", "Balloons · Cappadocia"],
  [/pyramids? of giza|giza|พีระมิดกีซา/, "photo-1539650116574-8efeb43e2750", "Pyramids of Giza"],
  [/petra|เพตรา/, "photo-1579606032821-4e6161c81bd3", "Treasury · Petra"],
  [/koutoubia|jemaa/, "photo-1597212618440-806262de4f6b", "Koutoubia · Marrakech"],
  [/burj khalifa|เบิร์จคาลิฟา/, "photo-1512453979798-5ea266f8880c", "Downtown Dubai"],
  [/taj mahal|ทัชมาฮาล/, "photo-1564507592333-c60657eea523", "Taj Mahal · Agra"],
  [/great wall|mutianyu|badaling|กำแพงเมืองจีน/, "photo-1508804185872-d7badad00f7d", "Great Wall of China"],
  [/marina bay|gardens by the bay|มารีน่าเบย์/, "photo-1525625293386-3f8f99389edd", "Marina Bay Sands · Singapore"],
  [/ulun danu|อูลุนดานู/, "photo-1537996194471-e657df975ab4", "Ulun Danu Bratan · Bali"],
  [/golden bridge|\bba na\b|บานาฮิลล์|สะพานมือ/, "photo-1559592413-7cec4d0cae2b", "Golden Bridge · Da Nang"],
  [/ha ?long|ฮาลอง/, "photo-1528127269322-539801943592", "Ha Long Bay"],
  [/phi ?phi|maya bay|พีพี|อ่าวมาหยา/, "photo-1589394815804-964ed0be2eb5", "Phi Phi Islands"],
  [/railay|ao nang|ไร่เลย์|อ่าวนาง/, "photo-1552465011-b4e21bf6e79a", "Railay · Krabi"],
  [/grand palace|wat phra kaew|wat arun|พระบรมมหาราชวัง|วัดพระแก้ว|วัดอรุณ/, "photo-1598970605070-a38a6ccd3a2d", "Grand Palace · Bangkok"],
  [/yaowarat|chinatown bangkok|เยาวราช/, "photo-1508009603885-50cf7c579365", "Yaowarat · Bangkok"],
  [/golden mount|wat saket|ภูเขาทอง|วัดสระเกศ/, "photo-1563492065599-3520f775eeed", "Golden Mount · Bangkok"],
  [/old city chiang mai|wat chedi|วัดเจดีย์|วัดเชียงมั่น|doi suthep|ดอยสุเทพ/, "photo-1528181304800-259b08848526", "Lanna temple · Chiang Mai"],
  [/taipei 101|ไทเป 101/, "photo-1470004914212-05527e49370b", "Taipei 101"],
  [/victoria peak|วิคตอเรียพีค/, "photo-1536599018102-9f803c140fc1", "Victoria Harbour · Hong Kong"],
  [/n seoul tower|namsan|นัมซาน/, "photo-1546874177-9e664107314e", "N Seoul Tower"],
  [/myeongdong|hongdae|เมียงดง|ฮงแด/, "photo-1517154421773-0529f29ea451", "Seoul street"],
  [/fushimi|inari|ฟูชิมิ/, "photo-1478436127897-769e1b3f0f36", "Fushimi Inari · Kyoto"],
  [/kiyomizu|คิโยมิสึ/, "photo-1545569341-9eb8b30979d9", "Kiyomizu-dera · Kyoto"],
  [/\bgion\b|yasaka|hokanji|กิออน|ยาซากะ/, "photo-1493976040374-85c8e12f0c0e", "Yasaka Pagoda · Kyoto"],
  [/dotonbori|โดทงโบริ|โดตงโบริ/, "photo-1590559899731-a382839e5549", "Dotonbori · Osaka"],
  [/shinsekai|tsutenkaku|ชินเซไก/, "photo-1589452271712-64b8a66c7b71", "Shinsekai · Osaka"],
  [/chureito|arakurayama|ชูเรโตะ/, "photo-1578271887552-5ac3a72752bc", "Chureito Pagoda · Fuji"],
  [/akihabara|อากิฮาบาระ/, "photo-1551641506-ee5bf4cb45f1", "Akihabara · Tokyo"],
  [/times square|ไทม์สแควร์/, "photo-1496442226666-8d4d0e62e6e9", "Times Square · New York"],
  [/golden gate|โกลเดนเกต/, "photo-1501594907352-04cda38ebc29", "Golden Gate Bridge"],
  [/moraine lake|lake louise/, "photo-1503614472-8c93d56e92ce", "Moraine Lake · Banff"],
  [/machu picchu|มาชูปิกชู/, "photo-1587595431973-160d0d94add1", "Machu Picchu"],
  [/sugarloaf|copacabana/, "photo-1483729558449-99ef09a8c325", "Sugarloaf · Rio"],
  [/sydney opera|โอเปร่าเฮาส์ซิดนีย์|ซิดนีย์โอเปร่า/, "photo-1506973035872-a4ec16b8e8d9", "Sydney Opera House"],
];

export function landmarkPhoto(activityName) {
  const t = norm(activityName);
  if (!t) return undefined;
  const hit = LANDMARKS.find(([re]) => re.test(t));
  return hit ? { src: unsplashUrl(hit[1], 700), name: hit[2], source: "" } : undefined;
}

export const ALL_PHOTO_IDS = [...new Set([...DESTINATIONS.map((d) => d.image), ...LANDMARKS.map((l) => l[1])])];

// Mixed-region picks for the home page "Popular" strip.
export const HOME_PICKS = ["tokyo", "paris", "bali", "santorini", "seoul", "swiss", "chiangmai", "newyork"];
