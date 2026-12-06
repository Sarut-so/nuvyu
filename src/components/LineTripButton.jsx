import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  MessageCircle,
  Send,
  Smartphone,
  X,
} from "lucide-react";
import {
  buildLiffOrWebUrl,
  computeTripLineStats,
  copyTextSafe,
  getEndpointUrl,
  getLineState,
  getStoredLiffId,
  initLineLiff,
  openExternalFromLine,
  setStoredLiffId,
  shareTripToLine,
  subscribeLineState,
} from "../data/lineLiff.js";
import { encodeTripShareToken } from "../data/tripSharing.js";

function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: currency || "THB",
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString()} ${currency || "THB"}`;
  }
}

export default function LineTripButton({ trip, user, nickname, locale = "th" }) {
  const isThai = locale === "th";
  const dialogRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [lineState, setLineState] = useState(() => getLineState());
  const [permission, setPermission] = useState("editor");
  const [shareToken, setShareToken] = useState("");
  const [liffInput, setLiffInput] = useState(() => getStoredLiffId());
  const [statusMsg, setStatusMsg] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedGroupCmd, setCopiedGroupCmd] = useState(false);
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [sending, setSending] = useState(false);

  const ownerEmail = user?.email || "";
  const ownerName =
    nickname ||
    user?.user_metadata?.nickname ||
    lineState.profile?.displayName ||
    ownerEmail ||
    (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");

  useEffect(() => subscribeLineState(setLineState), []);

  useEffect(() => {
    if (!open || !trip) return;
    let active = true;
    encodeTripShareToken({
      trip,
      ownerEmail,
      ownerName,
      permission,
    })
      .then((token) => {
        if (active) setShareToken(token);
      })
      .catch(() => {
        if (active) setShareToken("");
      });
    return () => {
      active = false;
    };
  }, [open, trip, ownerEmail, ownerName, permission]);

  const activeLiffId = lineState.liffId || getStoredLiffId();
  const sharePath = shareToken ? `/shared?t=${encodeURIComponent(shareToken)}` : `/trips/${encodeURIComponent(trip.id)}`;
  const shareUrl = buildLiffOrWebUrl(sharePath, activeLiffId);
  const groupLinkCommand = `เชื่อมทริป ${shareUrl}`;
  const endpointUrl = getEndpointUrl();
  const stats = computeTripLineStats(trip);
  const citiesLabel =
    Array.isArray(trip.cities) && trip.cities.length ? trip.cities.join(" · ") : trip.country || "";

  function openModal() {
    setStatusMsg("");
    setCopiedUrl(false);
    setCopiedGroupCmd(false);
    setOpen(true);
    dialogRef.current?.showModal();
  }

  function closeModal() {
    setOpen(false);
    dialogRef.current?.close();
  }

  async function handleSendToLine() {
    if (!shareUrl || sending) return;
    setSending(true);
    setStatusMsg("");
    try {
      const res = await shareTripToLine({ trip, shareUrl, locale });
      if (res.method === "liff-picker") {
        setStatusMsg(
          res.ok
            ? isThai
              ? "ส่งการ์ดแผนทริปเข้าแชท LINE เรียบร้อยแล้ว"
              : "Trip card sent to LINE chat."
            : ""
        );
      } else if (res.method === "liff-chat") {
        setStatusMsg(isThai ? "ส่งการ์ดแผนทริปเข้าแชทนี้แล้ว" : "Trip card sent to this LINE chat.");
      } else {
        setStatusMsg(
          isThai
            ? "เปิดหน้าต่างส่งเข้า LINE แล้ว — เลือกเพื่อนหรือกลุ่มที่ต้องการส่งได้เลย"
            : "Opened LINE share — pick any friend or group chat."
        );
      }
    } finally {
      setSending(false);
    }
  }

  async function handleCopyLink() {
    const ok = await copyTextSafe(shareUrl);
    if (ok) {
      setCopiedUrl(true);
      setStatusMsg(
        isThai
          ? "คัดลอกลิงก์แล้ว วางส่งในแชทหรือโน้ตกลุ่ม LINE ได้ทันที"
          : "Link copied! Paste it into any LINE chat or group note."
      );
      setTimeout(() => setCopiedUrl(false), 2600);
    }
  }

  async function handleCopyGroupCommand() {
    const ok = await copyTextSafe(groupLinkCommand);
    if (ok) {
      setCopiedGroupCmd(true);
      setStatusMsg(
        isThai
          ? "คัดลอกคำสั่งแล้ว! เชิญ LINE OA ของคุณเข้ากลุ่มแล้ววางส่งข้อความนี้ บอทจะจำทริปนี้และเปิดหน้าแผนแบบเว็บให้ทั้งกลุ่มทันที"
          : "Command copied! Invite your LINE OA into the trip group and paste this message to link the trip."
      );
      setTimeout(() => setCopiedGroupCmd(false), 3000);
    }
  }

  async function handleSaveLiffId(e) {
    e.preventDefault();
    const cleaned = liffInput.trim();
    if (cleaned && !/^[0-9]+-[a-zA-Z0-9]+$/.test(cleaned)) {
      setStatusMsg(
        isThai
          ? "รูปแบบ LIFF ID ไม่ถูกต้อง (ตัวอย่าง: 2001234567-AbCdEfGh)"
          : "Invalid LIFF ID format (example: 2001234567-AbCdEfGh)"
      );
      return;
    }
    setStoredLiffId(cleaned);
    if (cleaned) {
      await initLineLiff(cleaned);
      setStatusMsg(
        isThai
          ? `บันทึก LIFF ID (${cleaned}) แล้ว ลิงก์แชร์จะเปิดเป็น LINE LIFF App อัตโนมัติ`
          : `Saved LIFF ID (${cleaned}). Share links now open directly in LINE LIFF.`
      );
    } else {
      setStatusMsg(isThai ? "ล้างค่า LIFF ID แล้ว กลับไปใช้ลิงก์เว็บปกติบน LINE" : "Cleared LIFF ID.");
    }
  }

  async function handleCopyEndpoint() {
    const ok = await copyTextSafe(endpointUrl);
    if (ok) {
      setCopiedEndpoint(true);
      setTimeout(() => setCopiedEndpoint(false), 2000);
    }
  }

  return (
    <>
      <button
        type="button"
        id="trip-open-line-btn"
        className="nvl-trigger-btn"
        onClick={openModal}
        aria-haspopup="dialog"
      >
        <span className="nvl-line-badge-icon" aria-hidden="true">
          L
        </span>
        <span className="nvl-trigger-label">{isThai ? "ใช้บน LINE" : "Use in LINE"}</span>
      </button>

      <dialog
        ref={dialogRef}
        className="nvl-dialog"
        aria-labelledby="line-trip-modal-title"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
      >
        <div className="nvl-surface">
          <div className="nvl-head">
            <div className="nvl-head-title">
              <span className="nvl-head-icon" aria-hidden="true">
                <MessageCircle size={20} />
              </span>
              <div>
                <h2 id="line-trip-modal-title">
                  {isThai ? "ใช้งานทริปนี้บน LINE" : "Use this trip on LINE"}
                </h2>
                <p>
                  {isThai
                    ? "ส่งเข้าแชทหรือกลุ่ม LINE เพื่อให้ทุกคนเปิดดูแผน เตรียมตัว และค่าใช้จ่ายได้ทันที"
                    : "Send to any LINE chat or group so everyone can view and co-plan right inside LINE."}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="nvl-close-btn"
              aria-label={isThai ? "ปิด" : "Close"}
              onClick={closeModal}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {/* LINE Card Preview */}
          <div className="nvl-flex-preview" aria-label={isThai ? "ตัวอย่างการ์ดทริปสำหรับ LINE" : "LINE trip card preview"}>
            <div className="nvl-flex-header">
              <div className="nvl-flex-kicker">NUVYU · TRAVEL CLUB</div>
              <div className="nvl-flex-title">{trip.name}</div>
              {citiesLabel && <div className="nvl-flex-sub">{citiesLabel}</div>}
            </div>
            <div className="nvl-flex-body">
              <div className="nvl-flex-stat">
                <span>{isThai ? "ระยะเวลา" : "Duration"}</span>
                <strong>{isThai ? `${stats.dayCount} วัน` : `${stats.dayCount} days`}</strong>
              </div>
              <div className="nvl-flex-stat">
                <span>{isThai ? "จุดหมาย" : "Stops"}</span>
                <strong>{isThai ? `${stats.stopCount} จุดหมาย` : `${stats.stopCount} stops`}</strong>
              </div>
              <div className="nvl-flex-stat">
                <span>{isThai ? "เตรียมเดินทาง" : "Prepared"}</span>
                <strong>
                  {stats.checklistReady}/{stats.checklistTotal}
                </strong>
              </div>
              <div className="nvl-flex-stat">
                <span>{isThai ? "ค่าใช้จ่ายตามแผน" : "Planned budget"}</span>
                <strong className="is-accent">
                  {stats.totalBudget > 0
                    ? formatMoney(stats.totalBudget, stats.budgetCurrency)
                    : isThai
                      ? "ยังไม่ระบุ"
                      : "TBD"}
                </strong>
              </div>
            </div>
            <div className="nvl-flex-footer">
              {/* Permission toggle */}
              <div className="nvc-perm-row" role="group" aria-label={isThai ? "สิทธิ์ผู้เปิดลิงก์ใน LINE" : "LINE link permission"}>
                <button
                  type="button"
                  className={`nvc-perm-btn ${permission === "editor" ? "is-active" : ""}`}
                  aria-pressed={permission === "editor"}
                  onClick={() => setPermission("editor")}
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>{isThai ? "ร่วมแก้ไขใน LINE ได้" : "Can co-edit"}</span>
                </button>
                <button
                  type="button"
                  className={`nvc-perm-btn ${permission === "viewer" ? "is-active" : ""}`}
                  aria-pressed={permission === "viewer"}
                  onClick={() => setPermission("viewer")}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>{isThai ? "เปิดดูอย่างเดียว" : "View only"}</span>
                </button>
              </div>

              <button
                type="button"
                id="line-send-chat-btn"
                className="nvl-btn-line"
                disabled={sending || !shareUrl}
                onClick={handleSendToLine}
              >
                <Send size={16} aria-hidden="true" />
                <span>
                  {lineState.canShareTargetPicker
                    ? isThai
                      ? "ส่งการ์ด Flex เข้าแชท / กลุ่ม LINE"
                      : "Send Flex Card to LINE Chat"
                    : isThai
                      ? "ส่งแผนทริปเข้าแชท / กลุ่ม LINE"
                      : "Send Trip to LINE Chat / Group"}
                </span>
              </button>

              <div className="nvl-action-row">
                <button
                  type="button"
                  id="line-copy-url-btn"
                  className="nvl-btn-soft"
                  onClick={handleCopyLink}
                >
                  {copiedUrl ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  <span>
                    {copiedUrl
                      ? isThai
                        ? "คัดลอกลิงก์แล้ว"
                        : "Copied!"
                      : isThai
                        ? "คัดลอกลิงก์วางใน LINE"
                        : "Copy LINE link"}
                  </span>
                </button>

                <button
                  type="button"
                  className="nvl-btn-soft"
                  onClick={() => openExternalFromLine(shareUrl)}
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  <span>{isThai ? "เปิดพรีวิวหน้าแชร์" : "Preview shared page"}</span>
                </button>
              </div>
            </div>
          </div>

          {statusMsg && (
            <div className="nvl-status-msg" role="status">
              {statusMsg}
            </div>
          )}

          {/* Link with LINE OA Group Bot */}
          <div className="nvl-liff-box">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
              <strong style={{ fontSize: 13.5, color: "#142b35" }}>
                {isThai ? "เชื่อมกับกลุ่ม LINE (เชิญบอท LINE OA เข้ากลุ่ม)" : "Link to a LINE Group (LINE OA Bot)"}
              </strong>
              <span className="nvl-liff-pill is-ready">LINE OA</span>
            </div>
            <ol style={{ margin: "0 0 12px", paddingLeft: 18, fontSize: 12.5, color: "#3d5358", lineHeight: 1.65 }}>
              <li>
                {isThai
                  ? <>กดปุ่มสีเขียวด้านล่างเพื่อ<strong>เพิ่มเพื่อน Nuvyu (@539gfsuq)</strong> ก่อน</>
                  : <>Tap the green button below to <strong>add Nuvyu (@539gfsuq)</strong> as a friend first.</>}
              </li>
              <li>
                {isThai
                  ? <>เปิดกลุ่มแชทเที่ยวกับเพื่อน → กด <strong>เชิญเพื่อน</strong> → เลือก <strong>Nuvyu</strong> เข้ากลุ่ม</>
                  : <>Open your trip group chat → tap <strong>Invite</strong> → add <strong>Nuvyu</strong> to the group.</>}
              </li>
              <li>
                {isThai
                  ? <>กดปุ่ม <strong>คัดลอกคำสั่งเชื่อมทริป</strong> แล้วส่งลงในกลุ่ม — จากนั้นพิมพ์ <code>แผนทริป</code>, <code>ดูแผน 1</code>, <code>เตรียมตัว</code>, <code>สรุปงบ</code> หรือ <code>ช่วยเหลือ</code> ได้ทันที (เพื่อนในกลุ่มไม่ต้องแอดบอทก็ใช้งานได้)</>
                  : <>Tap <strong>Copy group link command</strong> and send it in the group — then type <code>แผนทริป</code>, <code>ดูแผน 1</code>, <code>เตรียมตัว</code>, or <code>สรุปงบ</code> anytime (other group members don’t need to add the bot).</>}
              </li>
            </ol>
            <a
              id="line-add-oa-btn"
              href="https://line.me/R/ti/p/@539gfsuq"
              target="_blank"
              rel="noopener noreferrer"
              className="nvl-btn-line"
              style={{ marginBottom: 8, textDecoration: "none" }}
            >
              <MessageCircle size={15} aria-hidden="true" />
              <span>
                {isThai ? "1. เพิ่มเพื่อน Nuvyu บน LINE (@539gfsuq)" : "1. Add Nuvyu LINE OA (@539gfsuq)"}
              </span>
            </a>
            <button
              type="button"
              id="line-copy-group-cmd-btn"
              className="nvc-btn-dark"
              style={{ width: "100%" }}
              onClick={handleCopyGroupCommand}
            >
              {copiedGroupCmd ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              <span>
                {copiedGroupCmd
                  ? isThai
                    ? "คัดลอกคำสั่งเชื่อมกลุ่มแล้ว!"
                    : "Group link command copied!"
                  : isThai
                    ? "คัดลอกคำสั่งเชื่อมกลุ่ม LINE OA"
                    : "Copy LINE OA group link command"}
              </span>
            </button>
          </div>

          {/* Optional LINE LIFF App Configuration */}
          <details className="nvl-liff-box">
            <summary>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                <Smartphone size={15} aria-hidden="true" />
                <span>
                  {isThai
                    ? "ตั้งค่าเปิดเป็น LINE LIFF App (เต็มจอ + การ์ด Flex)"
                    : "Connect LINE LIFF App (Full-screen + Flex Cards)"}
                </span>
              </span>
              <span className={`nvl-liff-pill ${activeLiffId ? "is-ready" : ""}`}>
                {activeLiffId
                  ? isThai
                    ? "เชื่อม LIFF แล้ว"
                    : "LIFF linked"
                  : isThai
                    ? "ไม่บังคับ"
                    : "Optional"}
              </span>
            </summary>

            <div className="nvl-liff-content">
              <p style={{ margin: 0 }}>
                {isThai
                  ? "ตอนนี้คุณสามารถส่งลิงก์ไปเปิดใน LINE ได้ทันทีโดยไม่ต้องตั้งค่า แต่หากต้องการเปิดเป็นแอปเต็มหน้าจอในแชท LINE (LIFF) และส่งการ์ด Flex Message ให้ใส่ LIFF ID จาก LINE Developers ด้านล่าง:"
                  : "You can already open and share trips in LINE right now. To unlock full-screen LINE LIFF mode and Flex Message cards, add your LIFF ID below:"}
              </p>

              <div>
                <div style={{ fontWeight: 650, marginBottom: 4 }}>
                  {isThai ? "Endpoint URL สำหรับใส่ใน LINE Developers:" : "Endpoint URL for LINE Developers:"}
                </div>
                <div className="nvl-code-row">
                  <span>{endpointUrl}</span>
                  <button
                    type="button"
                    className="nvl-btn-soft"
                    style={{ minHeight: 30, padding: "4px 9px", fontSize: 12 }}
                    onClick={handleCopyEndpoint}
                  >
                    {copiedEndpoint ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedEndpoint ? (isThai ? "แล้ว" : "Copied") : isThai ? "คัดลอก" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveLiffId} className="nvl-liff-field-row">
                <input
                  id="line-liff-id-input"
                  type="text"
                  placeholder={isThai ? "วาง LIFF ID เช่น 2001234567-AbCdEfGh" : "Paste LIFF ID e.g. 2001234567-AbCdEfGh"}
                  value={liffInput}
                  onChange={(e) => setLiffInput(e.target.value)}
                />
                <button type="submit" id="line-liff-save-btn" className="nvc-btn-dark">
                  {isThai ? "บันทึก" : "Save"}
                </button>
              </form>

              <ol className="nvl-liff-steps">
                <li>
                  {isThai
                    ? "ไปที่ LINE Developers Console → สร้าง Channel แบบ LINE Login → แท็บ LIFF → กด Add"
                    : "Open LINE Developers Console → Create a LINE Login channel → LIFF tab → Add"}
                </li>
                <li>
                  {isThai
                    ? "เลือก Size เป็น Full และวาง Endpoint URL ด้านบน"
                    : "Choose Full size and paste the Endpoint URL above"}
                </li>
                <li>
                  {isThai
                    ? "เปิด Scopes: profile, openid, chat_message.write และเปิด Share Target Picker"
                    : "Enable scopes: profile, openid, chat_message.write and Share Target Picker"}
                </li>
                <li>
                  {isThai
                    ? "คัดลอก LIFF ID มาวางในช่องด้านบนแล้วกดบันทึก — ลิงก์จะเปลี่ยนเป็น https://liff.line.me/... ทันที"
                    : "Paste your LIFF ID above and save — share links automatically upgrade to https://liff.line.me/..."}
                </li>
              </ol>
            </div>
          </details>
        </div>
      </dialog>
    </>
  );
}
