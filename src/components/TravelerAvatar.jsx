import React, { useEffect, useState } from "react";
import { getInitialFromName, getPaletteById } from "../data/travelerRpg.js";

/**
 * Minimal Editorial Avatar (Airbnb / Kinfolk Boutique Travel Club style).
 * Renders either the user's real profile photo (uploaded or Google/LINE OAuth)
 * or a crisp circular editorial monogram with a curated color ring.
 */
export default function TravelerAvatar({
  look = {},
  name = "",
  nickname = "",
  photoUrl = "",
  size,
  ring = true,
  className = "",
  style = {},
}) {
  const resolvedPhoto = String(photoUrl || look?.photoDataUrl || "").trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedPhoto]);

  const palette = getPaletteById(look?.avatarPalette);
  const displayName = String(nickname || name || "").trim();
  const initial = String(look?.monogram || "").trim()
    ? String(look.monogram).trim().slice(0, 2).toUpperCase()
    : getInitialFromName(displayName, "N");

  const sizeStyle = size
    ? {
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(Number(size) * 0.4)),
      }
    : {};

  const showPhoto = Boolean(resolvedPhoto && !imgFailed);

  return (
    <span
      className={`nv-editorial-avatar ${ring ? "is-ringed" : ""} ${className}`.trim()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        borderRadius: "999px",
        overflow: "hidden",
        flexShrink: 0,
        userSelect: "none",
        background: showPhoto ? "#f3ede2" : palette.bg,
        color: palette.text,
        border: ring ? `2px solid ${palette.ring}` : "none",
        fontFamily: "var(--font-display, 'Plus Jakarta Sans', 'Noto Sans Thai', sans-serif)",
        fontWeight: 700,
        letterSpacing: "-0.02em",
        lineHeight: 1,
        boxSizing: "border-box",
        ...sizeStyle,
        ...style,
      }}
      aria-hidden="true"
    >
      {showPhoto ? (
        <img
          src={resolvedPhoto}
          alt={displayName || "Traveler"}
          onError={() => setImgFailed(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
}

/**
 * Overlapping Minimal Member Bubbles for Trip Cards & Trip Detail Covers.
 */
export function MemberBubbles({
  members = [],
  overflow = 0,
  size = 28,
  borderColor = "#142b35",
  className = "",
}) {
  return (
    <span
      className={`nv-member-bubbles ${className}`.trim()}
      style={{
        display: "inline-flex",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      {members.map((mb, idx) => (
        <span
          key={mb.id || idx}
          title={mb.name || ""}
          style={{
            width: size,
            height: size,
            borderRadius: "999px",
            overflow: "hidden",
            border: `2px solid ${borderColor}`,
            marginLeft: idx === 0 ? 0 : -Math.round(size * 0.28),
            zIndex: 10 - idx,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            boxSizing: "border-box",
            boxShadow: "0 1px 4px rgba(20, 43, 53, 0.18)",
          }}
        >
          <TravelerAvatar
            look={mb.look}
            name={mb.name}
            ring={false}
            style={{ fontSize: Math.max(10, Math.round(size * 0.42)) }}
          />
        </span>
      ))}
      {overflow > 0 && (
        <span
          style={{
            marginLeft: 5,
            fontSize: Math.max(11, Math.round(size * 0.4)),
            fontWeight: 700,
            color: "#e86f3a",
          }}
        >
          +{overflow}
        </span>
      )}
    </span>
  );
}

/**
 * Legacy no-op export kept only to prevent import errors if referenced externally.
 */
export function WardrobeItemIcon() {
  return null;
}
