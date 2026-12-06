import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plane } from "lucide-react";

export function TravelClubTopline({
  backTo,
  backLabel,
  rightSlot = null,
  brandLabel = "TRAVEL CLUB",
}) {
  return (
    <div className="tc-topline">
      <div className="tc-topline-left">
        {backTo && backLabel ? (
          <Link to={backTo} className="tc-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        ) : (
          <span className="tc-topline-spacer" aria-hidden="true" />
        )}
      </div>

      <span className="tc-topline-brand">
        NUVYU <i aria-hidden="true" /> {brandLabel}
      </span>

      <div className="tc-topline-actions">{rightSlot}</div>
    </div>
  );
}

export function TravelClubCover({
  topLabel,
  statusPill,
  eyebrow,
  eyebrowIcon = null,
  title,
  titleDot = true,
  codeLine = "",
  subtitle = "",
  actionsSlot = null,
  photoSrc = "",
  photoCaption = "MEMORIES IN THE MAKING",
  orbitCaption = "LET'S GET A LITTLE LOST.",
  artSlot = null,
  ticketSlot = null,
  compact = false,
  className = "",
}) {
  return (
    <section className={`tc-cover ${compact ? "is-compact" : ""} ${className}`.trim()}>
      <div className="tc-cover-top">
        <span className="tc-cover-kicker">
          <i className="tc-dot-pulse" aria-hidden="true" />
          <span>{topLabel}</span>
        </span>
        {statusPill && <span className="tc-status-pill">{statusPill}</span>}
      </div>

      <div className="tc-cover-body">
        <div className="tc-cover-copy">
          {eyebrow && (
            <div className="tc-eyebrow">
              {eyebrowIcon}
              <span>{eyebrow}</span>
            </div>
          )}

          <h1>
            {title}
            {titleDot && <span className="tc-title-dot">.</span>}
          </h1>

          {codeLine && <div className="tc-code-line">{codeLine}</div>}
          {subtitle && <p className="tc-subtitle">{subtitle}</p>}
          {actionsSlot && <div className="tc-cover-actions">{actionsSlot}</div>}
        </div>

        <div className="tc-cover-art" aria-hidden={!artSlot}>
          {artSlot ? (
            artSlot
          ) : (
            <div className="tc-vignette">
              <div className="tc-sun" />
              <div className="tc-orbit" />
              <div className="tc-stamp">
                <div className="tc-stamp-media">
                  {photoSrc ? (
                    <img src={photoSrc} alt="" loading="eager" />
                  ) : (
                    <div className="tc-stamp-fallback">
                      <Plane size={26} aria-hidden="true" />
                    </div>
                  )}
                </div>
                <span>{photoCaption}</span>
              </div>
              <Plane size={21} className="tc-plane" aria-hidden="true" />
              {orbitCaption && <div className="tc-orbit-caption">{orbitCaption}</div>}
            </div>
          )}
        </div>
      </div>

      {ticketSlot && <div className="tc-ticket">{ticketSlot}</div>}
    </section>
  );
}
