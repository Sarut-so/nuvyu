import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

const VALID_GEARS = new Set(["backpack", "crossbody", "suitcase"]);
const VALID_BODIES = new Set(["base-light", "base-medium", "base-deep"]);
const VALID_OUTFITS = new Set(["coat", "parka", "hoodie", "cardigan", "safari"]);
const VALID_HEADS = new Set(["wave", "bob-glasses", "cap", "bucket", "beanie", "hijab", "spiky", "bun"]);
const VALID_HANDHELDS = new Set(["camera", "coffee", "map", "passport", "book", "ticket", "corgi"]);

export function resolveAvatarLayers(rawLook) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };

  // 1. Body / Skin Tone (z-20)
  let body = "base-light";
  if (VALID_BODIES.has(look.body)) {
    body = look.body;
  } else if (look.skin === "#895137" || look.skin === "#6f3e26" || look.skin === "#9b5d3a") {
    body = "base-deep";
  } else if (look.skin === "#c88558" || look.skin === "#e3a882") {
    body = "base-medium";
  }

  // 2. Back Gear (z-10)
  const rawGear = look.gear || look.bagStyle || "backpack";
  const gear = rawGear === "none" ? "" : VALID_GEARS.has(rawGear) ? rawGear : "backpack";

  // 3. Outfit (z-30)
  const rawOutfit = look.outfit || look.outfitStyle || "coat";
  const outfit = VALID_OUTFITS.has(rawOutfit) ? rawOutfit : "coat";

  // 4. Head / Hair / Hat (z-40)
  let head = "wave";
  if (VALID_HEADS.has(look.head)) {
    head = look.head;
  } else if (look.hat && VALID_HEADS.has(look.hat)) {
    head = look.hat;
  } else if (look.hair === "bob" || look.accessory === "glasses") {
    head = "bob-glasses";
  } else if (VALID_HEADS.has(look.hair)) {
    head = look.hair;
  }

  // 5. Handheld / Foreground Item (z-50)
  let handheld = "";
  if (look.handheld === "none") {
    handheld = "";
  } else if (VALID_HANDHELDS.has(look.handheld)) {
    handheld = look.handheld;
  } else if (look.pet === "corgi") {
    handheld = "corgi";
  } else if (look.accessory === "camera") {
    handheld = "camera";
  }

  return { gear, body, outfit, head, handheld };
}

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  flip = false,
  className = "",
  ...rest
}) {
  const baseUrl = import.meta.env?.BASE_URL || "/";
  const { gear, body, outfit, head, handheld } = resolveAvatarLayers(rawLook);

  // Face-only circular crop (navbar badge & Trip Card crew circles)
  if (face) {
    return (
      <span
        {...rest}
        aria-hidden="true"
        className={`traveler-art traveler-art-face ${className}`.trim()}
        style={{
          position: "relative",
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
          src={`${baseUrl}assets/avatar/head/${head}.svg`}
          alt=""
          style={{
            position: "absolute",
            width: "250%",
            height: "auto",
            top: "-14%",
            left: "50%",
            transform: "translateX(-50%)",
            pointerEvents: "none",
          }}
        />
      </span>
    );
  }

  const layerStyle = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "contain",
    pointerEvents: "none",
    display: "block",
  };

  return (
    <div
      {...rest}
      aria-hidden="true"
      className={`traveler-art nv-avatar-stack ${walking ? "traveler-walking" : ""} ${flip ? "is-flipped" : ""} ${className}`.trim()}
      style={{
        position: "relative",
        aspectRatio: "160 / 250",
        display: "inline-block",
        transform: flip ? "scaleX(-1)" : undefined,
        ...(rest.style || {}),
      }}
    >
      {/* Layer 1 (Back): Gear / Backpack / Suitcase -> z-10 */}
      {gear && (
        <img
          src={`${baseUrl}assets/avatar/gear/${gear}.svg`}
          alt=""
          className="nv-layer nv-layer-gear"
          style={{ ...layerStyle, zIndex: 10 }}
        />
      )}

      {/* Layer 2: Base Body / Skin Tone / Boots -> z-20 */}
      <img
        src={`${baseUrl}assets/avatar/body/${body}.svg`}
        alt=""
        className="nv-layer nv-layer-body"
        style={{ ...layerStyle, zIndex: 20 }}
      />

      {/* Layer 3: Outfit / Coat / Parka / Hoodie -> z-30 */}
      {outfit && (
        <img
          src={`${baseUrl}assets/avatar/outfit/${outfit}.svg`}
          alt=""
          className="nv-layer nv-layer-outfit"
          style={{ ...layerStyle, zIndex: 30 }}
        />
      )}

      {/* Layer 4: Head / Hair / Hat -> z-40 */}
      {head && (
        <img
          src={`${baseUrl}assets/avatar/head/${head}.svg`}
          alt=""
          className="nv-layer nv-layer-head"
          style={{ ...layerStyle, zIndex: 40 }}
        />
      )}

      {/* Layer 5 (Front): Handheld Item / Camera / Map / Corgi -> z-50 */}
      {handheld && (
        <img
          src={`${baseUrl}assets/avatar/handheld/${handheld}.svg`}
          alt=""
          className="nv-layer nv-layer-handheld"
          style={{ ...layerStyle, zIndex: 50 }}
        />
      )}
    </div>
  );
}

// Live preview thumbnail directly referencing the actual /assets/avatar/ layer SVG!
export function WardrobeItemIcon({ partKey, value }) {
  const baseUrl = import.meta.env?.BASE_URL || "/";

  if (value === "none") {
    return (
      <svg viewBox="0 0 40 40" className="nvp-tile-svg" aria-hidden="true" stroke="#8a8175" strokeWidth="1.8">
        <circle cx="20" cy="20" r="10" fill="none" />
        <path d="M13 27L27 13" />
      </svg>
    );
  }

  let folder = "";
  let zoom = { width: "160%", top: "-20%" };
  if (partKey === "head") {
    folder = "head";
    zoom = { width: "220%", top: "4%" };
  } else if (partKey === "outfit") {
    folder = "outfit";
    zoom = { width: "185%", top: "-52%" };
  } else if (partKey === "gear") {
    folder = "gear";
    zoom = value === "suitcase" ? { width: "210%", top: "-92%", left: "12%" } : { width: "180%", top: "-46%" };
  } else if (partKey === "handheld") {
    folder = "handheld";
    zoom = value === "corgi"
      ? { width: "240%", top: "-148%", left: "8%" }
      : value === "camera"
        ? { width: "220%", top: "-78%" }
        : { width: "240%", top: "-100%", left: "78%" };
  } else if (partKey === "body") {
    folder = "body";
    zoom = { width: "145%", top: "-55%" };
  }

  if (folder) {
    return (
      <span
        className="nvp-layer-thumb"
        aria-hidden="true"
        style={{
          position: "relative",
          width: 42,
          height: 42,
          overflow: "hidden",
          display: "inline-block",
          borderRadius: 10,
          background: "#f7f3eb",
        }}
      >
        <img
          src={`${baseUrl}assets/avatar/${folder}/${value}.svg`}
          alt=""
          style={{
            position: "absolute",
            left: zoom.left || "50%",
            transform: "translateX(-50%)",
            width: zoom.width,
            top: zoom.top,
            height: "auto",
            pointerEvents: "none",
          }}
        />
      </span>
    );
  }

  return null;
}
