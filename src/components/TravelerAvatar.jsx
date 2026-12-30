import React, { useEffect, useState } from "react";
import { getInitialFromName, getPaletteById } from "../data/travelerRpg.js";
import PresetAvatarIcon, { PRESET_ICON_MAP } from "./PresetAvatarIcons.jsx";

/**
 * Minimal Editorial Avatar (Airbnb / Kinfolk Boutique Travel Club style).
 * Supports 3 modes:
 * 1. "monogram" — crisp circular initial with curated background & ring
 * 2. "preset"   — clean minimal vector SVG icon (Animals / World Landmarks) on customizable circle background
 * 3. "photo"    — real profile photo (uploaded or Google/LINE OAuth)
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
  const resolvedPhoto = String(look?.photoDataUrl || photoUrl || "").trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedPhoto]);

  const palette = getPaletteById(look?.avatarPalette);
  const displayName = String(nickname || name || "").trim();
  const initial = String(look?.monogram || "").trim()
    ? String(look.monogram).trim().slice(0, 2).toUpperCase()
    : getInitialFromName(displayName, "N");

  const hasValidPreset = Boolean(look?.presetIcon && PRESET_ICON_MAP[look.presetIcon]);

  // Determine effective render mode
  let effectiveMode = look?.avatarMode;
  if (!["monogram", "preset", "photo"].includes(effectiveMode)) {
    if (hasValidPreset) effectiveMode = "preset";
    else if (resolvedPhoto && !imgFailed) effectiveMode = "photo";
    else effectiveMode = "monogram";
  }

  const showPhoto = effectiveMode === "photo" && Boolean(resolvedPhoto && !imgFailed);
  const showPreset = effectiveMode === "preset" && hasValidPreset;

  const sizeStyle = size
    ? {
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(Number(size) * 0.4)),
      }
    : {};

  return (
    <span
      className={`nv-editorial-avatar ${ring ? "is-ringed" : ""} is-mode-${
        showPhoto ? "photo" : showPreset ? "preset" : "monogram"
      } ${className}`.trim()}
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
      ) : showPreset ? (
        <PresetAvatarIcon id={look.presetIcon} />
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
}

/**
 * Interactive Avatar Stack for Trip Cards & Trip Detail Covers.
 * - Hover / press expands overlapping circles slightly apart
 * - Shows floating editorial tooltip with Full Name & Role (e.g. "Sarut · Planner")
 * - Renders emerald Online Status Dot at bottom-right when member.online is true
 */
export function MemberBubbles({
  members = [],
  overflow = 0,
  size = 28,
  borderColor = "#142b35",
  className = "",
}) {
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const overlapPx = -Math.round(size * 0.28);

  return (
    <span
      className={`nv-member-bubbles ${expanded ? "is-expanded" : ""} ${className}`.trim()}
      style={{
        "--nv-bubble-overlap": `${overlapPx}px`,
        "--nv-bubble-size": `${size}px`,
        "--nv-bubble-border": borderColor,
      }}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => {
        setExpanded(false);
        setActiveId(null);
      }}
      onTouchStart={() => setExpanded(true)}
    >
      {members.map((mb, idx) => {
        const key = mb.id || String(idx);
        const roleText = mb.role ? ` · ${mb.role}` : "";
        const tooltipText = `${mb.name || "Traveler"}${roleText}`;
        const isActive = activeId === key;

        return (
          <span
            key={key}
            className={`nv-member-bubble-item ${isActive ? "is-active" : ""}`}
            style={{ zIndex: isActive ? 30 : 10 - idx }}
            tabIndex={0}
            aria-label={tooltipText}
            onMouseEnter={() => setActiveId(key)}
            onMouseLeave={() => setActiveId((prev) => (prev === key ? null : prev))}
            onFocus={() => {
              setExpanded(true);
              setActiveId(key);
            }}
            onBlur={() => setActiveId((prev) => (prev === key ? null : prev))}
            onClick={(e) => {
              // On touch screens let first tap toggle tooltip without breaking link navigation unnecessarily
              if (e.pointerType === "touch") {
                setActiveId((prev) => (prev === key ? null : key));
              }
            }}
          >
            <span
              className="nv-member-bubble-circle"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: size,
                height: size,
                borderRadius: "999px",
                overflow: "hidden",
                flexShrink: 0,
                boxSizing: "border-box",
                border: `2px solid ${borderColor}`,
              }}
            >
              <TravelerAvatar
                look={mb.look}
                name={mb.name}
                size={size}
                ring={false}
                style={{ fontSize: Math.max(10, Math.round(size * 0.42)) }}
              />
            </span>

            {mb.online && (
              <span
                className="nv-online-dot"
                style={{ borderColor }}
                title="Online"
                aria-hidden="true"
              />
            )}

            <span className="nv-bubble-tooltip" role="tooltip">
              <strong>{mb.name || "Traveler"}</strong>
              {mb.role && <span className="nv-bubble-role"> · {mb.role}</span>}
              {mb.online && <span className="nv-bubble-online-pill">●</span>}
            </span>
          </span>
        );
      })}

      {overflow > 0 && (
        <span
          className="nv-member-overflow"
          style={{
            marginLeft: 6,
            fontSize: Math.max(11, Math.round(size * 0.4)),
            fontWeight: 700,
            color: "#E06D3B",
          }}
        >
          +{overflow}
        </span>
      )}
    </span>
  );
}

/**
 * Legacy no-op export kept only for compatibility.
 */
export function WardrobeItemIcon() {
  return null;
}
