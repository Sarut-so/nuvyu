import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, ExternalLink, Loader2, Send, Sparkles, X } from "lucide-react";
import {
  chatWithAi,
  createSanitizedActivity,
  createSanitizedChecklistItem,
} from "../data/aiPlanner.js";

const QUICK_CHIPS_TH = [
  "ตรวจแผนทริปนี้ว่าแน่นไปไหม",
  "แนะนำร้านอาหารเด็ดใกล้เส้นทาง",
  "แนะนำวิธีเดินทาง & Pass ที่คุ้ม",
  "สรุปสิ่งที่ยังไม่ได้จอง",
];

const QUICK_CHIPS_EN = [
  "Is this itinerary too packed?",
  "Best local restaurants along the route",
  "Best transit pass for this trip",
  "What bookings am I missing?",
];

function renderInlineBold(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export function renderFormattedChatText(text) {
  const lines = String(text || "").split(/\r?\n/);
  return (
    <div className="nv-chat-rich">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} style={{ height: 6 }} />;
        const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <div key={idx} style={{ fontWeight: 700, marginTop: 4, color: "#142b35" }}>
              {renderInlineBold(headingMatch[1])}
            </div>
          );
        }
        const bulletMatch = line.match(/^(?:[*-]|•)\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 6, marginTop: 3 }}>
              <span style={{ color: "#f37549", fontWeight: 700, lineHeight: 1.5 }}>•</span>
              <span style={{ flex: 1 }}>{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }
        return (
          <div key={idx} style={{ marginTop: idx > 0 ? 3 : 0 }}>
            {renderInlineBold(line)}
          </div>
        );
      })}
    </div>
  );
}

export default function AiFloatingWidget({ trips = [], saveTrip, locale = "th" }) {
  const isThai = locale === "th";
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [stopDayPicks, setStopDayPicks] = useState({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [addedKeys, setAddedKeys] = useState({});
  const [messages, setMessages] = useState(() => [
    {
      id: "welcome",
      role: "assistant",
      content: isThai
        ? "สวัสดีครับ! ถามเรื่องแผนเที่ยว ร้านอาหาร เส้นทางรถไฟ หรือให้ช่วยตรวจทริปได้เลยครับ ✨"
        : "Hi! Ask me anything about your route, local food spots, transit passes, or trip review ✨",
      suggestedStops: [],
      suggestedChecklist: [],
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    const m = location.pathname.match(/^\/trips\/([^/]+)/);
    if (m && m[1] && trips.some((t) => t.id === decodeURIComponent(m[1]))) {
      setSelectedTripId(decodeURIComponent(m[1]));
    } else if (!selectedTripId && trips.length > 0) {
      setSelectedTripId(trips[0].id);
    }
  }, [location.pathname, trips]);

  useEffect(() => {
    function onOpenEvent(ev) {
      const tid = ev?.detail?.tripId;
      if (tid && trips.some((t) => t.id === tid)) {
        setSelectedTripId(tid);
      }
      setOpen(true);
    }
    window.addEventListener("nuvyu:open-ai-popup", onOpenEvent);
    return () => window.removeEventListener("nuvyu:open-ai-popup", onOpenEvent);
  }, [trips]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  // Hide floating widget on full-screen wizard / dedicated concierge / auth / welcome pages
  if (["/ai", "/plan", "/login", "/welcome"].includes(location.pathname)) return null;

  const activeTrip = trips.find((t) => t.id === selectedTripId) || null;
  const activeDayKeys = activeTrip ? Object.keys(activeTrip.days || {}) : [];
  const quickChips = isThai ? QUICK_CHIPS_TH : QUICK_CHIPS_EN;

  async function send(textOverride) {
    const text = String(textOverride ?? input).trim();
    if (!text || loading) return;
    const userMsg = { id: `u-${Date.now()}`, role: "user", content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await chatWithAi({
        message: text,
        trip: activeTrip,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      });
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
          id: `e-${Date.now()}`,
          role: "assistant",
          content: isThai
            ? "ขออภัยครับ เชื่อมต่อผู้ช่วยไม่สำเร็จชั่วคราว กรุณาลองใหม่อีกครั้ง"
            : "Sorry, could not reach Nuvyu Concierge right now. Please try again.",
          suggestedStops: [],
          suggestedChecklist: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function addStop(key, stop) {
    if (!activeTrip || !saveTrip || addedKeys[key]) return;
    const dayKeys = Object.keys(activeTrip.days || {});
    const chosen = stopDayPicks[key];
    const targetDay =
      chosen && dayKeys.includes(chosen)
        ? chosen
        : dayKeys.includes(stop.dayKey)
          ? stop.dayKey
          : dayKeys[0];
    if (!targetDay) return;
    const act = createSanitizedActivity(stop);
    const ok = await saveTrip({
      ...activeTrip,
      days: { ...activeTrip.days, [targetDay]: [...(activeTrip.days[targetDay] || []), act] },
    });
    if (ok) setAddedKeys((prev) => ({ ...prev, [key]: true }));
  }

  async function addChecklist(key, item) {
    if (!activeTrip || !saveTrip || addedKeys[key]) return;
    const chk = createSanitizedChecklistItem(item, activeTrip.currency || "THB");
    const ok = await saveTrip({
      ...activeTrip,
      checklist: [...(activeTrip.checklist || []), chk],
    });
    if (ok) setAddedKeys((prev) => ({ ...prev, [key]: true }));
  }

  return (
    <div className="nv-ai-fab-wrap">
      {open && (
        <section
          className="nv-ai-popup"
          id="nuvyu-ai-popup"
          role="dialog"
          aria-label={isThai ? "ผู้ช่วยวางแผนทริป Nuvyu" : "Nuvyu Travel Concierge"}
        >
          <div className="nv-ai-popup-head">
            <div className="nv-ai-popup-title">
              <span className="nv-ai-popup-dot">
                <Sparkles size={15} aria-hidden="true" />
              </span>
              <div>
                <strong>{isThai ? "ผู้ช่วย Nuvyu" : "Nuvyu Concierge"}</strong>
                <small>{activeTrip ? activeTrip.name : isThai ? "ถามเรื่องเที่ยวได้ทุกอย่าง" : "Ask anything about travel"}</small>
              </div>
            </div>
            <div className="nv-ai-popup-head-actions">
              <Link
                to={activeTrip ? `/ai?trip=${encodeURIComponent(activeTrip.id)}&tab=chat` : "/ai"}
                className="nv-ai-popup-icon-btn"
                title={isThai ? "เปิดหน้าผู้ช่วยเต็มจอ" : "Open full planner"}
                onClick={() => setOpen(false)}
              >
                <ExternalLink size={15} aria-hidden="true" />
              </Link>
              <button
                type="button"
                id="nuvyu-ai-popup-close"
                className="nv-ai-popup-icon-btn"
                aria-label={isThai ? "ปิดหน้าต่างผู้ช่วย" : "Close concierge popup"}
                onClick={() => setOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          {trips.length > 0 && (
            <div className="nv-ai-popup-tripbar">
              <label htmlFor="nv-ai-popup-select">{isThai ? "ทริป:" : "Trip:"}</label>
              <select
                id="nv-ai-popup-select"
                value={selectedTripId}
                onChange={(e) => setSelectedTripId(e.target.value)}
              >
                {trips.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}{tr.start ? ` (${tr.start.slice(5)})` : ""}
                  </option>
                ))}
                <option value="">{isThai ? "ถามทั่วไป (ไม่ระบุทริป)" : "General Q&A"}</option>
              </select>
            </div>
          )}

          <div className="nv-ai-popup-body">
            <div className="nv-ai-popup-chips">
              {quickChips.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => send(q)}
                >
                  {q}
                </button>
              ))}
            </div>

            {messages.map((msg) => (
              <div key={msg.id} className={`nv-ai-pmsg ${msg.role === "user" ? "is-user" : "is-bot"}`}>
                {renderFormattedChatText(msg.content)}

                {activeTrip && msg.suggestedStops?.length > 0 && (
                  <div className="nv-ai-psugg">
                    {msg.suggestedStops.map((st, idx) => {
                      const k = `${msg.id}-s-${idx}`;
                      const done = Boolean(addedKeys[k]);
                      const pickedDay =
                        stopDayPicks[k] ||
                        (activeDayKeys.includes(st.dayKey) ? st.dayKey : activeDayKeys[0] || "");
                      return (
                        <div key={k} className="nv-ai-psugg-row">
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <strong>{st.name}</strong>
                            <small>{st.location}{st.time ? ` · ${st.time}` : ""}</small>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            {activeDayKeys.length > 1 && !done && (
                              <select
                                aria-label={isThai ? "เลือกวันที่จะเพิ่ม" : "Select day"}
                                value={pickedDay}
                                onChange={(e) => setStopDayPicks((prev) => ({ ...prev, [k]: e.target.value }))}
                                style={{
                                  border: "1px solid #d8ddd2",
                                  borderRadius: 999,
                                  background: "#fff",
                                  fontSize: 11,
                                  padding: "3px 6px",
                                  color: "#142b35",
                                }}
                              >
                                {activeDayKeys.map((dk, di) => (
                                  <option key={dk} value={dk}>
                                    {isThai ? `วัน ${di + 1}` : `D${di + 1}`}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button type="button" disabled={done} onClick={() => addStop(k, st)}>
                              {done ? <Check size={13} /> : "+ เพิ่ม"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTrip && msg.suggestedChecklist?.length > 0 && (
                  <div className="nv-ai-psugg">
                    {msg.suggestedChecklist.map((it, idx) => {
                      const k = `${msg.id}-c-${idx}`;
                      const done = Boolean(addedKeys[k]);
                      return (
                        <div key={k} className="nv-ai-psugg-row">
                          <div>
                            <strong>{it.title}</strong>
                          </div>
                          <button type="button" disabled={done} onClick={() => addChecklist(k, it)}>
                            {done ? <Check size={13} /> : "+ เช็กลิสต์"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="nv-ai-pmsg is-bot" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                <span>{isThai ? "กำลังคิดคำตอบให้…" : "Thinking…"}</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="nv-ai-popup-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              id="nuvyu-ai-popup-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isThai ? "พิมพ์ถามได้เลย…" : "Ask Nuvyu…"}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label={isThai ? "ส่ง" : "Send"}>
              <Send size={15} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        id="nuvyu-ai-fab"
        className={`nv-ai-fab ${open ? "is-open" : ""}`}
        aria-expanded={open}
        aria-controls="nuvyu-ai-popup"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={18} aria-hidden="true" /> : <Sparkles size={17} aria-hidden="true" />}
        <span>{open ? (isThai ? "ปิด" : "Close") : isThai ? "ถาม Nuvyu" : "Ask Nuvyu"}</span>
      </button>
    </div>
  );
}
