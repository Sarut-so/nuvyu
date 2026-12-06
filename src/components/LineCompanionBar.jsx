import React, { useEffect, useState } from "react";
import { ExternalLink, MessageCircle } from "lucide-react";
import {
  getLineState,
  openExternalFromLine,
  subscribeLineState,
} from "../data/lineLiff.js";

export default function LineCompanionBar({ locale = "th" }) {
  const isThai = locale === "th";
  const [line, setLine] = useState(() => getLineState());

  useEffect(() => {
    setLine(getLineState());
    return subscribeLineState(setLine);
  }, []);

  if (!line.inLineBrowser && !line.inLiffClient) {
    return null;
  }

  return (
    <div className="nvl-companion-bar" role="region" aria-label={isThai ? "โหมดใช้งานใน LINE" : "LINE mode"}>
      <div className="nvl-companion-left">
        <span className="nvl-line-dot" aria-hidden="true" />
        {line.profile?.pictureUrl && (
          <img
            src={line.profile.pictureUrl}
            alt={line.profile.displayName || "LINE"}
            className="nvl-companion-avatar"
          />
        )}
        <span>
          {line.profile?.displayName
            ? isThai
              ? `LINE · ${line.profile.displayName}`
              : `LINE · ${line.profile.displayName}`
            : line.liffReady
              ? isThai
                ? "กำลังใช้งานผ่าน LINE LIFF"
                : "Running in LINE LIFF"
              : isThai
                ? "กำลังใช้งานบนเบราว์เซอร์ใน LINE"
                : "Viewing inside LINE"}
        </span>
      </div>

      <div className="nvl-companion-actions">
        <a
          href="https://line.me/R/ti/p/@539gfsuq"
          target="_blank"
          rel="noopener noreferrer"
          className="nvl-companion-btn is-line"
        >
          <MessageCircle size={13} aria-hidden="true" />
          <span>{isThai ? "แอด Nuvyu" : "Add Nuvyu"}</span>
        </a>
        <button
          type="button"
          className="nvl-companion-btn"
          onClick={() => openExternalFromLine(window.location.href)}
        >
          <ExternalLink size={13} aria-hidden="true" />
          <span>{isThai ? "เปิดนอก LINE (พิมพ์ PDF)" : "Open in browser"}</span>
        </button>
      </div>
    </div>
  );
}
