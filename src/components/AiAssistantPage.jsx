import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Check,
  CheckSquare,
  Compass,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Users,
  Wallet,
  Wand2,
} from "lucide-react";
import {
  chatWithAi,
  createSanitizedActivity,
  createSanitizedChecklistItem,
  generateTripWithAi,
  getAiStatus,
  refineTripWithAi,
} from "../data/aiPlanner.js";
import { getAppStorage } from "../data/safeStorage.js";
import {
  computeTravelerProgress,
  loadRpgState,
  subscribeRpgState,
} from "../data/travelerRpg.js";
import { renderFormattedChatText } from "./AiFloatingWidget.jsx";

const INSPIRATION_PROMPTS = [
  {
    label: "โอซาก้า–เกียวโต 5 วัน 🍜",
    prompt: "จัดทริปโอซาก้า เกียวโต นารา 5 วัน 2 คน เน้นของกินอร่อย คาเฟ่ และ USJ",
    days: 5,
    budget: "",
  },
  {
    label: "โซล 4 วัน คาเฟ่+ช้อปปิ้ง ☕",
    prompt: "จัดทริปโซล เกาหลีใต้ 4 วัน 2 คน เน้นคาเฟ่ย่านซองซู ฮงแด และช้อปปิ้งเมียงดง",
    days: 4,
    budget: "",
  },
  {
    label: "สวิตเซอร์แลนด์ 6 วัน ภูเขา+รถไฟ 🏔️",
    prompt: "จัดทริปสวิตเซอร์แลนด์ ซูริก ลูเซิร์น เลาเทอร์บรุนเนน เซอร์แมท 6 วัน เดินทางด้วยรถไฟ Swiss Travel Pass",
    days: 6,
    budget: "",
  },
  {
    label: "เชียงใหม่ 3 วัน สโลว์ไลฟ์ 🌿",
    prompt: "จัดทริปเชียงใหม่ 3 วัน 2 คน แบบชิลล์ๆ เน้นคาเฟ่ นิมมาน บ้านข้างวัด และแม่กำปอง",
    days: 3,
    budget: "",
  },
];

const REFINE_QUICK_PROMPTS = [
  "ลดความแน่นลง ให้มีเวลาพักคาเฟ่มากขึ้น",
  "เพิ่มร้านอาหารท้องถิ่นชื่อดังพร้อมเมนูเด็ดในแต่ละวัน",
  "จัดเรียงสถานที่ใหม่ให้ใกล้กัน ไม่ย้อนไปมา",
  "ปรับให้ประหยัดงบขึ้น เน้นที่เที่ยวฟรีและสตรีทฟู้ด",
];

const CHAT_QUICK_PROMPTS = [
  "ตรวจแผนทริปนี้ว่าแน่นไปไหม",
  "แนะนำร้านอาหารเด็ดตามเส้นทาง",
  "แนะนำวิธีเดินทาง & Pass ที่คุ้มที่สุด",
  "สรุปสิ่งที่ยังไม่ได้จองและงบที่เหลือ",
];

function formatMoney(amount, currency = "THB") {
  try {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${Number(amount || 0).toLocaleString()} ${currency}`;
  }
}

function renderBoldText(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export default function AiAssistantPage({
  trips = [],
  saveTrip,
  locale = "th",
  user = null,
  look = null,
  nickname = "",
  TravelerArt = null,
  savedKey = "",
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialPreset = searchParams.get("preset") || "";
  const rawPace = searchParams.get("pace") || "";
  const initialPace = ["relaxed", "balanced", "packed"].includes(rawPace) ? rawPace : "balanced";
  const initialTab = searchParams.get("tab") === "chat" ? "chat" : "generate";
  const initialTripParam = searchParams.get("trip") || "";

  const [mode, setMode] = useState(initialTab); // 'generate' | 'chat'
  const [aiStatus, setAiStatus] = useState({ provider: "smart-engine", model: "nuvyu-smart-planner" });
  const [rpgState, setRpgState] = useState(() => loadRpgState(user));

  // Generator state
  const [prompt, setPrompt] = useState(initialPreset);
  const [days, setDays] = useState("5");
  const [travelers, setTravelers] = useState("2");
  const [groupType, setGroupType] = useState("couple");
  const [season, setSeason] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("THB");
  const [pace, setPace] = useState(initialPace);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [generatedResult, setGeneratedResult] = useState(null);
  const [refineInput, setRefineInput] = useState("");
  const [refining, setRefining] = useState(false);
  const [refineSummary, setRefineSummary] = useState("");
  const [savingTrip, setSavingTrip] = useState(false);

  // Chat Copilot state
  const [selectedTripId, setSelectedTripId] = useState(
    () => (initialTripParam && trips.some((t) => t.id === initialTripParam) ? initialTripParam : trips[0]?.id || "")
  );
  const [messages, setMessages] = useState(() => [
    {
      id: "welcome",
      role: "assistant",
      content: isThai
        ? "สวัสดีครับ! ผมคือผู้ช่วย AI ของ Nuvyu ✨ เลือกทริปของคุณด้านบน แล้วถามให้ช่วยตรวจแผน แนะนำร้านอาหาร วิธีเดินทาง หรือเช็กรายการที่ยังไม่ได้จองได้เลยครับ"
        : "Hi! I'm Nuvyu AI Travel Concierge ✨ Pick one of your trips above and ask me to review your itinerary, suggest restaurants, transit passes, or missing bookings.",
      suggestedStops: [],
      suggestedChecklist: [],
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [addedKeys, setAddedKeys] = useState({});
  const chatEndRef = useRef(null);

  useEffect(() => {
    getAiStatus().then(setAiStatus).catch(() => {});
  }, []);

  useEffect(() => {
    setRpgState(loadRpgState(user));
    return subscribeRpgState(() => {
      setRpgState(loadRpgState(user));
    });
  }, [user?.id, user?.user_metadata?.nuvyu_rpg]);

  useEffect(() => {
    const p = searchParams.get("preset");
    const spPace = searchParams.get("pace");
    const spTab = searchParams.get("tab");
    const spTrip = searchParams.get("trip");
    if (p) {
      setPrompt(p);
      setMode("generate");
    } else if (spTab === "chat" || spTrip) {
      setMode("chat");
    }
    if (spTrip && trips.some((t) => t.id === spTrip)) {
      setSelectedTripId(spTrip);
    }
    if (spPace && ["relaxed", "balanced", "packed"].includes(spPace)) {
      setPace(spPace);
    }
  }, [searchParams, trips]);

  useEffect(() => {
    if (!selectedTripId && trips.length > 0) {
      setSelectedTripId(trips[0].id);
    }
  }, [trips, selectedTripId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  const savedCount = useMemo(() => {
    if (!savedKey) return 0;
    try {
      const parsed = JSON.parse(getAppStorage().getItem(savedKey) || "[]");
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  }, [savedKey]);

  const rpg = useMemo(
    () =>
      computeTravelerProgress({
        trips,
        savedCount,
        nickname,
        rpgState,
      }),
    [trips, savedCount, nickname, rpgState]
  );

  const activeTrip = trips.find((t) => t.id === selectedTripId) || null;

  async function handleGenerate(e) {
    e.preventDefault();
    const clean = prompt.trim();
    if (!clean || generating) return;
    setGenerating(true);
    setGenError("");
    setRefineSummary("");
    try {
      const res = await generateTripWithAi({
        prompt: clean,
        days: Number(days) || 4,
        travelers: Number(travelers) || 2,
        groupType,
        season: season.trim(),
        budget: budget ? Number(budget) : null,
        currency,
        pace,
      });
      setGeneratedResult(res);
      setAiStatus({ provider: res.provider, model: res.model });
    } catch (err) {
      setGenError(
        err?.message ||
          (isThai
            ? "สร้างแผนทริปไม่สำเร็จ กรุณาลองอีกครั้ง"
            : "Could not generate trip. Please try again.")
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleRefine(customInstruction) {
    const instruction = String(customInstruction ?? refineInput).trim();
    if (!instruction || !generatedResult?.trip || refining) return;
    setRefining(true);
    setGenError("");
    try {
      const res = await refineTripWithAi({
        trip: {
          ...generatedResult.trip,
          strategy: generatedResult.strategy || undefined,
        },
        instruction,
        currency,
      });
      setGeneratedResult(res);
      setRefineSummary(res.changeSummary || (isThai ? "ปรับแผนให้เรียบร้อยแล้วครับ" : "Trip plan updated."));
      setRefineInput("");
      setAiStatus({ provider: res.provider, model: res.model });
    } catch (err) {
      setGenError(
        err?.message ||
          (isThai ? "ปรับแผนไม่สำเร็จ กรุณาลองอีกครั้ง" : "Could not refine plan.")
      );
    } finally {
      setRefining(false);
    }
  }

  async function handleSaveGeneratedTrip() {
    if (!generatedResult?.trip || savingTrip) return;
    setSavingTrip(true);
    setGenError("");
    try {
      const ok = await saveTrip(generatedResult.trip);
      if (!ok) throw new Error("Save failed");
      navigate(`/trips/${encodeURIComponent(generatedResult.trip.id)}`);
    } catch {
      setGenError(
        isThai
          ? "บันทึกทริปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
          : "Could not save this trip. Please try again."
      );
    } finally {
      setSavingTrip(false);
    }
  }

  async function sendChatMessage(textToSend) {
    const text = String(textToSend ?? chatInput).trim();
    if (!text || chatLoading) return;
    const userMsg = { id: `u-${Date.now()}`, role: "user", content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await chatWithAi({
        message: text,
        trip: activeTrip,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      });
      setAiStatus({ provider: res.provider, model: res.model });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          suggestedStops: res.suggestedStops || [],
          suggestedChecklist: res.suggestedChecklist || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: isThai
            ? "ขออภัยครับ เชื่อมต่อผู้ช่วย AI ไม่สำเร็จชั่วคราว กรุณาลองส่งคำถามใหม่อีกครั้ง"
            : "Sorry, could not reach Nuvyu AI right now. Please try again.",
          suggestedStops: [],
          suggestedChecklist: [],
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function handleAddSuggestedStop(key, stop) {
    if (!activeTrip || addedKeys[key]) return;
    const dayKeys = Object.keys(activeTrip.days || {});
    const targetDay = dayKeys.includes(stop.dayKey) ? stop.dayKey : dayKeys[0];
    if (!targetDay) return;
    const newAct = createSanitizedActivity(stop);
    const updatedTrip = {
      ...activeTrip,
      days: {
        ...activeTrip.days,
        [targetDay]: [...(activeTrip.days[targetDay] || []), newAct],
      },
    };
    const ok = await saveTrip(updatedTrip);
    if (ok) {
      setAddedKeys((prev) => ({ ...prev, [key]: true }));
    }
  }

  async function handleAddSuggestedChecklist(key, item) {
    if (!activeTrip || addedKeys[key]) return;
    const newItem = createSanitizedChecklistItem(item, activeTrip.currency || "THB");
    const updatedTrip = {
      ...activeTrip,
      checklist: [...(activeTrip.checklist || []), newItem],
    };
    const ok = await saveTrip(updatedTrip);
    if (ok) {
      setAddedKeys((prev) => ({ ...prev, [key]: true }));
    }
  }

  const genTrip = generatedResult?.trip || null;
  const genDayKeys = genTrip ? Object.keys(genTrip.days || {}) : [];
  const genTotalStops = genDayKeys.reduce((sum, k) => sum + (genTrip.days[k]?.length || 0), 0);

  return (
    <main className="nvai-page" id="ai-assistant-page">
      {/* Compact Dark-Teal Concierge Hero + Inline Companion */}
      <section className="nvai-hero">
        <div className="nvai-hero-top">
          <span className="nvai-kicker">
            <i className="nvai-kicker-dot" aria-hidden="true" />
            <span>NUVYU AI · CONCIERGE</span>
          </span>
          <span className="nvai-status-pill is-gpt">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              {isThai ? "พร้อมช่วยจัดทริป" : "Concierge Ready"}
            </span>
          </span>
        </div>

        <div className="nvai-hero-grid">
          <div className="nvai-hero-copy">
            <h1>
              {isThai ? "ผู้ช่วยจัดทริป Nuvyu" : "Nuvyu Trip Concierge"}
              <span className="nv-coral-dot">.</span>
            </h1>
            <p>
              {isThai
                ? "บอกจุดหมาย จำนวนวัน และสไตล์ที่ชอบ ให้ Nuvyu จัดตารางเที่ยวรายวัน + รายการเตรียมตัว + งบประมาณครบในคลิกเดียว หรือแชทปรับทริปเดิม"
                : "Describe your destination, days, and style to craft a complete itinerary, checklist, and budget — or chat to tune existing trips."}
            </p>
          </div>

          {/* Minimal Editorial Traveler Pill */}
          <div className="nvai-buddy-pill" id="ai-traveler-companion">
            <div className="nvai-buddy-left">
              {TravelerArt && (
                <span className="nvai-buddy-avatar">
                  <TravelerArt
                    face
                    look={look || undefined}
                    name={nickname || user?.user_metadata?.full_name || user?.email || ""}
                    photoUrl={user?.user_metadata?.avatar_url || user?.user_metadata?.picture || ""}
                  />
                </span>
              )}
              <div className="nvai-buddy-meta">
                <div className="nvai-buddy-top">
                  <strong>{nickname || user?.user_metadata?.full_name || (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler")}</strong>
                  <span className="nvai-buddy-lv">
                    {isThai ? `${rpg.tripCount} ทริป` : `${rpg.tripCount} trips`}
                  </span>
                </div>
                <small>
                  {isThai
                    ? `${rpg.totalDays} วันเดินทาง · ${rpg.countryCount} ประเทศ`
                    : `${rpg.totalDays} travel days · ${rpg.countryCount} countries`}
                </small>
              </div>
            </div>

            <button
              type="button"
              id="ai-apply-class-preset-btn"
              className="nvai-buddy-btn"
              onClick={() => {
                setMode("generate");
                setPrompt(
                  isThai
                    ? "จัดทริปโตเกียว 5 วัน เน้นคาเฟ่บรรยากาศดี ย่านเดินชิล และจุดถ่ายรูปสวยๆ แบบไม่เร่งรีบ"
                    : "Plan a 5-day Tokyo trip with boutique cafes, slow neighborhood walks, and scenic photo spots"
                );
                setPace("relaxed");
              }}
            >
              <Wand2 size={14} aria-hidden="true" />
              <span>{isThai ? "ลองพรีเซ็ตทริปแนะนำ" : "Try curated prompt"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Coral-Underlined Tabs matching Trip Detail */}
      <div className="nvai-tabs" role="tablist">
        <button
          type="button"
          id="ai-tab-generate"
          role="tab"
          aria-selected={mode === "generate"}
          className={`nvai-tab ${mode === "generate" ? "is-active" : ""}`}
          onClick={() => setMode("generate")}
        >
          <Compass size={16} aria-hidden="true" />
          <span>{isThai ? "สร้างทริปอัตโนมัติ" : "Generate Trip"}</span>
        </button>
        <button
          type="button"
          id="ai-tab-chat"
          role="tab"
          aria-selected={mode === "chat"}
          className={`nvai-tab ${mode === "chat" ? "is-active" : ""}`}
          onClick={() => setMode("chat")}
        >
          <MessageSquare size={16} aria-hidden="true" />
          <span>{isThai ? "แชทปรับทริปเดิม" : "Trip Copilot Chat"}</span>
        </button>
      </div>

      {/* TAB 1: GENERATE COMPLETE TRIP */}
      {mode === "generate" && (
        <>
          <form className="nvai-card" onSubmit={handleGenerate}>
            <div>
              <strong style={{ fontSize: 14, color: "#142b35", display: "block", marginBottom: 8 }}>
                {isThai ? "ลองเลือกไอเดียยอดฮิต หรือพิมพ์โจทย์ของคุณเอง:" : "Pick a quick idea or write your own prompt:"}
              </strong>
              <div className="nvai-chips">
                {INSPIRATION_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="nvai-chip"
                    onClick={() => {
                      setPrompt(item.prompt);
                      setDays(String(item.days));
                      setBudget(item.budget);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="ai-prompt-input"
              className="nvai-textarea"
              placeholder={
                isThai
                  ? "เช่น อยากไปโตเกียว-คาวากุจิโกะ 5 วัน ช่วง พ.ย. ใบไม้เปลี่ยนสี ชอบร้านราเม็งโลคอล คาเฟ่สวย ๆ ไม่อยากเดินย้อนไปมา ไม่เข้าสวนสนุก..."
                  : "e.g., 5 days in Tokyo & Kawaguchiko in Nov for autumn leaves, love local ramen and quiet cafes, no theme parks..."
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />

            <div className="nvai-params-grid">
              <label className="nvai-field">
                <span>{isThai ? "จำนวนวัน" : "Days"}</span>
                <input
                  type="number"
                  min="1"
                  max="14"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </label>

              <label className="nvai-field">
                <span>{isThai ? "ผู้เดินทาง (คน)" : "Travelers"}</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                />
              </label>

              <label className="nvai-field">
                <span>{isThai ? "สไตล์กลุ่ม" : "Group"}</span>
                <select value={groupType} onChange={(e) => setGroupType(e.target.value)}>
                  <option value="solo">{isThai ? "🧳 ไปคนเดียว" : "Solo"}</option>
                  <option value="couple">{isThai ? "💑 คู่รัก" : "Couple"}</option>
                  <option value="friends">{isThai ? "🎉 แก๊งเพื่อน" : "Friends"}</option>
                  <option value="family">{isThai ? "👨‍👩‍👧 ครอบครัว" : "Family"}</option>
                </select>
              </label>

              <label className="nvai-field">
                <span>{isThai ? "ช่วงเดือน / ฤดู (ไม่บังคับ)" : "Month / Season"}</span>
                <input
                  type="text"
                  placeholder={isThai ? "เช่น เม.ย. ซากุระ / ธ.ค. หิมะ" : "e.g. Apr cherry blossom"}
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                />
              </label>

              <label className="nvai-field">
                <span>{isThai ? "งบประมาณ (ไม่บังคับ)" : "Budget (optional)"}</span>
                <input
                  type="number"
                  min="0"
                  placeholder={isThai ? "ว่างไว้ได้" : "Optional"}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
              </label>

              <label className="nvai-field">
                <span>{isThai ? "สกุลเงิน" : "Currency"}</span>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {["THB", "JPY", "USD", "KRW", "TWD", "SGD", "EUR", "GBP"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="nvai-field">
                <span>{isThai ? "ความแน่นของแผน" : "Pace"}</span>
                <select value={pace} onChange={(e) => setPace(e.target.value)}>
                  <option value="relaxed">{isThai ? "☕ ชิลล์ ๆ ไม่รีบ" : "Relaxed"}</option>
                  <option value="balanced">{isThai ? "☀️ สมดุลกำลังดี" : "Balanced"}</option>
                  <option value="packed">{isThai ? "⚡ เก็บครบทุกจุด" : "Packed"}</option>
                </select>
              </label>
            </div>

            {genError && (
              <div className="nvai-error" role="alert">
                {genError}
              </div>
            )}

            <div className="nvai-submit-row">
              <span style={{ fontSize: 12.5, color: "#5e7275" }}>
                {isThai
                  ? "จัดเส้นทางเรียงตามย่านไม่ย้อนไปมา พร้อมชื่อร้านจริง สายรถไฟ ทริกเลี่ยงคิว และสั่งปรับแก้ต่อได้ก่อนบันทึก"
                  : "Generates route-optimized daily stops with real venues, transit lines, local tips, and iterative refinement."}
              </span>
              <button
                type="submit"
                id="ai-generate-btn"
                className="nvai-btn-coral"
                disabled={generating || !prompt.trim()}
              >
                {generating ? (
                  <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={17} aria-hidden="true" />
                )}
                <span>
                  {generating
                    ? isThai
                      ? "กำลังจัดแผนทริปให้คุณ…"
                      : "Crafting your trip…"
                    : isThai
                      ? "สร้างแผนทริปด้วย AI"
                      : "Generate Trip Plan"}
                </span>
              </button>
            </div>
          </form>

          {/* Generated Trip Preview */}
          {genTrip && (
            <section className="nvai-card" id="ai-generated-preview">
              <div className="nvai-result-head">
                <div>
                  <h2>{genTrip.name}</h2>
                  <div className="nvai-result-meta">
                    <span className="nvai-meta-pill">
                      <MapPin size={13} aria-hidden="true" />
                      {genTrip.cities.join(" · ")} ({genTrip.country})
                    </span>
                    <span className="nvai-meta-pill">
                      <Calendar size={13} aria-hidden="true" />
                      {genDayKeys.length} {isThai ? "วัน" : "days"} · {genTotalStops} {isThai ? "จุดหมาย" : "stops"}
                    </span>
                    <span className="nvai-meta-pill">
                      <Users size={13} aria-hidden="true" />
                      {genTrip.travelers} {isThai ? "คน" : "travelers"}
                    </span>
                    <span className="nvai-meta-pill">
                      <Wallet size={13} aria-hidden="true" />
                      {genTrip.budget !== null
                        ? formatMoney(genTrip.budget, genTrip.currency)
                        : isThai
                          ? "ยังไม่กำหนดงบ"
                          : "Flexible budget"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  id="ai-save-trip-btn"
                  className="nvai-btn-ink"
                  disabled={savingTrip}
                  onClick={handleSaveGeneratedTrip}
                >
                  <Plus size={17} aria-hidden="true" />
                  <span>
                    {savingTrip
                      ? isThai
                        ? "กำลังบันทึก…"
                        : "Saving…"
                      : isThai
                        ? "บันทึกเข้าทริปของฉัน"
                        : "Save to My Trips"}
                  </span>
                </button>
              </div>

              {/* AI Route Strategy & Local Intel Strip */}
              {generatedResult?.strategy &&
                (generatedResult.strategy.overview ||
                  generatedResult.strategy.hotelArea ||
                  generatedResult.strategy.transitTip) && (
                  <div
                    style={{
                      background: "#fcf3df",
                      border: "1px solid #ede2c6",
                      borderRadius: 16,
                      padding: "14px 16px",
                      display: "grid",
                      gap: 8,
                      fontSize: 13,
                      color: "#142b35",
                    }}
                  >
                    {generatedResult.strategy.overview && (
                      <div>
                        <strong>{isThai ? "🗺️ แนวทางเส้นทาง:" : "🗺️ Route strategy:"}</strong>{" "}
                        {generatedResult.strategy.overview}
                      </div>
                    )}
                    {generatedResult.strategy.hotelArea && (
                      <div>
                        <strong>{isThai ? "🏨 ย่านที่พักแนะนำ:" : "🏨 Best area to stay:"}</strong>{" "}
                        {generatedResult.strategy.hotelArea}
                      </div>
                    )}
                    {generatedResult.strategy.transitTip && (
                      <div>
                        <strong>{isThai ? "🚆 การเดินทาง & Pass:" : "🚆 Transit & pass:"}</strong>{" "}
                        {generatedResult.strategy.transitTip}
                      </div>
                    )}
                  </div>
                )}

              {/* Inline Iterative Refine Bar */}
              <div
                style={{
                  background: "#f7f6f2",
                  border: "1px solid #e2e4db",
                  borderRadius: 16,
                  padding: "14px 16px",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 13.5, color: "#142b35" }}>
                    {isThai ? "✨ สั่ง AI ปรับแผนนี้ต่อก่อนบันทึก" : "✨ Refine this draft before saving"}
                  </strong>
                  {refineSummary && (
                    <span style={{ fontSize: 12, color: "#3e5b43", background: "#e7eee4", padding: "3px 10px", borderRadius: 999, fontWeight: 600 }}>
                      ✓ {refineSummary}
                    </span>
                  )}
                </div>
                <div className="nvai-chips">
                  {REFINE_QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="nvai-chip"
                      disabled={refining}
                      onClick={() => handleRefine(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    value={refineInput}
                    onChange={(e) => setRefineInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleRefine();
                      }
                    }}
                    placeholder={
                      isThai
                        ? "เช่น วันที่ 2 แน่นไปตัด 1 ที่ออก, เปลี่ยนมื้อเย็นวันแรกเป็นปิ้งย่าง, เพิ่มวันไปคามาคุระ..."
                        : "e.g. Make day 2 lighter, swap day 1 dinner for yakiniku..."
                    }
                    style={{
                      flex: 1,
                      minHeight: 40,
                      padding: "8px 12px",
                      borderRadius: 12,
                      border: "1px solid #d5d9ce",
                      background: "#fff",
                      fontSize: 13,
                    }}
                  />
                  <button
                    type="button"
                    className="nvai-btn-coral"
                    style={{ minHeight: 40, padding: "0 16px", fontSize: 13 }}
                    disabled={refining || !refineInput.trim()}
                    onClick={() => handleRefine()}
                  >
                    {refining ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Wand2 size={15} aria-hidden="true" />}
                    <span>{refining ? (isThai ? "กำลังปรับ…" : "Updating…") : isThai ? "ปรับแผน" : "Refine"}</span>
                  </button>
                </div>
              </div>

              <div className="nvai-days-grid">
                {genDayKeys.map((dk, idx) => (
                  <article key={dk} className="nvai-day-card">
                    <h3>
                      <span>
                        {isThai ? `วันที่ ${idx + 1}` : `Day ${idx + 1}`}
                      </span>
                      <span style={{ fontSize: 12, color: "#6a7c7e", fontWeight: 600 }}>
                        {(genTrip.days[dk] || []).length} {isThai ? "จุด" : "stops"}
                      </span>
                    </h3>
                    {(genTrip.days[dk] || []).map((st) => (
                      <div key={st.id} className="nvai-stop-item">
                        <span className="nvai-stop-time">{st.time || "•"}</span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                            <strong style={{ color: "#142b35" }}>{st.name}</strong>
                            {st.cost !== null && (
                              <span style={{ fontSize: 11.5, fontWeight: 700, color: "#142b35", background: "#fcf3df", padding: "1px 8px", borderRadius: 999, whiteSpace: "nowrap" }}>
                                {formatMoney(st.cost, genTrip.currency)}
                              </span>
                            )}
                          </div>
                          <span style={{ fontSize: 12, color: "#5e7275" }}>{st.location}</span>
                          {st.notes && (
                            <p style={{ margin: "3px 0 0", fontSize: 12, color: "#5e503f", lineHeight: 1.55 }}>
                              {st.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </article>
                ))}
              </div>

              {genTrip.checklist?.length > 0 && (
                <div className="nvai-checklist-strip">
                  <strong style={{ fontSize: 13.5, color: "#142b35", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <CheckSquare size={15} aria-hidden="true" />
                    {isThai
                      ? `รายการเตรียมเดินทางและประมาณการงบ (${genTrip.checklist.length} รายการ)`
                      : `Preparation Checklist (${genTrip.checklist.length} items)`}
                  </strong>
                  <div className="nvai-checklist-grid">
                    {genTrip.checklist.map((item) => (
                      <div key={item.id} className="nvai-chk-pill">
                        <span style={{ fontWeight: 650, color: "#142b35" }}>{item.title}</span>
                        {item.price !== null && (
                          <strong style={{ color: "#c84b20", whiteSpace: "nowrap" }}>
                            {formatMoney(item.price, item.currency)}
                          </strong>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* TAB 2: CONTEXT-AWARE TRIP COPILOT CHAT */}
      {mode === "chat" && (
        <section className="nvai-card">
          <div className="nvai-chat-toolbar">
            <label className="nvai-chat-trip-label">
              <span>{isThai ? "ทริปที่กำลังปรึกษา:" : "Selected trip:"}</span>
              <select
                id="ai-trip-select"
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
              >
                {trips.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name} ({Object.keys(tr.days || {}).length} {isThai ? "วัน" : "d"})
                  </option>
                ))}
                <option value="">{isThai ? "ถามทั่วไป (ไม่ระบุทริป)" : "General travel Q&A"}</option>
              </select>
            </label>

            <div className="nvai-chips">
              {CHAT_QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="nvai-chip"
                  disabled={chatLoading}
                  onClick={() => sendChatMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="nvai-chat-stream" id="ai-chat-stream">
            {messages.map((msg) => (
              <div key={msg.id} className={`nvai-msg ${msg.role === "user" ? "is-user" : "is-bot"}`}>
                {renderFormattedChatText(msg.content)}

                {/* One-click Add Suggested Stops directly into activeTrip */}
                {activeTrip && msg.suggestedStops?.length > 0 && (
                  <div className="nvai-suggestions">
                    <strong style={{ fontSize: 12, color: "#4b5e62" }}>
                      {isThai ? "จุดแวะที่ AI แนะนำ (กดเพิ่มเข้าทริปได้ทันที):" : "Suggested stops:"}
                    </strong>
                    {msg.suggestedStops.map((stop, idx) => {
                      const k = `${msg.id}-stop-${idx}`;
                      const isAdded = Boolean(addedKeys[k]);
                      return (
                        <div key={k} className="nvai-sugg-row">
                          <div>
                            <strong>{stop.name}</strong>
                            <div style={{ fontSize: 11.5, color: "#5e7275" }}>
                              {stop.location}
                              {stop.time ? ` · ${stop.time}` : ""}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="nvai-sugg-add"
                            disabled={isAdded}
                            onClick={() => handleAddSuggestedStop(k, stop)}
                          >
                            {isAdded ? (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                <Check size={13} /> เพิ่มแล้ว
                              </span>
                            ) : (
                              "+ เพิ่มเข้าทริป"
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* One-click Add Suggested Checklist Items */}
                {activeTrip && msg.suggestedChecklist?.length > 0 && (
                  <div className="nvai-suggestions">
                    <strong style={{ fontSize: 12, color: "#4b5e62" }}>
                      {isThai ? "รายการเตรียมตัวที่แนะนำ:" : "Suggested checklist items:"}
                    </strong>
                    {msg.suggestedChecklist.map((item, idx) => {
                      const k = `${msg.id}-chk-${idx}`;
                      const isAdded = Boolean(addedKeys[k]);
                      return (
                        <div key={k} className="nvai-sugg-row">
                          <div>
                            <strong>{item.title}</strong>
                            {item.price ? (
                              <span style={{ marginLeft: 6, color: "#c84b20", fontWeight: 700 }}>
                                {formatMoney(item.price, activeTrip.currency || "THB")}
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            className="nvai-sugg-add"
                            disabled={isAdded}
                            onClick={() => handleAddSuggestedChecklist(k, item)}
                          >
                            {isAdded ? "เพิ่มแล้ว ✓" : "+ เพิ่มเช็กลิสต์"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {chatLoading && (
              <div className="nvai-msg is-bot" role="status">
                {isThai ? "กำลังวิเคราะห์แผนทริปของคุณ…" : "Analyzing your trip…"}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            className="nvai-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendChatMessage();
            }}
          >
            <input
              id="ai-chat-input"
              type="text"
              placeholder={
                isThai
                  ? "ถามผู้ช่วย AI เช่น แนะนำร้านราเม็งใกล้โรงแรม Ueno หรือ ควรใช้ JR Pass แบบไหน..."
                  : "Ask Nuvyu AI anything about your trip..."
              }
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button
              type="submit"
              id="ai-chat-send-btn"
              className="nvai-btn-coral"
              style={{ minHeight: 44, padding: "0 18px" }}
              disabled={chatLoading || !chatInput.trim()}
            >
              <Send size={16} aria-hidden="true" />
              <span>{isThai ? "ส่ง" : "Send"}</span>
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
