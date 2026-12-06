import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Check,
  CheckSquare,
  Compass,
  Loader2,
  MapPin,
  MessageSquare,
  Plane,
  Plus,
  Send,
  Sparkles,
  Users,
  Wallet,
  Wand2,
} from "lucide-react";
import { TravelClubTopline } from "./TravelClubHero.jsx";
import {
  chatWithAi,
  createSanitizedActivity,
  createSanitizedChecklistItem,
  generateTripWithAi,
  getAiStatus,
} from "../data/aiPlanner.js";
import { getAppStorage } from "../data/safeStorage.js";
import {
  computeTravelerProgress,
  loadRpgState,
  subscribeRpgState,
} from "../data/travelerRpg.js";

const INSPIRATION_PROMPTS = [
  {
    label: "โอซาก้า–เกียวโต 5 วัน 🍜",
    prompt: "จัดทริปโอซาก้า เกียวโต นารา 5 วัน 2 คน งบ 35,000 บาท เน้นของกินอร่อย คาเฟ่ และ USJ",
    days: 5,
    budget: "35000",
  },
  {
    label: "โซล 4 วัน คาเฟ่+ช้อปปิ้ง ☕",
    prompt: "จัดทริปโซล เกาหลีใต้ 4 วัน 2 คน เน้นคาเฟ่ย่านซองซู ฮงแด และช้อปปิ้งเมียงดง",
    days: 4,
    budget: "28000",
  },
  {
    label: "ไทเป 4 วัน สายกิน 🧋",
    prompt: "จัดทริปไทเป จิ่วเฟิ่น ไต้หวัน 4 วัน เน้นตลาดกลางคืน อาหารอร่อย เดินทางด้วย MRT ง่ายๆ",
    days: 4,
    budget: "22000",
  },
  {
    label: "เชียงใหม่ 3 วัน สโลว์ไลฟ์ 🌿",
    prompt: "จัดทริปเชียงใหม่ 3 วัน 2 คน แบบชิลล์ๆ เน้นคาเฟ่ นิมมาน บ้านข้างวัด และแม่กำปอง",
    days: 3,
    budget: "12000",
  },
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

  const [mode, setMode] = useState("generate"); // 'generate' | 'chat'
  const [aiStatus, setAiStatus] = useState({ provider: "smart-engine", model: "nuvyu-smart-planner" });
  const [rpgState, setRpgState] = useState(() => loadRpgState(user));

  // Generator state
  const [prompt, setPrompt] = useState(initialPreset);
  const [days, setDays] = useState("5");
  const [travelers, setTravelers] = useState("2");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("THB");
  const [pace, setPace] = useState(initialPace);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [generatedResult, setGeneratedResult] = useState(null);
  const [savingTrip, setSavingTrip] = useState(false);

  // Chat Copilot state
  const [selectedTripId, setSelectedTripId] = useState(() => trips[0]?.id || "");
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
    if (p) {
      setPrompt(p);
      setMode("generate");
    }
    if (spPace && ["relaxed", "balanced", "packed"].includes(spPace)) {
      setPace(spPace);
    }
  }, [searchParams]);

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
    try {
      const res = await generateTripWithAi({
        prompt: clean,
        days: Number(days) || 4,
        travelers: Number(travelers) || 2,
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
      <TravelClubTopline
        backTo="/"
        backLabel={isThai ? "หน้าหลัก" : "Home"}
        brandLabel="TRAVEL CLUB"
        rightSlot={
          <Link to="/trips" className="trip-button">
            <span>{isThai ? "ทริปของฉัน" : "My Trips"}</span>
          </Link>
        }
      />

      {/* Travel Club Cover Banner + Boarding-Pass Companion */}
      <section className="nvai-hero">
        <div className="nvai-hero-top">
          <span className="nvai-kicker">
            <i className="nvai-kicker-dot" aria-hidden="true" />
            <span>NUVYU AI · TRAVEL CONCIERGE</span>
          </span>
          <span className={`nvai-status-pill ${aiStatus.provider === "openai" ? "is-gpt" : ""}`}>
            <Sparkles size={13} aria-hidden="true" />
            <span>
              {aiStatus.provider === "openai"
                ? `เชื่อมต่อ GPT แล้ว (${aiStatus.model})`
                : isThai
                  ? "Nuvyu Smart Planner (พร้อมใช้งาน)"
                  : "Nuvyu Smart Planner (Ready)"}
            </span>
          </span>
        </div>

        <div className="nvai-hero-body">
          <div className="nvai-hero-copy">
            <div className="nvai-eyebrow">
              <Sparkles size={12} aria-hidden="true" />
              <span>SMART ITINERARY</span>
            </div>
            <h1>
              Concierge<span className="tc-title-dot">.</span>
            </h1>
            <div className="nvai-code-line">
              {isThai ? "ผู้ช่วย AI วางแผนทริป" : "AI Trip Assistant"}
            </div>
            <p>
              {isThai
                ? "พิมพ์จุดหมายและสไตล์ที่ชอบให้ AI จัดตารางเที่ยวรายวัน + รายการเตรียมตัว + งบประมาณครบจบในคลิกเดียว หรือปรึกษาและเติมจุดแวะเข้าทริปเดิมของคุณ"
                : "Describe your dream trip to generate a complete itinerary, checklist, and budget in one click — or chat to optimize your existing trips."}
            </p>
          </div>

          <div className="nvai-art" aria-hidden="true">
            <div className="tc-vignette">
              <div className="tc-sun" />
              <div className="tc-orbit" />
              <div className="tc-stamp">
                <div className="tc-stamp-media nvai-stamp-card">
                  <Sparkles size={28} />
                </div>
                <span>AI CONCIERGE</span>
              </div>
              <Plane size={20} className="tc-plane" />
            </div>
          </div>
        </div>

        {/* Boarding-Pass Traveler RPG Companion Ticket */}
        <div className="nvai-buddy-bar" id="ai-traveler-companion">
          <div className="nvai-buddy-left">
            {TravelerArt && (
              <span className="nvai-buddy-avatar">
                <TravelerArt face look={look || undefined} />
              </span>
            )}
            <div className="nvai-buddy-meta">
              <div className="nvai-buddy-top">
                <strong>{nickname || (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler")}</strong>
                <span className="nvai-buddy-class">
                  {rpg.activeClass.icon} {isThai ? rpg.activeClass.nameTh : rpg.activeClass.nameEn}
                </span>
              </div>
              <small>
                {isThai ? rpg.activeClass.perkTh : rpg.activeClass.perkEn}
              </small>
            </div>
          </div>

          <div className="nvai-buddy-stub">
            <div className="nvai-buddy-lv-wrap">
              <span className="nvai-buddy-lv">Lv.{rpg.level}</span>
            </div>
            <button
              type="button"
              id="ai-apply-class-preset-btn"
              className="nvai-buddy-btn"
              onClick={() => {
                setMode("generate");
                setPrompt(isThai ? rpg.activeClass.aiPromptTh : rpg.activeClass.aiPromptEn);
                setPace(rpg.activeClass.defaultPace);
              }}
            >
              <Wand2 size={14} aria-hidden="true" />
              <span>{isThai ? "ใช้พรีเซ็ตสายอาชีพ" : "Use class preset"}</span>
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
          <span>{isThai ? "สร้างทริปด้วย AI" : "Generate Trip"}</span>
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
                  ? "เช่น อยากไปโอซาก้า-เกียวโต 5 วัน 2 คน งบ 35,000 บาท ชอบกินราเม็ง คาเฟ่ ถ่ายรูป และไป USJ 1 วัน..."
                  : "e.g., 5 days in Osaka and Kyoto for 2 travelers, budget 35,000 THB, love street food, cafes, and USJ..."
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
                <span>{isThai ? "งบประมาณ (ไม่บังคับ)" : "Budget (optional)"}</span>
                <input
                  type="number"
                  min="0"
                  placeholder="35000"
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
                <span>{isThai ? "สไตล์การเที่ยว" : "Pace"}</span>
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
                  ? "สร้างครบทั้งตารางรายวัน + รายการเตรียมตัว + ประมาณการค่าใช้จ่าย บันทึกเข้าบัญชีของคุณได้ทันที"
                  : "Generates full daily itinerary, booking checklist, and budget estimate ready to save."}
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
                    {genTrip.budget !== null && (
                      <span className="nvai-meta-pill">
                        <Wallet size={13} aria-hidden="true" />
                        {formatMoney(genTrip.budget, genTrip.currency)}
                      </span>
                    )}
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
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ color: "#142b35", display: "block" }}>{st.name}</strong>
                          <span style={{ fontSize: 12, color: "#5e7275" }}>{st.location}</span>
                          {st.notes && (
                            <p style={{ margin: "3px 0 0", fontSize: 12, color: "#7c5b3f" }}>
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
                <div>{renderBoldText(msg.content)}</div>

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
