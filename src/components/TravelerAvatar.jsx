import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

// Tall 1:4.2 Japanese editorial travel illustration style (matches Nuvyu reference sheets:
// clean warm dark-ink outlines, tall slender proportions, tailored coats/parkas/vests,
// expressive hands holding props, sticker suitcase, and 4-legged travel companions).
const INK = "#222c32";
const SHADE = "#a4523b";
const PANTS = "#2d4049";
const PANTS_ALT = "#3a4d55";
const KHAKI = "#8f7a58";
const SHOE = "#8c4a2e";

const ILLUSTRATED_CHARACTERS = new Set([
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
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };
  const charId = look.character || "coat-guide";
  const baseUrl = import.meta.env?.BASE_URL || "/";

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
            background: "#f6eedf",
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
        className={`traveler-art traveler-art-illustrated ${walking ? "traveler-walking" : ""} ${className}`.trim()}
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

  const hairFill = look.hairColor || "#3d2d25";
  const activePose = face ? "default" : (poseProp || look.pose || "stride");
  const outfit = look.outfitStyle || "coat";
  const bagStyle = look.bagStyle || "backpack";
  const handheld = look.handheld || "none";
  const pet = look.pet || "none";

  const hasSideExtra = !face && (bagStyle === "suitcase" || pet !== "none");
  const viewBox = face
    ? "34 10 72 72"
    : hasSideExtra
      ? "0 0 162 248"
      : "10 0 120 248";

  const pantsFill = outfit === "safari" ? KHAKI : PANTS;
  const pantsShade = outfit === "safari" ? "#776447" : PANTS_ALT;

  return (
    <svg
      {...rest}
      viewBox={viewBox}
      aria-hidden="true"
      className={`traveler-art ${walking ? "traveler-walking" : ""} ${activePose !== "default" ? `traveler-pose-${activePose}` : ""} ${className}`.trim()}
    >
      {/* Subtle Background Aura Decorations (full-body mode) */}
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
          <path d="M116 52l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#f37549" />
          <circle cx="114" cy="176" r="2.6" fill="#f7c85c" opacity="0.9" />
          <circle cx="26" cy="172" r="2.2" fill="#f5b841" opacity="0.85" />
        </g>
      )}

      {/* Soft editorial ground shadow */}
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

      {/* Rolling Suitcase with Travel Stickers standing beside traveler */}
      {!face && bagStyle === "suitcase" && (
        <g transform="translate(114, 152)" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 0v-24h14v24" fill="none" strokeWidth="2.4" />
          <rect x="4" y="0" width="30" height="74" rx="7" fill={look.bag} />
          <path d="M12 10v54M26 10v54" stroke={INK} strokeOpacity=".22" strokeWidth="1.6" />
          {/* Travel stickers */}
          <rect x="8" y="14" width="10" height="7" rx="1.5" fill="#f6e7cb" strokeWidth="1.2" transform="rotate(-10 13 17)" />
          <circle cx="25" cy="36" r="5" fill="#3a6b5c" strokeWidth="1.2" />
          <rect x="9" y="48" width="12" height="7" rx="1.5" fill="#f5b841" strokeWidth="1.2" transform="rotate(8 15 51)" />
          <circle cx="11" cy="78" r="3.6" fill={INK} />
          <circle cx="27" cy="78" r="3.6" fill={INK} />
        </g>
      )}

      <g className="traveler-character" strokeLinejoin="round" strokeLinecap="round">
        {/* Back hair silhouettes */}
        {look.hair === "bob" && (
          <path
            d="M44 46c-1-19 10-30 26-30s27 11 26 30l4 24c-5 4-11 5-16 2l-2-12H58l-2 12c-5 3-11 2-16-2z"
            fill={hairFill}
            stroke={INK}
            strokeWidth="2.1"
          />
        )}
        {look.hair === "long" && (
          <path
            d="M43 44c-1-19 10-29 27-29s28 10 27 29l5 56c-6 5-13 5-18 1l-2-28H58l-2 28c-5 4-12 4-18-1z"
            fill={hairFill}
            stroke={INK}
            strokeWidth="2.1"
          />
        )}
        {look.hair === "ponytail" && (
          <g stroke={INK} strokeWidth="2.1">
            <path d="M89 34c13 2 18 16 14 34-3 9-8 13-13 11 4-9 3-20-3-29z" fill={hairFill} />
            <circle cx="90" cy="35" r="3.8" fill="#d27447" />
          </g>
        )}
        {look.hair === "curly" && (
          <g fill={hairFill} stroke={INK} strokeWidth="2">
            <circle cx="46" cy="38" r="10.5" />
            <circle cx="94" cy="38" r="10.5" />
            <circle cx="53" cy="24" r="10.5" />
            <circle cx="87" cy="24" r="10.5" />
            <circle cx="70" cy="20" r="11.5" />
            <circle cx="43" cy="51" r="8.5" />
            <circle cx="97" cy="51" r="8.5" />
          </g>
        )}
        {look.hair === "bun" && (
          <circle cx="70" cy="14" r="9.5" fill={hairFill} stroke={INK} strokeWidth="2.1" />
        )}

        {/* Full-body tall editorial outfit */}
        {!face && (
          <>
            {/* Hiking / Travel Backpack peeking behind shoulders */}
            {bagStyle === "backpack" && (
              <g stroke={INK} strokeWidth="2.1">
                <rect x="33" y="82" width="74" height="66" rx="16" fill={look.bag} />
                {/* Sleeping roll / top flap */}
                <rect x="41" y="72" width="58" height="14" rx="7" fill="#4f6c62" />
                <path d="M52 72v14M88 72v14" stroke={INK} strokeWidth="1.8" />
                {/* Side pockets */}
                <rect x="31" y="114" width="12" height="26" rx="5" fill={look.bag} />
                <rect x="97" y="114" width="12" height="26" rx="5" fill={look.bag} />
              </g>
            )}

            {/* Tall Slender Trousers & Boots / Sneakers */}
            {activePose === "stride" ? (
              <g stroke={INK} strokeWidth="2.1">
                {/* Front stepping leg */}
                <path d="M54 162 L44 222 L59 224 L68 164 Z" fill={pantsFill} />
                {/* Back trailing leg */}
                <path d="M72 162 L85 220 L99 216 L86 160 Z" fill={pantsShade} />
                {/* Cuffs */}
                <path d="M44 217 L59 219 M84 215 L98 211" stroke={INK} strokeWidth="1.8" />
                {/* Editorial boots */}
                <path d="M40 221h19l2 8c0 3-2 5-6 5H36c-4 0-6-2-6-5 0-4 4-8 10-8z" fill={SHOE} />
                <path d="M84 216l17-5c5-1 9 1 10 5 1 3-1 6-5 7l-17 5c-3 1-5-1-6-3z" fill={SHOE} />
                <path d="M31 232h29M86 226l23-7" stroke="#f6ead4" strokeWidth="2" />
              </g>
            ) : activePose === "peace" || activePose === "camera" ? (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M54 162 L48 224 L63 224 L67 162 Z" fill={pantsFill} />
                <path d="M73 162 L77 224 L92 224 L86 162 Z" fill={pantsShade} />
                <path d="M48 218h15M77 218h15" stroke={INK} strokeWidth="1.8" />
                <path d="M44 222h19v8c0 2.5-2 4-5 4H40c-4 0-6-2-6-5 0-4 4-7 10-7z" fill={SHOE} />
                <path d="M77 222h19c6 0 10 3 10 7 0 3-2 5-6 5H82c-3 0-5-1.5-5-4z" fill={SHOE} />
                <path d="M35 232h27M78 232h27" stroke="#f6ead4" strokeWidth="2" />
              </g>
            ) : activePose === "wave" ? (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M55 162 L52 224 L66 224 L68 162 Z" fill={pantsFill} />
                <path d="M72 162 L81 222 L95 219 L85 160 Z" fill={pantsShade} />
                <path d="M48 222h18v8c0 2.5-2 4-5 4H44c-4 0-6-2-6-5 0-4 4-7 10-7z" fill={SHOE} />
                <path d="M80 219l17-3c5-.8 9 2 9.5 5.5.4 3-1.4 5.5-5.5 6.2l-16 2.6c-3 .5-5-1-5.4-3.3z" fill={SHOE} />
                <path d="M39 232h26M82 228l22-3.5" stroke="#f6ead4" strokeWidth="2" />
              </g>
            ) : (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M54 162 L52 224 L66 224 L68 162 Z" fill={pantsFill} />
                <path d="M72 162 L74 224 L88 224 L86 162 Z" fill={pantsShade} />
                <path d="M48 222h18v8c0 2.5-2 4-5 4H44c-4 0-6-2-6-5 0-4 4-7 10-7z" fill={SHOE} />
                <path d="M74 222h18c6 0 10 3 10 7 0 3-2 5-6 5H79c-3 0-5-1.5-5-4z" fill={SHOE} />
                <path d="M39 232h26M75 232h26" stroke="#f6ead4" strokeWidth="2" />
              </g>
            )}

            {/* Back/Side Coat Sleeves per pose (tall editorial arms with elbows & cuffs) */}
            {activePose === "stride" && (
              <g stroke={INK} strokeWidth="2.1">
                {/* Left arm bent up holding strap / prop */}
                <path d="M46 92 C31 102 27 124 34 139 C38 145 47 144 51 136 L54 116 Z" fill={look.top} />
                <circle cx="44" cy="137" r="5.8" fill={look.skin} />
                {/* Right arm raised/pointing forward with cool gesture */}
                <path d="M94 92 C108 100 116 115 119 102 C121 96 115 92 109 96 L96 114 Z" fill={look.top} />
                <circle cx="116" cy="96" r="5.6" fill={look.skin} />
                <path d="M117 91 L120 82" stroke={look.skin} strokeWidth="3.4" />
                <path d="M117 91 L120 82" stroke={INK} strokeWidth="1.4" opacity=".6" />
              </g>
            )}
            {activePose === "peace" && (
              <g stroke={INK} strokeWidth="2.1">
                {/* Left arm akimbo on hip */}
                <path d="M46 92 C28 104 26 126 36 140 C41 146 49 144 52 138 L47 124 C42 121 42 114 49 109 Z" fill={look.top} />
                <circle cx="48" cy="138" r="5.5" fill={look.skin} />
                {/* Right arm bent up flashing V peace sign */}
                <path d="M94 94 C109 92 119 82 121 67 C122 61 117 57 112 58 C108 59 106 64 105 70 C103 78 99 82 92 84 Z" fill={look.top} />
                <circle cx="115" cy="59" r="5.8" fill={look.skin} />
                <path d="M112 54 L108 42 M117 54 L122 42" stroke={look.skin} strokeWidth="3.4" />
                <path d="M112 54 L108 42 M117 54 L122 42" stroke={INK} strokeWidth="1.4" opacity=".6" />
              </g>
            )}
            {activePose === "wave" && (
              <g stroke={INK} strokeWidth="2.1">
                {/* Left arm relaxed at side / pocket */}
                <path d="M46 92 C33 106 30 132 36 148 C39 153 46 153 49 147 L52 116 Z" fill={look.top} />
                <circle cx="41" cy="149" r="5.5" fill={look.skin} />
                {/* Right arm raised high waving */}
                <path d="M93 92 C108 84 120 70 124 52 C125 46 121 42 116 43 C112 44 109 49 107 56 C104 68 98 76 91 81 Z" fill={look.top} />
                <circle cx="119" cy="44" r="6" fill={look.skin} />
                <path d="M128 34q5 5 2 12 M133 37q4 4 2 9" fill="none" stroke="#d27447" strokeWidth="2" />
              </g>
            )}
            {activePose === "camera" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M46 92 C31 102 29 121 38 130 C43 135 51 134 57 128 L55 117 C49 118 46 114 48 108 Z" fill={look.top} />
                <path d="M94 92 C109 102 111 121 102 130 C97 135 89 134 83 128 L85 117 C91 118 94 114 92 108 Z" fill={look.top} />
              </g>
            )}
            {activePose === "default" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M46 92 C33 106 30 134 36 152 C39 157 46 156 49 150 L53 116 Z" fill={look.top} />
                <circle cx="41" cy="153" r="5.5" fill={look.skin} />
                <path d="M94 92 C107 106 110 134 104 152 C101 157 94 156 91 150 L87 116 Z" fill={look.top} />
                <circle cx="99" cy="153" r="5.5" fill={look.skin} />
              </g>
            )}

            {/* Tailored Tall Torso by Outfit Style (y=84..174) */}
            {outfit === "coat" && (
              <g stroke={INK} strokeWidth="2.1">
                {/* Long cafe coat reaching mid-thigh */}
                <path d="M46 90 C46 84 56 80 70 80 C84 80 94 84 94 90 L100 174 C100 178 92 180 84 180 H56 C48 180 40 178 40 174 Z" fill={look.top} />
                {/* Ribbed cream turtleneck sweater inside */}
                <path d="M61 81 H79 L78 164 H62 Z" fill="#f6ead4" />
                <path d="M65 86v74M70 86v74M75 86v74" stroke="#d8c8ae" strokeWidth="1.2" />
                {/* Coat lapels */}
                <path d="M56 82 L63 104 L53 108 M84 82 L77 104 L87 108" fill="none" strokeWidth="1.9" />
                {/* Coat buttons & deep pockets */}
                <circle cx="56" cy="126" r="2.2" fill={INK} stroke="none" />
                <circle cx="84" cy="126" r="2.2" fill={INK} stroke="none" />
                <circle cx="56" cy="142" r="2.2" fill={INK} stroke="none" />
                <circle cx="84" cy="142" r="2.2" fill={INK} stroke="none" />
                <rect x="46" y="148" width="12" height="14" rx="2.5" fill={INK} opacity=".1" stroke={INK} strokeWidth="1.6" />
                <rect x="82" y="148" width="12" height="14" rx="2.5" fill={INK} opacity=".1" stroke={INK} strokeWidth="1.6" />
              </g>
            )}

            {outfit === "parka" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M45 90 C45 84 56 80 70 80 C84 80 95 84 95 90 L100 168 C100 172 92 174 84 174 H56 C48 174 40 172 40 168 Z" fill={look.top} />
                {/* Lined warm hood collar */}
                <path d="M48 84 Q70 98 92 84 C96 89 94 96 89 99 Q70 108 51 99 C46 96 44 89 48 84 Z" fill="#8f5438" />
                <path d="M70 100 V172" strokeWidth="2" />
                <rect x="46" y="138" width="16" height="20" rx="3" fill={INK} opacity=".12" stroke={INK} strokeWidth="1.6" />
                <rect x="78" y="138" width="16" height="20" rx="3" fill={INK} opacity=".12" stroke={INK} strokeWidth="1.6" />
              </g>
            )}

            {outfit === "hoodie" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M46 90 C46 84 56 80 70 80 C84 80 94 84 94 90 L98 162 C98 166 90 168 82 168 H58 C50 168 42 166 42 162 Z" fill={look.top} />
                <path d="M52 84 Q70 98 88 84" fill="none" strokeWidth="2.6" />
                <path d="M63 92v18M77 92v18" stroke="#f6ead4" strokeWidth="2.2" />
                <path d="M52 134 H88 L92 156 H48 Z" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.7" />
              </g>
            )}

            {outfit === "cardigan" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M46 90 C46 84 56 80 70 80 C84 80 94 84 94 90 L98 166 C98 170 90 172 82 172 H58 C50 172 42 170 42 166 Z" fill={look.top} />
                <path d="M57 81 L70 112 L83 81 Z" fill="#f6ead4" />
                {/* Cozy knit pattern bands */}
                <path d="M44 124 H96 M43 134 H97" stroke="#f6ead4" strokeWidth="2.6" strokeDasharray="6 4" />
                <path d="M70 112 V170" strokeWidth="1.8" />
                <circle cx="70" cy="122" r="2.2" fill={INK} stroke="none" />
                <circle cx="70" cy="138" r="2.2" fill={INK} stroke="none" />
                <circle cx="70" cy="154" r="2.2" fill={INK} stroke="none" />
              </g>
            )}

            {outfit === "safari" && (
              <g stroke={INK} strokeWidth="2.1">
                <path d="M46 90 C46 84 56 80 70 80 C84 80 94 84 94 90 L97 164 C97 168 90 170 82 170 H58 C50 170 43 168 43 164 Z" fill="#f2e4cc" />
                {/* Explorer utility vest */}
                <path d="M48 84 H67 V164 H48 Z M73 84 H92 V164 H73 Z" fill={look.top} />
                <rect x="51" y="102" width="12" height="12" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
                <rect x="77" y="102" width="12" height="12" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
                <rect x="51" y="124" width="12" height="16" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
                <rect x="77" y="124" width="12" height="16" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
                {/* Waist belt */}
                <rect x="45" y="154" width="50" height="8" rx="2" fill="#d27447" />
              </g>
            )}

            {/* Backpack Straps or Crossbody Messenger */}
            {bagStyle === "backpack" && (
              <g>
                <path d="M53 84 L50 144 M87 84 L90 144" stroke={INK} strokeWidth="7.4" />
                <path d="M53 84 L50 144 M87 84 L90 144" stroke={look.bag} strokeWidth="4" />
                {/* Chest buckle */}
                <rect x="50" y="118" width="40" height="5" rx="2" fill={look.bag} stroke={INK} strokeWidth="1.5" />
              </g>
            )}
            {bagStyle === "crossbody" && (
              <g stroke={INK} strokeWidth="2">
                <path d="M52 83 L98 148" stroke={INK} strokeWidth="6.4" fill="none" />
                <path d="M52 83 L98 148" stroke={look.bag} strokeWidth="3.2" fill="none" />
                <rect x="84" y="140" width="24" height="22" rx="5" fill={look.bag} />
                <path d="M84 148 H108" strokeWidth="1.6" />
              </g>
            )}

            {/* Scarf trailing tail */}
            {look.accessory === "scarf" && (
              <g stroke={INK} strokeWidth="1.9">
                <path d="M76 92 C80 106 80 122 77 136 L90 133 C92 119 91 105 87 92 Z" fill="#d9a566" />
                <path d="M80 129l1 6M85 128l1 6" stroke="#fff6e3" strokeWidth="1.8" />
              </g>
            )}

            {/* Held Camera for camera pose */}
            {activePose === "camera" && (
              <g stroke={INK} strokeWidth="1.8">
                <rect x="54" y="106" width="32" height="22" rx="5" fill="#2a3840" />
                <rect x="61" y="101" width="11" height="5" rx="1.6" fill="#d6d3cb" />
                <circle cx="70" cy="117" r="7" fill="#131c22" stroke="#f8fafc" strokeWidth="1.8" />
                <circle cx="72" cy="115" r="1.8" fill="#38bdf8" stroke="none" />
                <circle cx="53" cy="118" r="5.5" fill={look.skin} />
                <circle cx="87" cy="118" r="5.5" fill={look.skin} />
                <path d="M92 98l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#f5b841" stroke="none" />
              </g>
            )}

            {/* Neck Camera accessory */}
            {activePose !== "camera" && look.accessory === "camera" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M56 86 L70 112 L84 86" fill="none" strokeWidth="2.2" />
                <rect x="59" y="110" width="22" height="15" rx="3.5" fill="#2a3840" />
                <rect x="64" y="107" width="7" height="3.2" rx="1.2" fill="#d6d3cb" />
                <circle cx="70" cy="117.5" r="4.8" fill="#111827" stroke="#f8fafc" strokeWidth="1.4" />
              </g>
            )}

            {/* Handheld Props naturally held at hand level */}
            {activePose !== "camera" && handheld === "coffee" && (
              <g transform="translate(32, 122)" stroke={INK} strokeWidth="1.8">
                <path d="M4 5 H18 L16 24 H6 Z" fill="#fffaf0" />
                <path d="M4.8 11 H17.2 L16.4 19 H5.6 Z" fill="#c9794b" />
                <rect x="2.5" y="1.5" width="17" height="4" rx="1.6" fill="#e7ded0" />
                <path d="M8 -4q2-3 0-6M13 -3q2-3 0-6" fill="none" stroke="#c9794b" strokeWidth="1.5" opacity=".8" />
              </g>
            )}
            {activePose !== "camera" && handheld === "map" && (
              <g transform="translate(27, 122)" stroke={INK} strokeWidth="1.7">
                <path d="M0 4 L9 1 L18 4 L27 1 V22 L18 25 L9 22 L0 25 Z" fill="#f6ead4" />
                <path d="M9 1 V22 M18 4 V25" strokeWidth="1.4" />
                <path d="M4 12 Q12 17 22 10" fill="none" stroke="#d27447" strokeWidth="2" />
                <circle cx="21" cy="10" r="2.2" fill="#3a6b5c" stroke="none" />
              </g>
            )}
            {activePose !== "camera" && handheld === "passport" && (
              <g transform="translate(32, 124)" stroke={INK} strokeWidth="1.7">
                <rect x="0" y="0" width="17" height="23" rx="2.8" fill="#213a47" />
                <circle cx="8.5" cy="10.5" r="4" fill="none" stroke="#e8c888" strokeWidth="1.4" />
                <path d="M4.5 18.5 H12.5" stroke="#e8c888" strokeWidth="1.4" />
              </g>
            )}
            {activePose !== "camera" && handheld === "book" && (
              <g transform="translate(29, 124)" stroke={INK} strokeWidth="1.7">
                <path d="M0 3 L12 6 V25 L0 22 Z" fill="#33534c" />
                <path d="M24 3 L12 6 V25 L24 22 Z" fill="#f6ead4" />
              </g>
            )}
            {activePose !== "camera" && handheld === "shopping" && (
              <g transform="translate(22, 146)" stroke={INK} strokeWidth="1.9">
                <path d="M6 4 C6 -1 14 -1 14 4" fill="none" />
                <rect x="0" y="4" width="20" height="25" rx="2.5" fill="#f2e4cc" />
                <path d="M16 9 C16 4 24 4 24 9" fill="none" />
                <rect x="10" y="9" width="20" height="25" rx="2.5" fill="#d27447" />
              </g>
            )}
            {activePose !== "camera" && handheld === "ticket" && (
              <g transform="translate(26, 126) rotate(-14)" stroke={INK} strokeWidth="1.7">
                <rect x="0" y="0" width="26" height="14" rx="2.5" fill="#fffaf0" />
                <path d="M17 0 V14" strokeDasharray="2.5 2" />
                <path d="M4 5 H13 M4 9.5 H10" stroke="#d27447" strokeWidth="1.8" />
              </g>
            )}
          </>
        )}

        {/* Delicate Editorial Neck */}
        <rect x="63" y="69" width="14" height="15" rx="6" fill={look.skin} stroke={INK} strokeWidth="2" />
        <path d="M63.5 74q6.5 4 13 0v4q-6.5 3-13 0z" fill={SHADE} opacity=".18" />

        {/* Scarf collar */}
        {look.accessory === "scarf" && (
          <path d="M51 78 Q70 88 89 78 C92 83 90 90 86 93 Q70 100 54 93 C50 90 48 83 51 78 Z" fill="#d9a566" stroke={INK} strokeWidth="2" />
        )}

        {/* Ears */}
        {look.hat !== "hijab" && (
          <g>
            <circle cx="47" cy="49" r="5.2" fill={look.skin} stroke={INK} strokeWidth="2" />
            <circle cx="93" cy="49" r="5.2" fill={look.skin} stroke={INK} strokeWidth="2" />
            {look.accessory === "earrings" && (
              <g fill="none" stroke="#e5a93c" strokeWidth="2.3">
                <circle cx="45.5" cy="56.5" r="3.6" />
                <circle cx="94.5" cy="56.5" r="3.6" />
              </g>
            )}
          </g>
        )}

        {/* Hijab outer drape */}
        {look.hat === "hijab" && (
          <path
            d="M42 48 C42 29 53 19 70 19 C87 19 98 29 98 48 C98 65 92 78 83 84 H57 C48 78 42 65 42 48 Z"
            fill={look.bag}
            stroke={INK}
            strokeWidth="2.1"
          />
        )}

        {/* Sculpted Editorial Oval Head */}
        <path
          d="M48 44 C48 29 57 22 70 22 C83 22 92 29 92 44 V52 C92 65 83 74 70 74 C57 74 48 65 48 52 Z"
          fill={look.skin}
          stroke={INK}
          strokeWidth="2.1"
        />
        {/* Subtle warm cheek/jaw shading */}
        <path
          d="M87 36 C90 40 91 45 91 52 C91 65 82 73 70 73 C64 73 59 71 55 68 C60 70 65 71 70 71 C81 70 88 63 88 51 C88 45 88 40 87 36 Z"
          fill={SHADE}
          opacity=".12"
        />

        {/* Natural Layered Hairstyles */}
        {look.hat !== "hijab" && (
          <g stroke={INK} strokeWidth="2.1">
            {look.hair === "crop" && (
              <path d="M46 45 C45 28 55 18 70 18 C85 18 95 28 94 45 C90 38 85 34 78 33 C73 38 65 39 58 36 C54 41 50 43 46 45 Z" fill={hairFill} />
            )}
            {look.hair === "wave" && (
              <path d="M45 47 C43 29 54 18 70 18 C86 18 97 29 95 47 C90 39 85 35 79 35 C74 42 66 42 59 38 C54 44 49 46 45 47 Z" fill={hairFill} />
            )}
            {(look.hair === "bob" || look.hair === "long" || look.hair === "ponytail") && (
              <path d="M46 46 C46 29 56 19 70 19 C84 19 94 29 94 46 C89 40 84 36 80 32 C74 39 65 41 58 39 C54 42 50 45 46 46 Z" fill={hairFill} />
            )}
            {look.hair === "parted" && (
              <path d="M46 46 C45 29 55 18 70 18 C85 18 95 29 94 46 C90 38 84 34 75 33 C77 40 70 44 61 42 C56 45 51 46 46 46 Z" fill={hairFill} />
            )}
            {look.hair === "curly" && (
              <path d="M47 42 C50 34 56 31 63 33 C67 29 73 29 77 33 C84 31 90 34 93 42 C87 38 82 38 77 40 C73 37 67 37 63 40 C58 38 53 38 47 42 Z" fill={hairFill} />
            )}
            {look.hair === "spiky" && (
              <path d="M46 45 C45 34 49 26 56 22 L60 27 L67 16 L72 23 L80 15 L84 24 L92 20 L90 30 L96 33 C97 38 97 42 95 46 C90 40 85 37 78 36 C73 41 66 42 60 39 C55 42 51 44 46 45 Z" fill={hairFill} />
            )}
            {look.hair === "bun" && (
              <path d="M46 45 C47 29 56 20 70 20 C84 20 93 29 94 45 C89 38 82 35 70 35 C58 35 51 38 46 45 Z" fill={hairFill} />
            )}
          </g>
        )}

        {/* Hijab cream inner rim */}
        {look.hat === "hijab" && (
          <path d="M48 45 C48 30 57 23 70 23 C83 23 92 30 92 45 V52 C92 65 83 74 70 74 C57 74 48 65 48 52 Z" fill="none" stroke="#f6ead4" strokeWidth="2.8" />
        )}

        {/* Warm Expressive Editorial Face */}
        <path d="M55 42 Q59 40 63 41.2" fill="none" stroke={INK} strokeWidth="2" />
        <path d="M77 41.2 Q81 40 85 42" fill="none" stroke={INK} strokeWidth="2" />
        <circle cx="60" cy="48.5" r="2.7" fill={INK} />
        <circle cx="80" cy="48.5" r="2.7" fill={INK} />
        <circle cx="60.9" cy="47.6" r=".9" fill="#ffffff" />
        <circle cx="80.9" cy="47.6" r=".9" fill="#ffffff" />
        <path d="M70 48 C71.2 50.6 71.5 52.6 70.8 53.6 C70.2 54.4 68.8 54.4 68.2 53.7" fill="none" stroke={SHADE} strokeWidth="1.6" opacity=".78" />
        <ellipse cx="55.5" cy="55.5" rx="4.2" ry="2.1" fill="#e87a64" opacity=".4" />
        <ellipse cx="84.5" cy="55.5" rx="4.2" ry="2.1" fill="#e87a64" opacity=".4" />
        <path d="M64 60 Q70 64.5 76 60" fill="none" stroke={INK} strokeWidth="2.1" />

        {/* Eyewear & Headphones */}
        {look.accessory === "glasses" && (
          <g fill="none" stroke={INK} strokeWidth="2">
            <circle cx="60" cy="48.5" r="7" fill="#ffffff" fillOpacity="0.18" />
            <circle cx="80" cy="48.5" r="7" fill="#ffffff" fillOpacity="0.18" />
            <path d="M67 48.5 H73" />
          </g>
        )}
        {look.accessory === "sunglasses" && (
          <g stroke={INK} strokeWidth="1.8">
            <rect x="52" y="43.5" width="16" height="10" rx="3.8" fill="#142b35" />
            <rect x="72" y="43.5" width="16" height="10" rx="3.8" fill="#142b35" />
            <path d="M68 48 H72" strokeWidth="2.4" />
            <path d="M55 46.5 L60 45 M75 46.5 L80 45" stroke="#ffffff" strokeWidth="1.4" opacity="0.45" />
          </g>
        )}
        {look.accessory === "headphones" && (
          <g stroke={INK} strokeWidth="1.9">
            <path d="M44 46 C44 24 55 16 70 16 C85 16 96 24 96 46" fill="none" strokeWidth="4" />
            <rect x="38.5" y="43" width="7.5" height="15" rx="3.8" fill="#d27447" />
            <rect x="94" y="43" width="7.5" height="15" rx="3.8" fill="#d27447" />
          </g>
        )}

        {/* Hats */}
        {look.hat === "cap" && (
          <g stroke={INK} strokeWidth="2.1">
            <path d="M46 34 C48 22 57 15 70 15 C83 15 92 22 94 34 Z" fill="#f2e4cc" />
            <path d="M44 33.5 Q70 38.5 96 33.5 L105 37.5 Q105 41 96 41 Q70 43 44 38 Z" fill={look.bag} />
          </g>
        )}
        {look.hat === "bucket" && (
          <g stroke={INK} strokeWidth="2.1">
            <path d="M50 19 Q70 12 90 19 L94 33 H46 Z" fill={look.bag} />
            <path d="M39 36 Q70 43 101 36 L96 31.5 Q70 37 44 31.5 Z" fill={look.bag} />
          </g>
        )}
        {look.hat === "sunhat" && (
          <g stroke={INK} strokeWidth="2.1">
            <path d="M50 21 Q70 14 90 21 L93 33 H47 Z" fill="#e6c88c" />
            <path d="M32 35 Q70 43 108 35 L100 30.5 Q70 36 40 30.5 Z" fill="#e6c88c" />
            <path d="M48 30.5 Q70 34 92 30.5" fill="none" stroke="#d27447" strokeWidth="3" />
          </g>
        )}
        {look.hat === "beanie" && (
          <g stroke={INK} strokeWidth="2.1">
            <circle cx="70" cy="13" r="5" fill="#f6ead4" />
            <path d="M47 33 C49 21 57 14 70 14 C83 14 91 21 93 33 Z" fill={look.bag} />
            <rect x="45" y="29" width="50" height="8" rx="4" fill={look.bag} />
          </g>
        )}
        {look.hat === "beret" && (
          <g stroke={INK} strokeWidth="2.1">
            <path d="M44 31 C46 19 62 15 76 17 C88 19 95 24 95 32 C82 35 58 35 44 31 Z" fill={look.bag} />
            <path d="M68 16 L70 11" strokeWidth="2.4" />
          </g>
        )}
        {look.hat === "crown" && (
          <path d="M52 29 L55 17 L64 23 L70 13 L76 23 L85 17 L88 29 Z" fill="#f5b841" stroke={INK} strokeWidth="1.9" />
        )}
      </g>

      {/* Cute 4-Legged Travel Companion Pet (Corgi / Cat) */}
      {!face && pet === "corgi" && (
        <g transform="translate(110, 192)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
          <ellipse cx="22" cy="26" rx="16" ry="11" fill="#d9874c" />
          <ellipse cx="20" cy="30" rx="11" ry="6.5" fill="#fffaf0" stroke="none" />
          <rect x="11" y="32" width="5.5" height="11" rx="2.5" fill="#fffaf0" />
          <rect x="27" y="32" width="5.5" height="11" rx="2.5" fill="#fffaf0" />
          <path d="M35 20 Q43 15 41 7" fill="none" stroke="#d9874c" strokeWidth="4.5" strokeLinecap="round" />
          {/* Bandana */}
          <path d="M7 22 L16 29 L24 22 Z" fill="#33534c" />
          {/* Head & Ears */}
          <path d="M5 10 L2 -3 L13 6 Z" fill="#d9874c" />
          <path d="M24 10 L27 -3 L16 6 Z" fill="#d9874c" />
          <circle cx="14.5" cy="14" r="10.5" fill="#d9874c" />
          <ellipse cx="14.5" cy="17.5" rx="7.5" ry="5.5" fill="#fffaf0" stroke="none" />
          <circle cx="11" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <circle cx="18" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <ellipse cx="14.5" cy="16.8" rx="2.2" ry="1.5" fill={INK} stroke="none" />
        </g>
      )}
      {!face && pet === "cat" && (
        <g transform="translate(112, 194)" stroke={INK} strokeWidth="1.9" strokeLinejoin="round">
          <path d="M30 29 C37 27 41 20 38 11" fill="none" stroke="#e49b57" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="19" cy="27" rx="12" ry="13" fill="#e49b57" />
          <ellipse cx="19" cy="30" rx="6.5" ry="8" fill="#fffaf0" stroke="none" />
          <path d="M10 10 L7 0 L16 7 Z" fill="#e49b57" />
          <path d="M28 10 L31 0 L22 7 Z" fill="#e49b57" />
          <circle cx="19" cy="14" r="9.5" fill="#e49b57" />
          <circle cx="15.5" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <circle cx="22.5" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <path d="M17 17 L19 19 L21 17" fill="none" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

// Crisp miniature editorial SVG icons for each wardrobe option tile (matches reference sheet!)
export function WardrobeItemIcon({ partKey, value, color = "#d27447" }) {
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
          <rect x="16" y="7" width="8" height="25" fill="#f6ead4" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "parka" && (
        <g>
          <path d="M10 9l10-3 10 3 3 23H7z" fill="#334e47" />
          <path d="M13 8q7 6 14 0" fill="#8f5438" />
          <path d="M20 12v20" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "hoodie" && (
        <g>
          <path d="M10 10l10-3 10 3 3 22H7z" fill="#334e47" />
          <path d="M14 9q6 5 12 0" fill={color} />
          <path d="M14 23h12l2 6H12z" fill={INK} opacity=".15" />
        </g>
      )}
      {partKey === "outfitStyle" && value === "cardigan" && (
        <g>
          <path d="M10 9l10-3 10 3 3 23H7z" fill={color} />
          <path d="M15 7l5 11 5-11z" fill="#f6ead4" />
          <path d="M10 21h20" stroke="#f6ead4" strokeDasharray="3 2" />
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
          <rect x="10" y="9" width="20" height="24" rx="6" fill="#334e47" />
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
          <path d="M14 19h12l-.8 7H14.8z" fill="#c9794b" />
          <rect x="11" y="9" width="18" height="4" rx="1.5" fill="#e7ded0" />
        </g>
      )}
      {partKey === "handheld" && value === "map" && (
        <g>
          <path d="M7 11l9-3 8 3 9-3v20l-9 3-8-3-9 3z" fill="#f6ead4" />
          <path d="M16 8v20M24 11v20" />
          <path d="M10 19q8 5 18-2" fill="none" stroke="#d27447" strokeWidth="2" />
        </g>
      )}
      {partKey === "handheld" && value === "passport" && (
        <g>
          <rect x="11" y="7" width="18" height="26" rx="3" fill="#213a47" />
          <circle cx="20" cy="18" r="4.5" fill="none" stroke="#e8c888" />
          <path d="M15 27h10" stroke="#e8c888" />
        </g>
      )}
      {partKey === "handheld" && value === "book" && (
        <g>
          <path d="M7 10l13 3v18L7 28z" fill="#33534c" />
          <path d="M33 10l-13 3v18l13-3z" fill="#f6ead4" />
        </g>
      )}
      {partKey === "handheld" && value === "shopping" && (
        <g>
          <path d="M12 13c0-4 8-4 8 0" fill="none" />
          <rect x="8" y="13" width="16" height="19" rx="2" fill="#f2e4cc" />
          <rect x="17" y="16" width="15" height="16" rx="2" fill="#d27447" />
        </g>
      )}
      {partKey === "handheld" && value === "ticket" && (
        <g>
          <rect x="6" y="13" width="28" height="14" rx="2.5" fill="#fffaf0" />
          <path d="M24 13v14" strokeDasharray="2 2" />
          <path d="M10 18h10M10 22h7" stroke="#d27447" />
        </g>
      )}
      {partKey === "hat" && value === "cap" && (
        <g>
          <path d="M8 24c2-10 8-14 14-14s11 4 12 14z" fill="#f2e4cc" />
          <path d="M7 24h27l3 4H7z" fill="#334e47" />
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
          <circle cx="20" cy="9" r="3.5" fill="#f6ead4" />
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
          <path d="M10 22c0-10 5-14 10-14s10 4 10 14c0 7-3 11-5 12H15c-2-1-5-5-5-12z" fill="#334e47" />
          <circle cx="20" cy="19" r="5.5" fill="#f4c5a4" />
        </g>
      )}
      {partKey === "hat" && value === "beret" && (
        <path d="M7 24c2-9 10-12 18-10 6 2 10 5 10 10-8 2-20 2-28 0z" fill={color} />
      )}
      {partKey === "hat" && value === "crown" && (
        <path d="M8 28l3-14 6 6 3-9 3 9 6-6 3 14z" fill="#f5b841" />
      )}
      {partKey === "pet" && value === "corgi" && (
        <g>
          <path d="M11 14 L8 6 L16 11 Z M29 14 L32 6 L24 11 Z" fill="#d9874c" />
          <circle cx="20" cy="21" r="10" fill="#d9874c" />
          <ellipse cx="20" cy="24" rx="7" ry="5" fill="#fffaf0" stroke="none" />
          <circle cx="16.5" cy="19.5" r="1.5" fill={INK} stroke="none" />
          <circle cx="23.5" cy="19.5" r="1.5" fill={INK} stroke="none" />
          <ellipse cx="20" cy="23" rx="2" ry="1.4" fill={INK} stroke="none" />
        </g>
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
          <rect x="6" y="15" width="12" height="9" rx="3" fill="#142b35" />
          <rect x="22" y="15" width="12" height="9" rx="3" fill="#142b35" />
          <path d="M18 19h4" />
        </g>
      )}
      {partKey === "accessory" && value === "camera" && (
        <g>
          <rect x="8" y="13" width="24" height="16" rx="3" fill="#2a3840" />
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
          <rect x="6" y="21" width="6" height="11" rx="3" fill="#d27447" />
          <rect x="28" y="21" width="6" height="11" rx="3" fill="#d27447" />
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
      {(partKey === "hair" || partKey === "pose" || partKey === "aura") && value !== "none" && (
        <g>
          <circle cx="20" cy="20" r="11" fill="#f6ead4" />
          {partKey === "hair" && (
            <path d="M11 19c1-8 5-11 9-11s8 3 9 11c-4-3-8-3-18 0z" fill="#3a2c26" />
          )}
          {partKey === "pose" && (
            <path d="M20 12v10M20 16l6-4M20 16l-5 4M20 22l-4 7M20 22l5 6" fill="none" stroke="#d27447" strokeWidth="2.2" />
          )}
          {partKey === "aura" && (
            <path d="M20 10l2.5 7 7.5 2.5-7.5 2.5-2.5 7-2.5-7-7.5-2.5 7.5-2.5z" fill="#f5b841" />
          )}
        </g>
      )}
    </svg>
  );
}
