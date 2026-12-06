import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

const INK = "#233745";

const HAIR_PATHS = {
  crop: "M30 42C23 27 29 16 41 12c12-5 28-3 36 7 5 6 6 14 3 20-4-2-9-8-11-14-8 8-20 11-31 9l-4 10z",
  wave: "M29 43c-6-5-9-13-4-20 2-5 6-8 11-8 7-10 23-12 32-5 10 1 16 8 15 17 0 4-1 8-3 12-5-2-8-6-10-12-6 7-14 7-22 2-2 5-8 8-13 8l-1 9z",
  bob: "M22 46c-2-22 9-36 27-38 21-3 35 8 36 27l3 20c-4 5-10 7-17 4l6-21c-12-2-21-6-26-12-3 8-9 12-16 14l1 19c-7 1-14-2-16-7z",
  spiky: "M27 42c-5-8-4-19 2-26l4 5 7-11 7 7 9-10 5 9 11-6-2 11 9 2c5 6 5 15 1 23-5-3-9-8-11-13-6 6-14 8-23 5-5 4-9 6-12 10l-3 5z",
  bun: "M29 42c-4-15 4-28 19-30 16-2 29 5 33 21-4-2-9-7-11-12-8 6-20 8-31 6l-5 11-5 4z",
};

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };
  const hairPath = HAIR_PATHS[look.hair] || HAIR_PATHS.wave;

  return (
    <svg
      {...rest}
      viewBox={face ? "17 1 75 73" : "0 0 108 151"}
      aria-hidden="true"
      className={`traveler-art ${walking ? "traveler-walking" : ""} ${className}`.trim()}
    >
      {/* Subtle Background Aura Decorations (full-body mode) */}
      {!face && look.aura === "sakura" && (
        <g opacity="0.82" aria-hidden="true">
          <ellipse cx="16" cy="34" rx="4" ry="2.4" transform="rotate(-24 16 34)" fill="#f7a8b8" />
          <ellipse cx="92" cy="48" rx="4.2" ry="2.5" transform="rotate(28 92 48)" fill="#f48fa6" />
          <ellipse cx="22" cy="116" rx="3.5" ry="2" transform="rotate(18 22 116)" fill="#f9bfd0" />
          <ellipse cx="89" cy="108" rx="3.4" ry="2" transform="rotate(-15 89 108)" fill="#f7a8b8" />
        </g>
      )}
      {!face && look.aura === "aurora" && (
        <g fill="none" strokeLinecap="round" opacity="0.55" aria-hidden="true">
          <path d="M12 24q20-16 42-6t42-4" stroke="#45d3b5" strokeWidth="3.5" />
          <path d="M14 33q24-12 44-4t36-3" stroke="#7c8cff" strokeWidth="2.4" />
          <circle cx="91" cy="24" r="2" fill="#99f6e4" />
          <circle cx="17" cy="44" r="1.6" fill="#c4b5fd" />
        </g>
      )}
      {!face && look.aura === "gold" && (
        <g aria-hidden="true">
          <path d="M18 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f5b841" />
          <path d="M90 36l1.7 4 4 1.7-4 1.7-1.7 4-1.7-4-4-1.7 4-1.7z" fill="#f37549" />
          <path d="M88 106l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#f5b841" />
          <circle cx="20" cy="110" r="2.2" fill="#f7c85c" opacity="0.85" />
        </g>
      )}

      {!face && <ellipse cx="55" cy="144" rx="33" ry="4" fill={INK} opacity=".12" />}

      <g className="traveler-character" strokeLinecap="round" strokeLinejoin="round">
        {/* Top Bun behind/above crown if hair === bun */}
        {look.hair === "bun" && (
          <circle cx="51" cy="10" r="9.5" fill="#263643" stroke="#1b2832" strokeWidth="1.2" />
        )}

        {!face && (
          <>
            <g className="traveler-arm traveler-arm-back">
              <path d="M65 74q11 7 15 18" fill="none" stroke={look.skin} strokeWidth="9" />
              <path d="M64 70q8 2 13 9l-8 7-9-7z" fill={look.top} />
            </g>

            <g className="traveler-leg traveler-leg-back">
              <path d="M51 98q0 15-9 33" fill="none" stroke="#47636f" strokeWidth="12" />
              <path d="M37 131c5-1 10 1 13 5l-2 5H32c-3-2-2-6 5-10Z" fill="#d8d2c5" />
              <path d="M31 139h18" stroke="#50606a" strokeWidth="2" />
            </g>

            <g className="traveler-leg traveler-leg-front">
              <path d="M59 101q10 14 11 33" fill="none" stroke="#293f50" strokeWidth="13" />
              <path d="M64 132c4 0 9 0 12 2l8 4c2 2 0 5-4 5H63z" fill="#fff2de" />
              <path d="M63 142h19" stroke="#50606a" strokeWidth="2" />
              <path d="m77 136-4 2" stroke={look.bag} strokeWidth="2" />
            </g>

            {/* Backpack */}
            <path d="M38 66c-15-6-24 2-25 15l-2 16c0 7 7 11 16 10l15-5z" fill={look.bag} />
            <path d="M14 83c4-4 10-3 15-2l-2 18q-10 4-15-2z" fill={INK} opacity=".17" />
            <path d="M16 91q5-3 11-2" fill="none" stroke="#fff5db" strokeWidth="1.5" opacity=".7" />

            {/* Shirt / Jacket */}
            <path
              d="M41 63q13-6 25 0c7 4 9 12 7 21l-4 19q-16 7-34 0l-2-22c-1-9 2-15 8-18z"
              fill={look.top}
              stroke={INK}
              strokeOpacity=".12"
            />
            <path d="M53 66q4 9 12 3M61 97q6 2 9-1" fill="none" stroke={INK} strokeWidth="1.5" opacity=".23" />
            <path d="M41 65q-8 10-5 33" fill="none" stroke={look.bag} strokeWidth="5" />

            {/* Cozy Scarf accessory (neck wrap + trailing tail) */}
            {look.accessory === "scarf" && (
              <g>
                <path d="M55 71c4 9 4 17 2 24l9-2c2-7 1-14-2-21z" fill="#d95d39" stroke={INK} strokeOpacity=".18" strokeWidth="1" />
                <path d="M59 89l1 5M63 88l1 5" stroke="#fff5db" strokeWidth="1.4" />
              </g>
            )}

            {/* Film Camera accessory (crossbody strap + retro camera) */}
            {look.accessory === "camera" && (
              <g>
                <path d="M40 65 L61 88" fill="none" stroke="#334155" strokeWidth="2.4" />
                <rect x="52" y="81" width="16" height="11" rx="2.6" fill="#2b3742" stroke="#e2e8f0" strokeWidth="1" />
                <rect x="55" y="79" width="5" height="2.5" rx="1" fill="#cbd5e1" />
                <circle cx="60" cy="86.5" r="3.4" fill="#111827" stroke="#f8fafc" strokeWidth="1.2" />
                <circle cx="60.8" cy="85.8" r="1" fill="#38bdf8" opacity="0.8" />
              </g>
            )}

            <g className="traveler-arm traveler-arm-front">
              <path d="M41 77q6 14 14 12l12-5" fill="none" stroke={look.skin} strokeWidth="8" />
              <path d="M42 72q8 1 9 11l-9 5q-8-7-7-12z" fill={look.top} stroke={INK} strokeOpacity=".12" />
            </g>
          </>
        )}

        {/* Scarf collar (visible in both face & full-body) */}
        {look.accessory === "scarf" && (
          <path
            d="M36 65q18 8 35-1c2 4 1 8-3 10q-16 6-33-1c-3-2-2-6 1-8z"
            fill="#f37549"
            stroke={INK}
            strokeOpacity=".2"
            strokeWidth="1.2"
          />
        )}

        {/* Head & Face */}
        <path
          d="M29 39C27 24 36 15 50 13c18-3 30 5 32 22l1 13c-1 12-10 21-24 22-13 1-24-5-28-16-6 1-10-3-10-8s3-9 8-7Z"
          fill={look.skin}
        />
        <path d="M21 46q2 7 9 7c4 10 13 16 25 17-13 1-26-5-30-16-3-1-4-4-4-8Z" fill="#8d4335" opacity=".18" />

        {/* Hair */}
        <path d={hairPath} fill="#263643" />
        <path d="M32 23q10-12 27-10" fill="none" stroke="#6f7f86" strokeWidth="2.8" opacity=".34" />
        <path d="M28 47q-3-5 2-4" fill="none" stroke="#8d4335" strokeWidth="1.6" opacity=".58" />

        {/* Eyebrows, Eyes, Blush, Smile */}
        <path d="M48 40q3-2 7-1m14 0q3-2 6 0" fill="none" stroke={INK} strokeWidth="1.7" />
        <ellipse cx="53" cy="46" rx="2.6" ry="3.2" fill={INK} />
        <ellipse cx="73" cy="45" rx="2.4" ry="3" fill={INK} />
        <circle cx="53.7" cy="45" r=".8" fill="#fff6e3" />
        <circle cx="73.6" cy="44" r=".7" fill="#fff6e3" />
        <ellipse cx="46" cy="53" rx="4.7" ry="2.1" fill="#dc7464" opacity=".64" />
        <ellipse cx="78" cy="51" rx="3.1" ry="1.7" fill="#dc7464" opacity=".55" />
        <path d="M58 54q5 2 11-1c-1 5-7 8-11 1Z" fill="#7c3d39" />
        <path d="m60 54 7-.7" stroke="#fff6e3" strokeWidth="1.5" />

        {/* Round Glasses */}
        {look.accessory === "glasses" && (
          <g fill="none" stroke="#2c3e50" strokeWidth="1.9">
            <circle cx="53.5" cy="46" r="6.4" fill="#ffffff" fillOpacity="0.16" />
            <circle cx="73" cy="45" r="6" fill="#ffffff" fillOpacity="0.16" />
            <path d="M60 45.5q3.5-1.5 7 0" />
            <path d="M32 45l15 1" strokeWidth="1.5" />
          </g>
        )}

        {/* Cool Sunglasses */}
        {look.accessory === "sunglasses" && (
          <g>
            <rect x="46" y="40.5" width="14.5" height="10.2" rx="3.6" fill="#142b35" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="65.5" y="39.8" width="14" height="10" rx="3.6" fill="#142b35" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M60.5 44h5" stroke="#0f172a" strokeWidth="1.8" />
            <path d="M32 44l14 1" stroke="#0f172a" strokeWidth="1.8" />
            <path d="M49 43.5l5-1.5M68.5 42.5l4.5-1.4" stroke="#ffffff" strokeWidth="1.2" opacity="0.45" />
          </g>
        )}

        {/* Travel Headphones */}
        {look.accessory === "headphones" && (
          <g>
            <path
              d="M27 38C28 14 44 6 58 7c13 1 23 11 23 28"
              fill="none"
              stroke="#142b35"
              strokeWidth="4.2"
            />
            <rect x="21" y="37" width="8" height="15" rx="4" fill="#f37549" stroke="#142b35" strokeWidth="1.5" />
            <rect x="78" y="34" width="6.5" height="13" rx="3.2" fill="#f37549" stroke="#142b35" strokeWidth="1.5" />
          </g>
        )}

        {/* Hats */}
        {look.hat === "cap" && (
          <>
            <path d="M24 30C25 13 35 6 50 5c15-1 24 6 29 20-15 5-35 6-55 5Z" fill={look.bag} />
            <path
              d="M27 30q28 2 51-7l12 5q3 3-4 6-16 3-31-2z"
              fill={look.bag}
              stroke={INK}
              strokeOpacity=".24"
              strokeWidth="1.5"
            />
            <path d="M43 11q6-3 13-3" fill="none" stroke="#fff5db" strokeWidth="2" opacity=".65" />
          </>
        )}

        {look.hat === "bucket" && (
          <>
            <path d="M32 11q19-8 37-1l9 17-53 6z" fill={look.bag} />
            <path
              d="M25 27q27 5 51-4l9 9q0 6-14 8-25 4-53-3z"
              fill={look.bag}
              stroke={INK}
              strokeWidth="1.5"
              strokeOpacity=".24"
            />
            <path d="M32 27q23 2 41-5" fill="none" stroke="#fff5db" strokeWidth="2" opacity=".65" />
          </>
        )}

        {look.hat === "beanie" && (
          <g>
            <circle cx="51" cy="7" r="5" fill="#fff5db" stroke={INK} strokeOpacity=".2" strokeWidth="1.2" />
            <path d="M26 27c2-14 14-20 27-20 13 0 23 7 25 20z" fill={look.bag} stroke={INK} strokeOpacity=".2" strokeWidth="1.2" />
            <rect x="24" y="24" width="56" height="8" rx="4" fill="#fff5db" stroke={INK} strokeOpacity=".22" strokeWidth="1.2" />
            <path d="M38 25v6M49 25v6M60 25v6M70 25v6" stroke={INK} strokeOpacity=".16" strokeWidth="1.3" />
          </g>
        )}

        {look.hat === "beret" && (
          <g>
            <path d="M48 6l4-3" stroke="#142b35" strokeWidth="2" />
            <path
              d="M24 27c-3-10 10-20 30-19 19 1 28 9 24 18-16 4-36 5-54 1z"
              fill="#8b2635"
              stroke={INK}
              strokeOpacity=".25"
              strokeWidth="1.4"
            />
            <path d="M31 27q22 3 43-2" fill="none" stroke="#263643" strokeWidth="2.5" />
          </g>
        )}

        {look.hat === "crown" && (
          <g>
            <path
              d="M31 24l-2-15 12 7 11-12 10 12 12-7-3 15z"
              fill="#f4b942"
              stroke="#9a6700"
              strokeWidth="1.5"
            />
            <circle cx="52" cy="17" r="2.6" fill="#f37549" />
            <circle cx="38" cy="19" r="1.8" fill="#142b35" />
            <circle cx="65" cy="19" r="1.8" fill="#142b35" />
          </g>
        )}
      </g>
    </svg>
  );
}
