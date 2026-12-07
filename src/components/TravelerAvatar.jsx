import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

// Warm editorial travel illustration style (crisp dark-ink outlines, warm terracotta/pine/cream
// color-blocking, diverse hairstyles & outfits, travel gears, handheld props, pets, and dynamic poses).
const INK = "#1f2c33";
const SHADE = "#8c3d2b";
const PANTS = "#2c3f49";
const PANTS_SHADE = "#203038";
const SHOE = "#6f3c26";

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  pose: poseProp,
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };
  const hairFill = look.hairColor || "#3a2c26";
  const activePose = face ? "default" : (poseProp || look.pose || "default");
  const outfit = look.outfitStyle || "coat";
  const bagStyle = look.bagStyle || "backpack";
  const handheld = look.handheld || "none";
  const pet = look.pet || "none";

  const bodyTransform =
    activePose === "stride"
      ? "rotate(-2.5 50 96)"
      : activePose === "peace"
        ? "rotate(2 50 100)"
        : activePose === "wave"
          ? "rotate(-2 50 98)"
          : undefined;

  const hasSideExtra = !face && (bagStyle === "suitcase" || pet !== "none");
  const viewBox = face
    ? "15 5 70 70"
    : hasSideExtra
      ? "-16 0 144 148"
      : activePose === "default"
        ? "-6 0 112 148"
        : "-12 0 124 148";

  return (
    <svg
      {...rest}
      viewBox={viewBox}
      aria-hidden="true"
      className={`traveler-art ${walking ? "traveler-walking" : ""} ${activePose !== "default" ? `traveler-pose-${activePose}` : ""} ${className}`.trim()}
    >
      {/* Subtle Background Aura Decorations (full-body mode) */}
      {!face && look.aura === "sakura" && (
        <g opacity="0.9" aria-hidden="true">
          <ellipse cx="10" cy="30" rx="4.2" ry="2.3" transform="rotate(-24 10 30)" fill="#f7a8b8" />
          <ellipse cx="90" cy="42" rx="4" ry="2.2" transform="rotate(26 90 42)" fill="#f48fa6" />
          <ellipse cx="14" cy="112" rx="3.4" ry="2" transform="rotate(18 14 112)" fill="#f9bfd0" />
          <ellipse cx="88" cy="108" rx="3.3" ry="1.9" transform="rotate(-16 88 108)" fill="#f7a8b8" />
        </g>
      )}
      {!face && look.aura === "snow" && (
        <g fill="#ffffff" stroke="#93c5fd" strokeWidth="0.9" opacity="0.92" aria-hidden="true">
          <circle cx="11" cy="28" r="2.8" />
          <circle cx="89" cy="34" r="2.4" />
          <circle cx="15" cy="76" r="2" />
          <circle cx="88" cy="96" r="2.6" />
          <circle cx="22" cy="18" r="1.6" />
        </g>
      )}
      {!face && look.aura === "aurora" && (
        <g fill="none" strokeLinecap="round" opacity="0.6" aria-hidden="true">
          <path d="M6 22q22-12 44-4t44-4" stroke="#45d3b5" strokeWidth="3.2" />
          <path d="M10 31q20-9 40-3t38-3" stroke="#7c8cff" strokeWidth="2.2" />
          <circle cx="88" cy="22" r="2" fill="#99f6e4" />
          <circle cx="12" cy="40" r="1.6" fill="#c4b5fd" />
        </g>
      )}
      {!face && look.aura === "gold" && (
        <g aria-hidden="true">
          <path d="M12 24l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#f5b841" />
          <path d="M88 32l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" fill="#f37549" />
          <circle cx="86" cy="106" r="2.2" fill="#f7c85c" opacity="0.88" />
          <circle cx="14" cy="104" r="1.9" fill="#f5b841" opacity="0.82" />
        </g>
      )}

      {/* Soft ground shadow */}
      {!face && (
        <ellipse
          cx={hasSideExtra ? 58 : 50}
          cy="140"
          rx={hasSideExtra ? 44 : activePose === "stride" ? 31 : 27}
          ry="4.5"
          fill={INK}
          opacity=".16"
        />
      )}

      {/* Rolling Suitcase standing beside traveler */}
      {!face && bagStyle === "suitcase" && (
        <g transform="translate(86, 86)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M9 0v-14h10v14" fill="none" strokeWidth="2" />
          <rect x="3" y="0" width="22" height="44" rx="5" fill={look.bag} />
          <path d="M9 6v32M19 6v32" stroke="#1f2c33" strokeOpacity=".25" strokeWidth="1.3" />
          {/* Cute travel stickers */}
          <rect x="6" y="10" width="7" height="5" rx="1" fill="#f6e7cb" strokeWidth="1" transform="rotate(-10 9 12)" />
          <circle cx="18" cy="24" r="3.5" fill="#4f7c6b" strokeWidth="1" />
          <rect x="7" y="30" width="8" height="5" rx="1" fill="#f5b841" strokeWidth="1" transform="rotate(8 11 32)" />
          <circle cx="8" cy="46.5" r="2.5" fill={INK} />
          <circle cx="20" cy="46.5" r="2.5" fill={INK} />
        </g>
      )}

      <g className="traveler-character" transform={bodyTransform} strokeLinejoin="round" strokeLinecap="round">
        {/* Back hair silhouettes */}
        {look.hair === "bob" && (
          <path
            d="M23 44c-1-17 10-28 27-28s28 11 27 28l3 19c-4 3-9 4-13 2l-2-11H35l-2 11c-4 2-9 1-13-2z"
            fill={hairFill}
            stroke={INK}
            strokeWidth="1.7"
          />
        )}
        {look.hair === "long" && (
          <path
            d="M23 42c-1-17 10-27 27-27s28 10 27 27l4 34c-5 4-11 4-15 1l-2-18H36l-2 18c-4 3-10 3-15-1z"
            fill={hairFill}
            stroke={INK}
            strokeWidth="1.7"
          />
        )}
        {look.hair === "ponytail" && (
          <g>
            <path d="M68 29c11 1 15 12 12 24-2 6-6 9-10 8 3-6 2-14-3-20z" fill={hairFill} stroke={INK} strokeWidth="1.7" />
            <circle cx="69" cy="30" r="3.2" fill="#f37549" stroke={INK} strokeWidth="1.4" />
          </g>
        )}
        {look.hair === "curly" && (
          <g fill={hairFill} stroke={INK} strokeWidth="1.6">
            <circle cx="27" cy="34" r="9" />
            <circle cx="73" cy="34" r="9" />
            <circle cx="34" cy="21" r="9.5" />
            <circle cx="66" cy="21" r="9.5" />
            <circle cx="50" cy="17" r="10.5" />
            <circle cx="24" cy="45" r="7.5" />
            <circle cx="76" cy="45" r="7.5" />
          </g>
        )}
        {look.hair === "bun" && (
          <circle cx="50" cy="12" r="8.8" fill={hairFill} stroke={INK} strokeWidth="1.7" />
        )}

        {/* Full-body tailored editorial outfit */}
        {!face && (
          <>
            {/* Backpack peeking behind */}
            {bagStyle === "backpack" && (
              <g stroke={INK} strokeWidth="1.7">
                <rect x="22" y="65" width="56" height="36" rx="11" fill={look.bag} />
                <rect x="27" y="59" width="46" height="9" rx="4.5" fill="#c2a269" />
                <rect x="25" y="84" width="50" height="13" rx="6" fill={INK} opacity=".14" stroke="none" />
              </g>
            )}

            {/* Dynamic Legs & Editorial Boots per pose */}
            {activePose === "stride" ? (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M36 105 L27 132 L37 133 L47 106 Z" fill={PANTS} />
                <path d="M52 105 L64 129 L73 125 L61 103 Z" fill={PANTS_SHADE} />
                <path d="M23 130h14v5.2c0 1.4-1 2.2-2.5 2.2H22c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.6 4.5-4.6z" fill={SHOE} />
                <path d="M62 125l13-5c2.8-1 5.4.6 6.3 3 .5 1.5-.1 3-2.4 3.8l-12.5 4.6c-1.4.5-2.6 0-3.1-1.3z" fill={SHOE} />
              </g>
            ) : activePose === "peace" || activePose === "camera" ? (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M36 105 L31 132 L41 132 L46 105 Z" fill={PANTS} />
                <path d="M54 105 L59 132 L69 132 L64 105 Z" fill={PANTS_SHADE} />
                <path d="M28 130h14v5.5c0 1.4-1 2.2-2.5 2.2H26.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M58 130h14c3 0 5 2.3 5 4.9 0 1.6-1 2.8-3.5 2.8H60.5c-1.5 0-2.5-.8-2.5-2.2z" fill={SHOE} />
              </g>
            ) : activePose === "wave" ? (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M37 105 L35 132 L45 132 L47 105 Z" fill={PANTS} />
                <path d="M53 105 L61 130 L70 128 L62 104 Z" fill={PANTS_SHADE} />
                <path d="M32 130h14v5.5c0 1.4-1 2.2-2.5 2.2H30.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M59 127l13-2c3-.4 5.2 1.6 5.6 4.1.2 1.6-.6 2.9-3.1 3.3l-12.5 2c-1.5.2-2.6-.5-2.8-1.9z" fill={SHOE} />
              </g>
            ) : (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M36 105h11l-1 27h-9z" fill={PANTS} />
                <path d="M53 105h11l1 27h-9z" fill={PANTS_SHADE} />
                <path d="M34 130h14v5.5c0 1.4-1 2.2-2.5 2.2H32.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M52 130h14c3 0 5 2.3 5 4.9 0 1.6-1 2.8-3.5 2.8H54.5c-1.5 0-2.5-.8-2.5-2.2z" fill={SHOE} />
              </g>
            )}

            {/* Arms per pose */}
            {activePose === "stride" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 71c-10 4-15 11-12 20 2 5 8 7 13 4l4-10z" fill={look.top} />
                <circle cx="33" cy="91" r="4.5" fill={look.skin} />
                <path d="M68 71c10 4 17 12 18 22 0 4-3 7-7 6l-10-16z" fill={look.top} />
                <circle cx="82" cy="96" r="4.5" fill={look.skin} />
              </g>
            )}
            {activePose === "peace" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 71c-12 5-16 14-10 23 3 4 8 6 13 4l-1-9c-4 0-5-4-2-7z" fill={look.top} />
                <circle cx="33" cy="94" r="4.3" fill={look.skin} />
                <path d="M67 73c10-1 17-7 19-18 1-4-2-7-6-7-3 0-5 2-6 6-1 5-4 8-8 9z" fill={look.top} />
                <circle cx="82" cy="46" r="4.6" fill={look.skin} />
                <path d="M80 42 L77 33 M84 42 L88 33" stroke={look.skin} strokeWidth="3" />
                <path d="M80 42 L77 33 M84 42 L88 33" stroke={INK} strokeWidth="1.2" opacity=".45" />
              </g>
            )}
            {activePose === "wave" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 71c-9 5-12 14-9 23 1 4 6 6 10 4l2-14z" fill={look.top} />
                <path d="M67 71c11-4 20-14 23-28 1-4-2-7-6-7-3 0-5 2-6 6-3 10-8 16-13 19z" fill={look.top} />
                <circle cx="87" cy="36" r="4.8" fill={look.skin} />
                <path d="M94 28q4 4 2 10 M98 30q3 3 2 7" fill="none" stroke="#f37549" strokeWidth="1.8" />
              </g>
            )}
            {activePose === "camera" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 71c-10 4-13 13-8 20 3 4 9 4 15 1l1-9c-4 1-6-1-5-5z" fill={look.top} />
                <path d="M68 71c10 4 13 13 8 20-3 4-9 4-15 1l-1-9c4 1 6-1 5-5z" fill={look.top} />
              </g>
            )}
            {activePose === "default" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M31 71c-8 4-12 14-10 25 1 4 4 7 8 6l5-20z" fill={look.top} />
                <circle cx="25.5" cy="100" r="4.6" fill={look.skin} />
                <path d="M69 71c8 4 12 14 10 25-1 4-4 7-8 6l-5-20z" fill={look.top} />
                <circle cx="74.5" cy="100" r="4.6" fill={look.skin} />
              </g>
            )}

            {/* Torso by Outfit Style */}
            {outfit === "coat" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 70c0-5 7-9 18-9s18 4 18 9l5 39c0 3-4 5-10 5H37c-6 0-10-2-10-5z" fill={look.top} />
                {/* Ribbed cream turtleneck inner */}
                <path d="M43 62h14l-1 49H44z" fill="#f6ead4" />
                <path d="M39 63l5 14-6 3M61 63l-5 14 6 3" fill="none" strokeWidth="1.5" />
                <circle cx="39" cy="87" r="1.6" fill={INK} stroke="none" />
                <circle cx="61" cy="87" r="1.6" fill={INK} stroke="none" />
                <rect x="33" y="95" width="9" height="8" rx="2" fill={INK} opacity=".12" stroke={INK} strokeWidth="1.2" />
                <rect x="58" y="95" width="9" height="8" rx="2" fill={INK} opacity=".12" stroke={INK} strokeWidth="1.2" />
              </g>
            )}

            {outfit === "parka" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M31 70c0-5 8-9 19-9s19 4 19 9l4 37c0 3-4 5-10 5H37c-6 0-10-2-10-5z" fill={look.top} />
                {/* Warm fur/lined hood collar */}
                <path d="M34 64q16 10 32 0c3 3 2 7-2 9q-14 6-28 0c-4-2-5-6-2-9z" fill="#8f5438" />
                <path d="M50 74v38" strokeWidth="1.6" />
                <path d="M34 94h11v11H34zM55 94h11v11H55z" fill={INK} opacity=".12" stroke={INK} strokeWidth="1.2" />
              </g>
            )}

            {outfit === "hoodie" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 70c0-5 7-9 18-9s18 4 18 9l3 36c0 3-4 5-10 5H39c-6 0-10-2-10-5z" fill={look.top} />
                <path d="M37 64q13 9 26 0" fill="none" strokeWidth="2.2" />
                <path d="M45 69v10M55 69v10" stroke="#f6ead4" strokeWidth="1.8" />
                {/* Kangaroo pocket */}
                <path d="M38 92h24l3 13H35z" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.3" />
              </g>
            )}

            {outfit === "cardigan" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 70c0-5 7-9 18-9s18 4 18 9l3 36c0 3-4 5-10 5H39c-6 0-10-2-10-5z" fill={look.top} />
                <path d="M41 62l9 18 9-18z" fill="#f6ead4" />
                {/* Cozy knit stripe */}
                <path d="M31 85h38M31 92h38" stroke="#f6ead4" strokeWidth="2" strokeDasharray="4 3" />
                <path d="M50 80v31" strokeWidth="1.5" />
                <circle cx="50" cy="86" r="1.6" fill={INK} stroke="none" />
                <circle cx="50" cy="96" r="1.6" fill={INK} stroke="none" />
              </g>
            )}

            {outfit === "safari" && (
              <g stroke={INK} strokeWidth="1.7">
                <path d="M32 70c0-5 7-9 18-9s18 4 18 9l3 36c0 3-4 5-10 5H39c-6 0-10-2-10-5z" fill="#f2e4cc" />
                {/* Explorer utility vest */}
                <path d="M34 64h14v46H34zM52 64h14v46H52z" fill={look.top} />
                <rect x="36" y="75" width="9" height="8" rx="1.5" fill={INK} opacity=".15" stroke={INK} strokeWidth="1.2" />
                <rect x="55" y="75" width="9" height="8" rx="1.5" fill={INK} opacity=".15" stroke={INK} strokeWidth="1.2" />
                <rect x="36" y="88" width="9" height="10" rx="1.5" fill={INK} opacity=".15" stroke={INK} strokeWidth="1.2" />
                <rect x="55" y="88" width="9" height="10" rx="1.5" fill={INK} opacity=".15" stroke={INK} strokeWidth="1.2" />
              </g>
            )}

            {/* Backpack Straps or Crossbody Strap */}
            {bagStyle === "backpack" && (
              <g>
                <path d="M37 64l-2 31M63 64l2 31" stroke={INK} strokeWidth="6.4" />
                <path d="M37 64l-2 31M63 64l2 31" stroke={look.bag} strokeWidth="3.6" />
              </g>
            )}
            {bagStyle === "crossbody" && (
              <g stroke={INK} strokeWidth="1.6">
                <path d="M36 63 L69 99" stroke={INK} strokeWidth="5.4" fill="none" />
                <path d="M36 63 L69 99" stroke={look.bag} strokeWidth="2.8" fill="none" />
                <rect x="61" y="92" width="16" height="14" rx="4" fill={look.bag} />
                <path d="M61 97h16" strokeWidth="1.3" />
              </g>
            )}

            {/* Scarf trailing tail */}
            {look.accessory === "scarf" && (
              <g stroke={INK} strokeWidth="1.5">
                <path d="M55 68c3 7 3 15 1 22l8.5-1.5c1.5-6.5 1-13-1.5-19.5z" fill="#d9a566" />
                <path d="M58 86l.6 3.5M61.8 85.4l.6 3.5" stroke="#fff6e3" strokeWidth="1.4" />
              </g>
            )}

            {/* Held Camera for camera pose */}
            {activePose === "camera" && (
              <g stroke={INK} strokeWidth="1.5">
                <rect x="38" y="75" width="24" height="15.5" rx="3.8" fill="#2a3840" />
                <rect x="43" y="72" width="8" height="3.5" rx="1.2" fill="#d6d3cb" />
                <circle cx="50" cy="82.7" r="5" fill="#131c22" stroke="#f8fafc" strokeWidth="1.5" />
                <circle cx="51.6" cy="81.2" r="1.4" fill="#38bdf8" stroke="none" />
                <circle cx="38" cy="83" r="4.2" fill={look.skin} />
                <circle cx="62" cy="83" r="4.2" fill={look.skin} />
                <path d="M66 70l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4z" fill="#f5b841" stroke="none" />
              </g>
            )}

            {/* Neck Camera accessory */}
            {activePose !== "camera" && look.accessory === "camera" && (
              <g stroke={INK} strokeWidth="1.4">
                <path d="M39 65 L50 78 L61 65" fill="none" strokeWidth="1.8" />
                <rect x="42" y="77" width="16" height="11" rx="2.6" fill="#2a3840" />
                <rect x="45.5" y="74.8" width="5" height="2.4" rx="1" fill="#d6d3cb" />
                <circle cx="50" cy="82.5" r="3.4" fill="#111827" stroke="#f8fafc" strokeWidth="1.1" />
              </g>
            )}

            {/* Handheld Props (Coffee / Map / Passport / Book / Shopping / Ticket) */}
            {activePose !== "camera" && handheld === "coffee" && (
              <g transform="translate(17, 81)" stroke={INK} strokeWidth="1.4">
                <path d="M3 4h11l-1.5 13h-8z" fill="#fffaf0" />
                <path d="M3.5 9h10l-.5 5h-9z" fill="#c9794b" />
                <rect x="2" y="1.5" width="13" height="3" rx="1.2" fill="#e7ded0" />
                <path d="M6 -3q1.5-2 0-4M10 -2q1.5-2 0-4" fill="none" stroke="#c9794b" strokeWidth="1.2" opacity=".8" />
              </g>
            )}
            {activePose !== "camera" && handheld === "map" && (
              <g transform="translate(15, 81)" stroke={INK} strokeWidth="1.3">
                <path d="M0 3l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#f6ead4" />
                <path d="M6 1v14M12 3v14" strokeWidth="1.1" />
                <path d="M3 8q4 3 11-1" fill="none" stroke="#e06d44" strokeWidth="1.5" />
                <circle cx="13" cy="7" r="1.6" fill="#3a6b5c" stroke="none" />
              </g>
            )}
            {activePose !== "camera" && handheld === "passport" && (
              <g transform="translate(18, 82)" stroke={INK} strokeWidth="1.4">
                <rect x="0" y="0" width="12" height="16" rx="2" fill="#213a47" />
                <circle cx="6" cy="7.5" r="2.8" fill="none" stroke="#e8c888" strokeWidth="1.1" />
                <path d="M3 13h6" stroke="#e8c888" strokeWidth="1.1" />
              </g>
            )}
            {activePose !== "camera" && handheld === "book" && (
              <g transform="translate(16, 82)" stroke={INK} strokeWidth="1.4">
                <path d="M0 2l8 2v13l-8-2z" fill="#33534c" />
                <path d="M16 2l-8 2v13l8-2z" fill="#f6ead4" />
              </g>
            )}
            {activePose !== "camera" && handheld === "shopping" && (
              <g transform="translate(11, 95)" stroke={INK} strokeWidth="1.5">
                <path d="M4 3c0-3 6-3 6 0" fill="none" />
                <rect x="0" y="3" width="14" height="17" rx="2" fill="#f2e4cc" />
                <path d="M12 6c0-3 6-3 6 0" fill="none" />
                <rect x="8" y="6" width="14" height="17" rx="2" fill="#d27447" />
              </g>
            )}
            {activePose !== "camera" && handheld === "ticket" && (
              <g transform="translate(14, 84) rotate(-14)" stroke={INK} strokeWidth="1.3">
                <rect x="0" y="0" width="18" height="10" rx="2" fill="#fffaf0" />
                <path d="M12 0v10" strokeDasharray="2 1.5" />
                <path d="M3 4h6M3 7h4" stroke="#d27447" strokeWidth="1.4" />
              </g>
            )}
          </>
        )}

        {/* Neck */}
        <rect x="43.5" y="55" width="13" height="11" rx="5" fill={look.skin} stroke={INK} strokeWidth="1.6" />
        <path d="M44 59q6 3.5 12 0v3.5q-6 2.5-12 0z" fill={SHADE} opacity=".2" />

        {/* Scarf collar */}
        {look.accessory === "scarf" && (
          <path d="M35 61q15 7 30 0c2 3.2 1 7.2-2 8.8q-13 5.2-26 0c-3-1.6-4-5.6-2-8.8z" fill="#d9a566" stroke={INK} strokeWidth="1.6" />
        )}

        {/* Ears */}
        {look.hat !== "hijab" && (
          <g>
            <circle cx="28" cy="43" r="5" fill={look.skin} stroke={INK} strokeWidth="1.6" />
            <circle cx="72" cy="43" r="5" fill={look.skin} stroke={INK} strokeWidth="1.6" />
            {look.accessory === "earrings" && (
              <g fill="none" stroke="#e5a93c" strokeWidth="2">
                <circle cx="26.5" cy="49.5" r="3" />
                <circle cx="73.5" cy="49.5" r="3" />
              </g>
            )}
          </g>
        )}

        {/* Hijab outer drape */}
        {look.hat === "hijab" && (
          <path
            d="M23 42c0-17 11-26 27-26s27 9 27 26c0 14-5 24-12 28H35c-7-4-12-14-12-28z"
            fill={look.bag}
            stroke={INK}
            strokeWidth="1.8"
          />
        )}

        {/* Head */}
        <path
          d="M29 38c0-13 9-20 21-20s21 7 21 20v7c0 11-8.5 18-21 18s-21-7-21-18z"
          fill={look.skin}
          stroke={INK}
          strokeWidth="1.7"
        />
        <path
          d="M66 30c3 3 5 7 5 15 0 11-8.5 18-21 18-6 0-11-1.6-14.5-4.3 4.2 1.8 9.2 2.5 14.5 2.3 10.5-.4 17.5-7 17.5-17.5 0-5.8-.5-9.8-1.5-13.5z"
          fill={SHADE}
          opacity=".13"
        />

        {/* Hair Styles (hidden under hijab) */}
        {look.hat !== "hijab" && (
          <g stroke={INK} strokeWidth="1.7">
            {look.hair === "crop" && (
              <path d="M27 39c-1-15 9-24 23-24s24 9 23 24c-4-6-9-10-16-11-5 4-12 5-19 3-4 4-8 6-11 8z" fill={hairFill} />
            )}
            {look.hair === "wave" && (
              <path d="M26 41c-2-16 9-26 24-26s26 10 24 26c-4-7-9-10-15-10-4 6-12 6-18 3-5 5-11 6-15 7z" fill={hairFill} />
            )}
            {(look.hair === "bob" || look.hair === "long" || look.hair === "ponytail") && (
              <path d="M27 40c0-15 10-24 23-24s23 9 23 24c-5-5-10-8-13-12-6 6-15 8-22 6-4 3-7 5-11 6z" fill={hairFill} />
            )}
            {look.hair === "parted" && (
              <path d="M27 40c-1-15 9-25 23-25s24 10 23 25c-4-7-10-11-19-12 2 6-4 10-13 9-5 2-9 3-14 3z" fill={hairFill} />
            )}
            {look.hair === "curly" && (
              <path d="M28 36c3-7 9-10 15-8 4-4 10-4 14 0 6-2 12 1 15 8-6-4-11-4-15-2-4-3-10-3-14 0-4-2-9-2-15 2z" fill={hairFill} />
            )}
            {look.hair === "spiky" && (
              <path d="M27 39c-1-10 3-18 9-21l4 4 6-9 5 6 7-8 4 8 8-4-2 9 6 2c2 5 2 9 1 13-5-5-10-8-17-9-5 4-11 5-17 3-5 3-9 5-14 6z" fill={hairFill} />
            )}
            {look.hair === "bun" && (
              <path d="M27 39c1-14 10-22 23-22s22 8 23 22c-5-6-12-9-23-9s-18 3-23 9z" fill={hairFill} />
            )}
          </g>
        )}

        {/* Hijab inner rim */}
        {look.hat === "hijab" && (
          <path d="M29 39c0-13 9-20 21-20s21 7 21 20v6c0 11-8.5 18-21 18s-21-7-21-18z" fill="none" stroke="#f6ead4" strokeWidth="2.4" />
        )}

        {/* Expressive Eyes, Brows, Nose & Smile */}
        <path d="M35.5 36.8q4.2-2.2 8.5-1" fill="none" stroke={INK} strokeWidth="2" />
        <path d="M56 35.8q4.3-1.2 8.5 1" fill="none" stroke={INK} strokeWidth="2" />
        <circle cx="40.5" cy="42.5" r="2.7" fill={INK} />
        <circle cx="59.5" cy="42.5" r="2.7" fill={INK} />
        <circle cx="41.4" cy="41.6" r=".9" fill="#ffffff" />
        <circle cx="60.4" cy="41.6" r=".9" fill="#ffffff" />
        <path d="M50 42c1.2 2.4 1.5 4.2 1 5.2-.5.8-2.2.8-2.8.1" fill="none" stroke={SHADE} strokeWidth="1.5" opacity=".75" />
        <ellipse cx="35.5" cy="48.8" rx="3.8" ry="1.9" fill="#e87a64" opacity=".4" />
        <ellipse cx="64.5" cy="48.8" rx="3.8" ry="1.9" fill="#e87a64" opacity=".4" />
        <path d="M44 52.5q6 3.5 12 0" fill="none" stroke={INK} strokeWidth="2" />

        {/* Eyewear */}
        {look.accessory === "glasses" && (
          <g fill="none" stroke={INK} strokeWidth="1.8">
            <circle cx="40.5" cy="42.5" r="6.5" fill="#ffffff" fillOpacity="0.16" />
            <circle cx="59.5" cy="42.5" r="6.5" fill="#ffffff" fillOpacity="0.16" />
            <path d="M47 42.5h6" />
          </g>
        )}
        {look.accessory === "sunglasses" && (
          <g stroke={INK} strokeWidth="1.5">
            <rect x="33" y="38" width="15" height="9.5" rx="3.5" fill="#142b35" />
            <rect x="52" y="38" width="15" height="9.5" rx="3.5" fill="#142b35" />
            <path d="M48 42h4" strokeWidth="2.2" />
            <path d="M36 41l4.8-1.4M55 41l4.8-1.4" stroke="#ffffff" strokeWidth="1.3" opacity="0.45" />
          </g>
        )}
        {look.accessory === "headphones" && (
          <g stroke={INK} strokeWidth="1.6">
            <path d="M26 40C26 20 37 13 50 13s24 7 24 27" fill="none" strokeWidth="3.6" />
            <rect x="21" y="37" width="7" height="13.5" rx="3.5" fill="#d27447" />
            <rect x="72" y="37" width="7" height="13.5" rx="3.5" fill="#d27447" />
          </g>
        )}

        {/* Hats */}
        {look.hat === "cap" && (
          <g stroke={INK} strokeWidth="1.7">
            <path d="M27 30c2-11 11-17 23-17s21 6 23 17z" fill="#f2e4cc" />
            <path d="M26 29.5q24 4.5 48 0l8 3.5q0 3.2-8 3.2-24 1.8-48-2.8z" fill={look.bag} />
          </g>
        )}
        {look.hat === "bucket" && (
          <g stroke={INK} strokeWidth="1.7">
            <path d="M31 16q19-6 38 0l4 13H27z" fill={look.bag} />
            <path d="M21 31.5q29 6.5 58 0l-4.5-3.8q-24.5 4.8-49 0z" fill={look.bag} />
          </g>
        )}
        {look.hat === "sunhat" && (
          <g stroke={INK} strokeWidth="1.7">
            <path d="M31 18q19-7 38 0l3 11H28z" fill="#e6c88c" />
            <path d="M15 31q35 7 70 0l-7-4q-28 5-56 0z" fill="#e6c88c" />
            <path d="M29 27q21 3 42 0" fill="none" stroke="#d27447" strokeWidth="2.6" />
          </g>
        )}
        {look.hat === "beanie" && (
          <g stroke={INK} strokeWidth="1.7">
            <circle cx="50" cy="11" r="4.5" fill="#f6ead4" />
            <path d="M28 29c2-11 10-17 22-17s20 6 22 17z" fill={look.bag} />
            <rect x="26" y="25" width="48" height="7" rx="3.5" fill={look.bag} />
          </g>
        )}
        {look.hat === "beret" && (
          <g stroke={INK} strokeWidth="1.7">
            <path d="M25 27c2-11 17-15 30-13 11 2 18 7 18 14-12 3-34 3-48-1z" fill={look.bag} />
            <path d="M48 13l2-4" strokeWidth="2.2" />
          </g>
        )}
        {look.hat === "crown" && (
          <g stroke={INK} strokeWidth="1.6">
            <path d="M33 25l3-11 8 6 6-9 6 9 8-6 3 11z" fill="#f5b841" />
          </g>
        )}
      </g>

      {/* Cute 4-Legged Travel Companion Pet (Corgi / Cat) */}
      {!face && pet === "corgi" && (
        <g transform="translate(86, 108)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <ellipse cx="15" cy="18" rx="11" ry="8" fill="#d9874c" />
          <ellipse cx="14" cy="21" rx="8" ry="5" fill="#fffaf0" stroke="none" />
          <rect x="8" y="22" width="4" height="8" rx="2" fill="#fffaf0" />
          <rect x="19" y="22" width="4" height="8" rx="2" fill="#fffaf0" />
          <path d="M24 14q6-4 5-9" fill="none" stroke="#d9874c" strokeWidth="3.5" strokeLinecap="round" />
          {/* Bandana */}
          <path d="M4 15l7 5 6-5z" fill="#33534c" />
          {/* Head & Ears */}
          <path d="M3 7 L1 -2 L8 4 Z" fill="#d9874c" />
          <path d="M16 7 L18 -2 L11 4 Z" fill="#d9874c" />
          <circle cx="9.5" cy="10" r="7.5" fill="#d9874c" />
          <ellipse cx="9.5" cy="12.5" rx="5.5" ry="4" fill="#fffaf0" stroke="none" />
          <circle cx="7" cy="9.5" r="1.1" fill={INK} stroke="none" />
          <circle cx="12" cy="9.5" r="1.1" fill={INK} stroke="none" />
          <ellipse cx="9.5" cy="11.8" rx="1.6" ry="1.1" fill={INK} stroke="none" />
        </g>
      )}
      {!face && pet === "cat" && (
        <g transform="translate(88, 110)" stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M21 20c5-1 8-6 6-12" fill="none" stroke="#e49b57" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="13" cy="19" rx="8.5" ry="9" fill="#e49b57" />
          <ellipse cx="13" cy="21" rx="4.5" ry="5.5" fill="#fffaf0" stroke="none" />
          <path d="M7 7 L5 0 L11 5 Z" fill="#e49b57" />
          <path d="M19 7 L21 0 L15 5 Z" fill="#e49b57" />
          <circle cx="13" cy="10" r="6.8" fill="#e49b57" />
          <circle cx="10.5" cy="9.5" r="1.1" fill={INK} stroke="none" />
          <circle cx="15.5" cy="9.5" r="1.1" fill={INK} stroke="none" />
          <path d="M12 12l1 1 1-1" fill="none" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}

// Crisp miniature editorial SVG icons for each wardrobe option tile (matches reference sheet!)
export function WardrobeItemIcon({ partKey, value, color = "#d27447" }) {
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
