import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";
import AvatarHead, { AvatarHeadBack } from "./avatar/AvatarHead.jsx";
import AvatarOutfit from "./avatar/AvatarOutfit.jsx";
import AvatarGear, { AvatarGearBack } from "./avatar/AvatarGear.jsx";

const INK = "#222c32";

export const ILLUSTRATED_CHARACTERS = new Set([
  "coat-guide",
  "parka-cafe",
  "explorer-pack",
  "camp-nature",
  "cafe-tote",
  "culture-knit",
  "city-shopper",
  "hoodie-backpacker",
]);

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  pose: poseProp,
  flip = false,
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };
  const charId = look.character || "coat-guide";
  const baseUrl = import.meta.env?.BASE_URL || "/";

  // Mode A: Hand-drawn editorial illustrated preset (from avatar-concept.jpg)
  if (ILLUSTRATED_CHARACTERS.has(charId)) {
    const imgSrc = `${baseUrl}images/travelers/${charId}.png`;
    if (face) {
      return (
        <span
          {...rest}
          aria-hidden="true"
          className={`traveler-art traveler-art-face ${className}`.trim()}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            borderRadius: "50%",
            width: "100%",
            height: "100%",
            background: "#f7f3eb",
            ...(rest.style || {}),
          }}
        >
          <img
            src={imgSrc}
            alt=""
            style={{
              width: "185%",
              height: "185%",
              objectFit: "cover",
              objectPosition: "50% 6%",
              transform: "translateY(26%)",
              pointerEvents: "none",
            }}
          />
        </span>
      );
    }

    return (
      <span
        {...rest}
        aria-hidden="true"
        className={`traveler-art traveler-art-illustrated ${walking ? "traveler-walking" : ""} ${flip ? "is-flipped" : ""} ${className}`.trim()}
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "flex-end",
          justifyContent: "center",
          lineHeight: 0,
          ...(rest.style || {}),
        }}
      >
        <img
          src={imgSrc}
          alt=""
          className="traveler-illustrated-img"
          style={{
            height: "100%",
            width: "auto",
            maxWidth: "100%",
            objectFit: "contain",
            display: "block",
            transform: flip ? "scaleX(-1)" : undefined,
            pointerEvents: "none",
          }}
        />
        {look.pet === "corgi" && (
          <img
            src={`${baseUrl}images/travelers/pet-corgi.png`}
            alt=""
            className="traveler-illustrated-pet"
            style={{
              height: "36%",
              width: "auto",
              marginLeft: "-12px",
              marginBottom: "2px",
              objectFit: "contain",
              display: "block",
              pointerEvents: "none",
            }}
          />
        )}
      </span>
    );
  }

  // Mode B: Modular Layered SVG Renderer (Base Body/Outfit -> Head/Hair -> Gear -> Handheld/Pet)
  const activePose = face ? "default" : (poseProp || look.pose || "stride");
  const bagStyle = look.bagStyle || "backpack";
  const pet = look.pet || "none";
  const hasSideExtra = !face && (bagStyle === "suitcase" || pet !== "none");
  const viewBox = face
    ? "34 10 72 72"
    : hasSideExtra
      ? "0 0 162 248"
      : "10 0 120 248";

  return (
    <svg
      {...rest}
      viewBox={viewBox}
      aria-hidden="true"
      className={`traveler-art traveler-art-modular ${walking ? "traveler-walking" : ""} ${activePose !== "default" ? `traveler-pose-${activePose}` : ""} ${className}`.trim()}
      style={{
        ...(rest.style || {}),
        transform: flip ? "scaleX(-1)" : rest.style?.transform,
      }}
    >
      {/* Subtle Background Aura Decorations */}
      {!face && look.aura === "sakura" && (
        <g opacity="0.88" aria-hidden="true">
          <ellipse cx="22" cy="48" rx="5" ry="2.6" transform="rotate(-24 22 48)" fill="#f7a8b8" />
          <ellipse cx="118" cy="64" rx="4.5" ry="2.4" transform="rotate(26 118 64)" fill="#f48fa6" />
          <ellipse cx="25" cy="186" rx="4" ry="2.2" transform="rotate(18 25 186)" fill="#f9bfd0" />
          <ellipse cx="114" cy="176" rx="3.8" ry="2.1" transform="rotate(-16 114 176)" fill="#f7a8b8" />
        </g>
      )}
      {!face && look.aura === "snow" && (
        <g fill="#ffffff" stroke="#93c5fd" strokeWidth="1" opacity="0.92" aria-hidden="true">
          <circle cx="22" cy="44" r="3.2" />
          <circle cx="118" cy="54" r="2.8" />
          <circle cx="24" cy="128" r="2.4" />
          <circle cx="116" cy="166" r="3" />
          <circle cx="34" cy="26" r="2" />
        </g>
      )}
      {!face && look.aura === "aurora" && (
        <g fill="none" strokeLinecap="round" opacity="0.58" aria-hidden="true">
          <path d="M16 32q28-14 54-5t52-5" stroke="#45d3b5" strokeWidth="3.8" />
          <path d="M20 44q26-10 50-3t46-3" stroke="#7c8cff" strokeWidth="2.6" />
          <circle cx="116" cy="34" r="2.4" fill="#99f6e4" />
          <circle cx="24" cy="58" r="2" fill="#c4b5fd" />
        </g>
      )}
      {!face && look.aura === "gold" && (
        <g aria-hidden="true">
          <path d="M24 38l2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2z" fill="#f5b841" />
          <path d="M116 52l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#e86f3a" />
          <circle cx="114" cy="176" r="2.6" fill="#f7c85c" opacity="0.9" />
          <circle cx="26" cy="172" r="2.2" fill="#f5b841" opacity="0.85" />
        </g>
      )}

      {/* Ground Shadow */}
      {!face && (
        <ellipse
          cx={hasSideExtra ? 84 : 70}
          cy="238"
          rx={hasSideExtra ? 56 : 36}
          ry="6"
          fill={INK}
          opacity=".14"
        />
      )}

      {/* Layer 1: Back Gear (Backpack / Suitcase) */}
      {!face && <AvatarGearBack look={look} />}

      {/* Layer 2: Back Hair */}
      <AvatarHeadBack look={look} />

      {/* Layer 3: Base Body + Tailored Outfit */}
      {!face && <AvatarOutfit look={look} pose={activePose} />}

      {/* Layer 4: Front Gear, Handheld Item & Travel Pet */}
      {!face && <AvatarGear look={look} pose={activePose} />}

      {/* Layer 5: Head, Face, Hair, Eyewear & Hats */}
      <AvatarHead look={look} />
    </svg>
  );
}

// Crisp miniature editorial icons for each wardrobe option tile
export function WardrobeItemIcon({ partKey, value, color = "#E86F3A" }) {
  const baseUrl = import.meta.env?.BASE_URL || "/";
  if (partKey === "character" && ILLUSTRATED_CHARACTERS.has(value)) {
    return (
      <img
        src={`${baseUrl}images/travelers/${value}.png`}
        alt=""
        className="nvp-tile-img"
        style={{ width: 42, height: 52, objectFit: "contain", display: "block" }}
      />
    );
  }
  if (partKey === "pet" && value === "corgi") {
    return (
      <img
        src={`${baseUrl}images/travelers/pet-corgi.png`}
        alt=""
        className="nvp-tile-img"
        style={{ width: 38, height: 38, objectFit: "contain", display: "block" }}
      />
    );
  }
  if (typeof value === "string" && value.startsWith("#")) {
    return (
      <span
        className="nvp-tile-swatch"
        style={{ background: value }}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg viewBox="0 0 40 40" className="nvp-tile-svg" aria-hidden="true" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {partKey === "outfitStyle" && value === "coat" && (
        <g>
          <path d="M11 8l9-3 9 3 4 24H7z" fill={color} />
          <rect x="16" y="7" width="8" height="25" fill="#f7f3eb" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "parka" && (
        <g>
          <path d="M10 9l10-3 10 3 3 23H7z" fill="#1a2e35" />
          <path d="M13 8q7 6 14 0" fill="#8f5438" />
          <path d="M20 12v20" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "hoodie" && (
        <g>
          <path d="M10 10l10-3 10 3 3 22H7z" fill="#1a2e35" />
          <path d="M14 9q6 5 12 0" fill={color} />
          <path d="M14 23h12l2 6H12z" fill={INK} opacity=".15" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "cardigan" && (
        <g>
          <path d="M10 9l10-3 10 3 3 23H7z" fill={color} />
          <path d="M15 7l5 11 5-11z" fill="#f7f3eb" />
          <path d="M10 21h20" stroke="#f7f3eb" strokeDasharray="3 2" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "safari" && (
        <g>
          <path d="M10 9h20l2 23H8z" fill="#657c65" />
          <rect x="12" y="14" width="6" height="6" fill="#f2e4cc" />
          <rect x="22" y="14" width="6" height="6" fill="#f2e4cc" />
        </g>
      )}
      {partKey === "bagStyle" && value === "backpack" && (
        <g>
          <rect x="10" y="9" width="20" height="24" rx="6" fill="#1a2e35" />
          <path d="M12 10q8-5 16 0v7H12z" fill={color} />
          <rect x="13" y="21" width="14" height="8" rx="3" fill={color} />
        </g>
      )}
      {partKey === "bagStyle" && value === "crossbody" && (
        <g>
          <path d="M10 17c0-10 20-10 20 0" fill="none" strokeWidth="2" />
          <rect x="8" y="17" width="24" height="15" rx="4" fill={color} />
          <path d="M8 22h24" />
        </g>
      )}
      {partKey === "bagStyle" && value === "suitcase" && (
        <g>
          <path d="M16 10V5h8v5" fill="none" />
          <rect x="11" y="10" width="18" height="23" rx="4" fill={color} />
          <circle cx="15" cy="35" r="2" fill={INK} />
          <circle cx="25" cy="35" r="2" fill={INK} />
        </g>
      )}
      {partKey === "handheld" && value === "coffee" && (
        <g>
          <path d="M13 13h14l-2 19H15z" fill="#fffaf0" />
          <path d="M14 19h12l-.8 7H14.8z" fill="#e86f3a" />
          <rect x="11" y="9" width="18" height="4" rx="1.5" fill="#e7ded0" />
        </g>
      )}
      {partKey === "handheld" && value === "map" && (
        <g>
          <path d="M7 11l9-3 8 3 9-3v20l-9 3-8-3-9 3z" fill="#f7f3eb" />
          <path d="M16 8v20M24 11v20" />
          <path d="M10 19q8 5 18-2" fill="none" stroke="#e86f3a" strokeWidth="2" />
        </g>
      )}
      {partKey === "handheld" && value === "passport" && (
        <g>
          <rect x="11" y="7" width="18" height="26" rx="3" fill="#1a2e35" />
          <circle cx="20" cy="18" r="4.5" fill="none" stroke="#e8c888" />
          <path d="M15 27h10" stroke="#e8c888" />
        </g>
      )}
      {partKey === "handheld" && value === "book" && (
        <g>
          <path d="M7 10l13 3v18L7 28z" fill="#1a2e35" />
          <path d="M33 10l-13 3v18l13-3z" fill="#f7f3eb" />
        </g>
      )}
      {partKey === "handheld" && value === "shopping" && (
        <g>
          <path d="M12 13c0-4 8-4 8 0" fill="none" />
          <rect x="8" y="13" width="16" height="19" rx="2" fill="#f2e4cc" />
          <rect x="17" y="16" width="15" height="16" rx="2" fill="#e86f3a" />
        </g>
      )}
      {partKey === "handheld" && value === "ticket" && (
        <g>
          <rect x="6" y="13" width="28" height="14" rx="2.5" fill="#fffaf0" />
          <path d="M24 13v14" strokeDasharray="2 2" />
          <path d="M10 18h10M10 22h7" stroke="#e86f3a" />
        </g>
      )}
      {partKey === "hat" && value === "cap" && (
        <g>
          <path d="M8 24c2-10 8-14 14-14s11 4 12 14z" fill="#f2e4cc" />
          <path d="M7 24h27l3 4H7z" fill="#1a2e35" />
        </g>
      )}
      {partKey === "hat" && value === "bucket" && (
        <g>
          <path d="M12 12h16l2 11H10z" fill={color} />
          <path d="M5 26q15 5 30 0l-3-3H8z" fill={color} />
        </g>
      )}
      {partKey === "hat" && value === "beanie" && (
        <g>
          <circle cx="20" cy="9" r="3.5" fill="#f7f3eb" />
          <path d="M10 25c1-9 5-14 10-14s9 5 10 14z" fill={color} />
          <rect x="8" y="23" width="24" height="6" rx="3" fill={color} />
        </g>
      )}
      {partKey === "hat" && value === "sunhat" && (
        <g>
          <path d="M12 13h16l2 10H10z" fill="#e6c88c" />
          <ellipse cx="20" cy="25" rx="16" ry="4.5" fill="#e6c88c" />
        </g>
      )}
      {partKey === "hat" && value === "hijab" && (
        <g>
          <path d="M10 22c0-10 5-14 10-14s10 4 10 14c0 7-3 11-5 12H15c-2-1-5-5-5-12z" fill="#1a2e35" />
          <circle cx="20" cy="19" r="5.5" fill="#f4c5a4" />
        </g>
      )}
      {partKey === "hat" && value === "beret" && (
        <path d="M7 24c2-9 10-12 18-10 6 2 10 5 10 10-8 2-20 2-28 0z" fill={color} />
      )}
      {partKey === "hat" && value === "crown" && (
        <path d="M8 28l3-14 6 6 3-9 3 9 6-6 3 14z" fill="#f5b841" />
      )}
      {partKey === "pet" && value === "cat" && (
        <g>
          <path d="M11 15 L9 7 L16 12 Z M29 15 L31 7 L24 12 Z" fill="#e49b57" />
          <circle cx="20" cy="22" r="9.5" fill="#e49b57" />
          <circle cx="16.5" cy="20.5" r="1.4" fill={INK} stroke="none" />
          <circle cx="23.5" cy="20.5" r="1.4" fill={INK} stroke="none" />
          <path d="M18.5 24l1.5 1.5 1.5-1.5" fill="none" />
        </g>
      )}
      {partKey === "accessory" && value === "glasses" && (
        <g fill="none">
          <circle cx="13" cy="20" r="6" />
          <circle cx="27" cy="20" r="6" />
          <path d="M19 20h2" />
        </g>
      )}
      {partKey === "accessory" && value === "sunglasses" && (
        <g>
          <rect x="6" y="15" width="12" height="9" rx="3" fill="#1a2e35" />
          <rect x="22" y="15" width="12" height="9" rx="3" fill="#1a2e35" />
          <path d="M18 19h4" />
        </g>
      )}
      {partKey === "accessory" && value === "camera" && (
        <g>
          <rect x="8" y="13" width="24" height="16" rx="3" fill="#1a2e35" />
          <rect x="14" y="10" width="8" height="3" rx="1" fill="#d6d3cb" />
          <circle cx="20" cy="21" r="5" fill="#111827" stroke="#f8fafc" />
        </g>
      )}
      {partKey === "accessory" && value === "scarf" && (
        <g>
          <path d="M9 14q11 5 22 0v6q-11 5-22 0z" fill="#d9a566" />
          <path d="M22 18l3 14h6l-3-14z" fill="#c78d4b" />
        </g>
      )}
      {partKey === "accessory" && value === "headphones" && (
        <g>
          <path d="M10 23c0-10 20-10 20 0" fill="none" strokeWidth="2.4" />
          <rect x="6" y="21" width="6" height="11" rx="3" fill="#e86f3a" />
          <rect x="28" y="21" width="6" height="11" rx="3" fill="#e86f3a" />
        </g>
      )}
      {partKey === "accessory" && value === "earrings" && (
        <g fill="none" stroke="#e5a93c" strokeWidth="2.4">
          <circle cx="14" cy="21" r="5.5" />
          <circle cx="26" cy="21" r="5.5" />
        </g>
      )}
      {value === "none" && (
        <g stroke="#8a8175">
          <circle cx="20" cy="20" r="10" fill="none" />
          <path d="M13 27L27 13" />
        </g>
      )}
      {(partKey === "hair" || partKey === "pose" || partKey === "aura" || partKey === "character") && value !== "none" && (
        <g>
          <circle cx="20" cy="20" r="11" fill="#f7f3eb" />
          {partKey === "hair" && (
            <path d="M11 19c1-8 5-11 9-11s8 3 9 11c-4-3-8-3-18 0z" fill="#3a2c26" />
          )}
          {partKey === "pose" && (
            <path d="M20 12v10M20 16l6-4M20 16l-5 4M20 22l-4 7M20 22l5 6" fill="none" stroke="#e86f3a" strokeWidth="2.2" />
          )}
          {partKey === "aura" && (
            <path d="M20 10l2.5 7 7.5 2.5-7.5 2.5-2.5 7-2.5-7-7.5-2.5 7.5-2.5z" fill="#f5b841" />
          )}
          {partKey === "character" && (
            <path d="M14 26c1-5 11-5 12 0M20 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" fill="none" stroke="#e86f3a" strokeWidth="2" />
          )}
        </g>
      )}
    </svg>
  );
}
