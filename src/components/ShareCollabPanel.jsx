import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  Eye,
  Link2,
  Mail,
  Send,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  buildTripShareUrl,
  encodeTripShareToken,
  fetchCloudTripMembers,
  getTripShareRecord,
  removeCloudCollaborator,
  removeTripCollaborator,
  subscribeShareRegistry,
  updateTripLinkSettings,
  upsertCloudCollaborator,
  upsertTripCollaborator,
} from "../data/tripSharing.js";
import { normalizeEmail } from "../data/accountAuth.js";

export default function ShareCollabPanel({
  trip,
  user,
  nickname,
  locale,
  readOnly = false,
  supabase = null,
}) {
  const isThai = locale === "th";
  const isCloud = Boolean(supabase && user?.id && !user?.isLocalAuth);
  const ownerEmail = user?.email || "";
  const ownerName = nickname || user?.user_metadata?.nickname || ownerEmail || (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");

  const [shareRecord, setShareRecord] = useState(() => getTripShareRecord(trip.id));
  const [linkPerm, setLinkPerm] = useState(shareRecord?.linkPermission || "editor");
  const [shareUrl, setShareUrl] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [copied, setCopied] = useState(false);

  // Sync live updates from share registry (and refresh from Supabase when in cloud mode)
  useEffect(() => {
    const sync = () => {
      const rec = getTripShareRecord(trip.id);
      setShareRecord(rec);
      if (rec?.linkPermission) setLinkPerm(rec.linkPermission);
    };
    sync();
    if (isCloud) {
      fetchCloudTripMembers(supabase).then(sync).catch(() => {});
    }
    return subscribeShareRegistry(sync);
  }, [trip.id, isCloud, supabase]);

  // Regenerate share URL: prefer short signed live-sync URL when in cloud mode so friends auto-join the live trip
  useEffect(() => {
    let active = true;

    async function computeShareUrl() {
      if (isCloud && trip?.id) {
        try {
          const { data } = await supabase.auth.getSession();
          const accessToken = data?.session?.access_token;
          if (accessToken && active) {
            const supaUrl = (
              import.meta.env.VITE_SUPABASE_URL || "https://xaelhvyxoawbibfloiue.supabase.co"
            )
              .trim()
              .replace(/\/+$/, "");
            const res = await fetch(`${supaUrl}/functions/v1/line-webhook?action=sign-live-link`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ id: trip.id, role: linkPerm }),
            });
            const json = await res.json().catch(() => ({}));
            if (active && res.ok && json?.ok && json?.sig) {
              const base = (import.meta.env?.BASE_URL || "/").replace(/\/?$/, "/");
              const qs = new URLSearchParams({
                live: trip.id,
                sig: json.sig,
              });
              if (linkPerm === "viewer") qs.set("role", "viewer");
              setShareUrl(`${window.location.origin}${base}shared?${qs.toString()}`);
              return;
            }
          }
        } catch {}
      }

      try {
        const token = await encodeTripShareToken({
          trip,
          ownerEmail,
          ownerName,
          permission: linkPerm,
        });
        if (active) setShareUrl(buildTripShareUrl(token));
      } catch {
        if (active) setShareUrl("");
      }
    }

    computeShareUrl();
    return () => {
      active = false;
    };
  }, [trip, isCloud, supabase, ownerEmail, ownerName, linkPerm]);

  const members = shareRecord?.members || [];
  const isOwner =
    !shareRecord ||
    !ownerEmail ||
    (shareRecord.ownerId && user?.id && shareRecord.ownerId === user.id) ||
    (shareRecord.ownerEmail && normalizeEmail(shareRecord.ownerEmail) === normalizeEmail(ownerEmail)) ||
    shareRecord.ownerEmail === "guest@local";

  function handlePermChange(nextPerm) {
    setLinkPerm(nextPerm);
    setCopied(false);
    if (isOwner && !isCloud) {
      try {
        updateTripLinkSettings({
          trip,
          ownerEmail,
          ownerName,
          linkPermission: nextPerm,
        });
      } catch {}
    }
  }

  async function handleCopyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setStatusMsg({
        type: "info",
        text: isThai
          ? "คัดลอกลิงก์แชร์ทริปแล้ว ส่งให้เพื่อนเปิดดูหรือร่วมวางแผนได้เลย"
          : "Trip share link copied! Send it to friends to view or co-plan.",
      });
      setTimeout(() => setCopied(false), 2600);
    } catch {
      setStatusMsg({
        type: "error",
        text: isThai
          ? "คัดลอกอัตโนมัติไม่สำเร็จ กรุณาคัดลอกลิงก์จากช่องด้านบน"
          : "Could not copy automatically. Please copy the link manually.",
      });
    }
  }

  async function handleInvite(event) {
    event.preventDefault();
    if (busy) return;
    setStatusMsg(null);
    const targetEmail = normalizeEmail(inviteEmail);
    try {
      setBusy(true);
      const updated = isCloud
        ? await upsertCloudCollaborator({
            supabase,
            trip,
            user,
            ownerName,
            memberEmail: targetEmail,
            role: inviteRole,
          })
        : upsertTripCollaborator({
            trip,
            ownerEmail,
            ownerName,
            memberEmail: targetEmail,
            role: inviteRole,
          });
      setShareRecord(updated);
      setInviteEmail("");
      setStatusMsg({
        type: "info",
        text: isThai
          ? isCloud
            ? `เพิ่ม ${targetEmail} เข้าร่วมทริปบนคลาวด์แล้ว — เมื่อเพื่อนล็อกอินด้วยอีเมลนี้จะเห็นทริปทันที`
            : `เพิ่ม ${targetEmail} เข้าร่วมทริปเรียบร้อยแล้ว`
          : isCloud
            ? `Added ${targetEmail} on cloud — they will see this trip as soon as they sign in.`
            : `Added ${targetEmail} to this trip.`,
      });
    } catch (err) {
      const code = err?.code;
      setStatusMsg({
        type: "error",
        text:
          code === "self_invite"
            ? isThai
              ? "อีเมลนี้คือบัญชีเจ้าของทริปอยู่แล้ว"
              : "This email is already the trip owner."
            : code === "invalid_email"
              ? isThai
                ? "กรุณากรอกอีเมลเพื่อนให้ถูกต้อง (เช่น friend@example.com)"
                : "Please enter a valid friend email address."
              : isThai
                ? "ไม่สามารถเพิ่มผู้ร่วมทริปบนคลาวด์ได้ในขณะนี้ กรุณาลองอีกครั้ง"
                : "Could not add collaborator right now. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleUpdate(memberEmail, nextRole) {
    if (busy) return;
    try {
      setBusy(true);
      const updated = isCloud
        ? await upsertCloudCollaborator({
            supabase,
            trip,
            user,
            ownerName: shareRecord?.ownerName || ownerName,
            memberEmail,
            role: nextRole,
          })
        : upsertTripCollaborator({
            trip,
            ownerEmail: shareRecord?.ownerEmail || ownerEmail,
            ownerName: shareRecord?.ownerName || ownerName,
            memberEmail,
            role: nextRole,
          });
      setShareRecord(updated);
    } catch {
      setStatusMsg({
        type: "error",
        text: isThai ? "เปลี่ยนสิทธิ์ไม่สำเร็จ กรุณาลองอีกครั้ง" : "Could not update role. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveMember(memberEmail) {
    if (busy) return;
    try {
      setBusy(true);
      const updated = isCloud
        ? await removeCloudCollaborator({
            supabase,
            tripId: trip.id,
            ownerId: user.id,
            memberEmail,
          })
        : removeTripCollaborator(trip.id, memberEmail);
      setShareRecord(updated);
      setStatusMsg({
        type: "info",
        text: isThai
          ? `นำ ${memberEmail} ออกจากทริปแล้ว (จะไม่สามารถเห็นทริปนี้ได้อีก)`
          : `Removed ${memberEmail} from this trip.`,
      });
    } catch {
      setStatusMsg({
        type: "error",
        text: isThai ? "ไม่สามารถลบสมาชิกได้ กรุณาลองอีกครั้ง" : "Could not remove member. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleShareLine() {
    if (!shareUrl) return;
    const msg =
      (isThai
        ? `มาร่วมดูและวางแผนทริป "${trip.name}" บน Nuvyu ด้วยกัน: `
        : `Join my Nuvyu trip "${trip.name}": `) + shareUrl;
    const href = `https://line.me/R/share?text=${encodeURIComponent(msg)}`;
    if (href.length > 1800) {
      try {
        await navigator.clipboard.writeText(msg);
        setStatusMsg({
          type: "info",
          text: isThai
            ? "คัดลอกข้อความและลิงก์ทริปแล้ว วางส่งในแชทหรือกลุ่ม LINE ได้เลย"
            : "Trip message & link copied — paste directly into LINE.",
        });
        return;
      } catch {}
    }
    window.open(href, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="nvc-collab-stack" id="share-collab-panel">
      {/* 1. Shareable Link (Works Cross-Device!) */}
      <div className="nvc-box">
        <div className="nvc-box-head">
          <div>
            <h3>
              <Link2 size={15} aria-hidden="true" />
              {isThai ? "แชร์ด้วยลิงก์เข้าทริป" : "Shareable trip link"}
            </h3>
            <p>
              {isThai
                ? "ส่งลิงก์ให้เพื่อนเปิดดูแผนทริปครบทุกวันและบันทึกร่วมวางแผนได้ทันที (ใช้ได้ข้ามมือถือและคอม)"
                : "Send a link so friends can view the full itinerary and save/join on any device."}
            </p>
          </div>
        </div>

        <div className="nvc-perm-row" role="group" aria-label={isThai ? "สิทธิ์ของลิงก์" : "Link permission"}>
          <button
            type="button"
            id="share-perm-editor"
            className={`nvc-perm-btn ${linkPerm === "editor" ? "is-active" : ""}`}
            onClick={() => handlePermChange("editor")}
          >
            <Edit3 size={14} aria-hidden="true" />
            {isThai ? "ร่วมแก้ไขได้" : "Can edit"}
          </button>
          <button
            type="button"
            id="share-perm-viewer"
            className={`nvc-perm-btn ${linkPerm === "viewer" ? "is-active" : ""}`}
            onClick={() => handlePermChange("viewer")}
          >
            <Eye size={14} aria-hidden="true" />
            {isThai ? "ดูอย่างเดียว" : "View only"}
          </button>
        </div>

        <div className="nvc-link-actions">
          <button
            type="button"
            id="share-copy-link-btn"
            className="nvc-btn-dark"
            disabled={!shareUrl}
            onClick={handleCopyLink}
          >
            {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>
              {copied
                ? isThai
                  ? "คัดลอกลิงก์แล้ว"
                  : "Link copied"
                : isThai
                  ? "คัดลอกลิงก์แชร์ทริป"
                  : "Copy trip link"}
            </span>
          </button>

          <button
            type="button"
            className="nvc-btn-outline"
            disabled={!shareUrl}
            onClick={handleShareLine}
          >
            <Send size={14} aria-hidden="true" />
            <span>LINE</span>
          </button>
        </div>
      </div>

      {/* 2. Invite Collaborators by Email */}
      <div className="nvc-box">
        <div className="nvc-box-head">
          <div>
            <h3>
              <Users size={15} aria-hidden="true" />
              {isThai ? "เชิญเพื่อนร่วมทริปด้วยอีเมล" : "Invite collaborators by email"}
            </h3>
            <p>
              {isThai
                ? "เมื่อเพื่อนเข้าสู่ระบบด้วยอีเมลที่เชิญ ทริปนี้จะไปขึ้นในหน้า 'ทริปของฉัน' และซิงก์การแก้ไขร่วมกันทันที"
                : "Invited emails automatically see this trip in My Trips when signed in and co-edit live."}
            </p>
          </div>
        </div>

        {!readOnly && isOwner && (
          <form className="nvc-invite-form" onSubmit={handleInvite}>
            <input
              id="collab-invite-email"
              type="email"
              placeholder={isThai ? "กรอกอีเมลเพื่อน เช่น friend@gmail.com" : "friend@example.com"}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
            <select
              id="collab-invite-role"
              aria-label={isThai ? "สิทธิ์ผู้ร่วมทริป" : "Collaborator role"}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
            >
              <option value="editor">{isThai ? "ร่วมแก้ไข" : "Editor"}</option>
              <option value="viewer">{isThai ? "ดูอย่างเดียว" : "Viewer"}</option>
            </select>
            <button type="submit" id="collab-invite-submit" className="nvc-btn-dark" disabled={busy}>
              <UserPlus size={15} aria-hidden="true" />
              <span>{busy ? (isThai ? "กำลังบันทึก…" : "Saving…") : isThai ? "เชิญ" : "Invite"}</span>
            </button>
          </form>
        )}

        {/* Member List */}
        <div className="nvc-member-list">
          {/* Owner Row */}
          <div className="nvc-member-row">
            <div className="nvc-member-info">
              <span className="nvc-member-avatar" aria-hidden="true">
                {(shareRecord?.ownerName || ownerName || "N").slice(0, 1)}
              </span>
              <div className="nvc-member-text">
                <span className="nvc-member-email">
                  {shareRecord?.ownerEmail && shareRecord.ownerEmail !== "guest@local"
                    ? shareRecord.ownerEmail
                    : ownerEmail || (isThai ? "เจ้าของทริป (ยังไม่ได้เข้าสู่ระบบ)" : "Trip owner (Guest)")}
                </span>
                <span className="nvc-member-sub">{shareRecord?.ownerName || ownerName}</span>
              </div>
            </div>
            <span className="nvc-role-pill">{isThai ? "เจ้าของทริป" : "Owner"}</span>
          </div>

          {/* Invited Collaborators */}
          {members.map((member) => (
            <div key={member.email} className="nvc-member-row">
              <div className="nvc-member-info">
                <span className="nvc-member-avatar" aria-hidden="true">
                  <Mail size={13} />
                </span>
                <div className="nvc-member-text">
                  <span className="nvc-member-email">{member.email}</span>
                  <span className="nvc-member-sub">
                    {member.role === "viewer"
                      ? isThai
                        ? "ดูแผนและแผนที่ได้"
                        : "Can view itinerary & map"
                      : isThai
                        ? "เพิ่ม/แก้ไขแผนและเช็กลิสต์ได้"
                        : "Can edit itinerary & checklist"}
                  </span>
                </div>
              </div>

              <div className="nvc-member-controls">
                {isOwner && !readOnly ? (
                  <>
                    <select
                      className="nvc-role-select"
                      aria-label={member.email}
                      value={member.role}
                      onChange={(e) => handleRoleUpdate(member.email, e.target.value)}
                    >
                      <option value="editor">{isThai ? "ร่วมแก้ไข" : "Editor"}</option>
                      <option value="viewer">{isThai ? "ดูอย่างเดียว" : "Viewer"}</option>
                    </select>
                    <button
                      type="button"
                      className="nvc-remove-btn"
                      aria-label={isThai ? `นำ ${member.email} ออก` : `Remove ${member.email}`}
                      onClick={() => handleRemoveMember(member.email)}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <span className="nvc-role-pill">
                    {member.role === "viewer"
                      ? isThai
                        ? "ดูอย่างเดียว"
                        : "Viewer"
                      : isThai
                        ? "ร่วมแก้ไข"
                        : "Editor"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`nva-feedback ${statusMsg.type === "error" ? "is-error" : "is-info"}`}
          role={statusMsg.type === "error" ? "alert" : "status"}
        >
          {statusMsg.text}
        </div>
      )}
    </div>
  );
}
