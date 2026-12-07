import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

const INK = "#1c2e38";
const HAIR = "#263541";

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };

  return (
    <svg
      {...rest}
      viewBox={face ? "14 6 72 72" : "0 0 100 124"}
      aria-hidden="true"
      className={`traveler-art ${walking ? "traveler-walking" : ""} ${className}`.trim()}
    >
      {/* Subtle Background Aura Decorations (full-body mode) */}
      {!face && look.aura === "sakura" && (
        <g opacity="0.85" aria-hidden="true">
          <ellipse cx="14" cy="28" rx="4.2" ry="2.4" transform="rotate(-26 14 28)" fill="#f7a8b8" />
          <ellipse cx="87" cy="40" rx="4" ry="2.3" transform="rotate(28 87 40)" fill="#f48fa6" />
          <ellipse cx="17" cy="96" rx="3.4" ry="2" transform="rotate(18 17 96)" fill="#f9bfd0" />
          <ellipse cx="84" cy="92" rx="3.4" ry="2" transform="rotate(-16 84 92)" fill="#f7a8b8" />
        </g>
      )}
      {!face && look.aura === "aurora" && (
        <g fill="none" strokeLinecap="round" opacity="0.55" aria-hidden="true">
          <path d="M10 20q22-12 40-4t40-4" stroke="#45d3b5" strokeWidth="3.2" />
          <path d="M12 29q22-9 40-3t34-3" stroke="#7c8cff" strokeWidth="2.2" />
          <circle cx="86" cy="20" r="2" fill="#99f6e4" />
          <circle cx="15" cy="38" r="1.6" fill="#c4b5fd" />
        </g>
      )}
      {!face && look.aura === "gold" && (
        <g aria-hidden="true">
          <path d="M15 22l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#f5b841" />
          <path d="M85 30l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" fill="#f37549" />
          <circle cx="83" cy="90" r="2.2" fill="#f7c85c" opacity="0.88" />
          <circle cx="17" cy="88" r="1.9" fill="#f5b841" opacity="0.82" />
        </g>
      )}

      {/* Soft ground shadow */}
      {!face && <ellipse cx="50" cy="117" rx="22" ry="3.8" fill={INK} opacity=".12" />}

      <g className="traveler-character" strokeLinecap="round" strokeLinejoin="round">
        {/* Back hair for bob / wave */}
        {look.hair === "bob" && (
          <path
            d="M22 44c0-17 12-27 28-27s28 10 28 27l3 21c-3 4-9 5-13 2l-2-11H34l-2 11c-4 3-10 2-13-2z"
            fill={HAIR}
          />
        )}
        {look.hair === "bun" && (
          <circle cx="50" cy="11" r="8.5" fill={HAIR} stroke={INK} strokeWidth="1.6" />
        )}

        {/* Full-body clothing & gear */}
        {!face && (
          <>
            {/* Backpack peeking behind shoulders */}
            <rect
              x="26"
              y="66"
              width="48"
              height="27"
              rx="10"
              fill={look.bag}
              stroke={INK}
              strokeWidth="1.8"
            />
            <rect x="29" y="79" width="42" height="10" rx="5" fill={INK} opacity=".12" />

            {/* Legs & cute sneakers */}
            <rect x="37" y="94" width="10.5" height="17" rx="5" fill="#2f4554" stroke={INK} strokeWidth="1.6" />
            <rect x="52.5" y="94" width="10.5" height="17" rx="5" fill="#2f4554" stroke={INK} strokeWidth="1.6" />
            <path
              d="M34 111c0-3.5 3.5-5 8.5-5h4c2 0 3 1.4 3 3.5v4c0 1.4-1.1 2.2-2.6 2.2H36.5c-1.5 0-2.5-.9-2.5-2.2z"
              fill="#fff8eb"
              stroke={INK}
              strokeWidth="1.6"
            />
            <path
              d="M50.5 109.5c0-2.1 1-3.5 3-3.5h4c5 0 8.5 1.5 8.5 5v2.5c0 1.3-1 2.2-2.5 2.2H53.1c-1.5 0-2.6-.8-2.6-2.2z"
              fill="#fff8eb"
              stroke={INK}
              strokeWidth="1.6"
            />
            <path d="M35.5 113.5h12.5M52 113.5h12.5" stroke={look.bag} strokeWidth="1.8" />

            {/* Cute stubby arms */}
            <path
              d="M32 72c-6 3-8 10-5 15 2 3 6 3 8 0"
              fill={look.top}
              stroke={INK}
              strokeWidth="1.8"
            />
            <circle cx="29" cy="87" r="4" fill={look.skin} stroke={INK} strokeWidth="1.5" />
            <path
              d="M68 72c6 3 8 10 5 15-2 3-6 3-8 0"
              fill={look.top}
              stroke={INK}
              strokeWidth="1.8"
            />
            <circle cx="71" cy="87" r="4" fill={look.skin} stroke={INK} strokeWidth="1.5" />

            {/* Torso / Cozy Travel Top */}
            <path
              d="M33 70c0-5 7-8 17-8s17 3 17 8l3 24c0 3-4 5-10 5H40c-6 0-10-2-10-5z"
              fill={look.top}
              stroke={INK}
              strokeWidth="1.8"
            />
            {/* Backpack straps over shoulders */}
            <path d="M38 64l-2 26M62 64l2 26" stroke={look.bag} strokeWidth="3.8" />
            <path d="M38 64l-2 26M62 64l2 26" stroke={INK} strokeOpacity=".22" strokeWidth="1" />
            {/* Collar detail */}
            <path d="M44 64q6 5 12 0" fill="none" stroke={INK} strokeOpacity=".28" strokeWidth="1.5" />

            {/* Scarf trailing tail */}
            {look.accessory === "scarf" && (
              <g>
                <path d="M55 69c3 6 3 13 1 19l8-1.5c1.5-6 1-12-1.5-17.5z" fill="#e25d36" stroke={INK} strokeWidth="1.4" />
                <path d="M58 84l.5 3.5M61.5 83.5l.5 3.5" stroke="#fff6e3" strokeWidth="1.3" />
              </g>
            )}

            {/* Retro Film Camera */}
            {look.accessory === "camera" && (
              <g>
                <path d="M38 65 L54 81" fill="none" stroke="#334155" strokeWidth="2" />
                <rect x="44" y="75" width="16" height="11" rx="3" fill="#23323d" stroke={INK} strokeWidth="1.4" />
                <rect x="47" y="72.8" width="5" height="2.4" rx="1" fill="#cbd5e1" />
                <circle cx="52" cy="80.5" r="3.4" fill="#111827" stroke="#f8fafc" strokeWidth="1.2" />
                <circle cx="53" cy="79.6" r="1" fill="#38bdf8" />
              </g>
            )}
          </>
        )}

        {/* Scarf collar (face & body) */}
        {look.accessory === "scarf" && (
          <path
            d="M34 62q16 7 32 0c2 3 1 7-2 8.5q-14 5-28 0c-3-1.5-4-5.5-2-8.5z"
            fill="#f37549"
            stroke={INK}
            strokeWidth="1.5"
          />
        )}

        {/* Ears */}
        <circle cx="24.5" cy="44" r="5" fill={look.skin} stroke={INK} strokeWidth="1.7" />
        <circle cx="75.5" cy="44" r="5" fill={look.skin} stroke={INK} strokeWidth="1.7" />

        {/* Big Cute Chibi Head */}
        <rect
          x="25"
          y="19"
          width="50"
          height="46"
          rx="23"
          fill={look.skin}
          stroke={INK}
          strokeWidth="1.9"
        />
        {/* Subtle chin warmth */}
        <path d="M33 58q17 6 34 0" fill="none" stroke="#8d4335" strokeOpacity=".12" strokeWidth="2.5" />

        {/* Front Hair Styles */}
        {look.hair === "crop" && (
          <path
            d="M24 39c0-15 11-23 26-23s26 8 26 23c-4-5-9-9-15-10-4 4-10 5-17 4-6 4-14 5-20 6z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {look.hair === "wave" && (
          <path
            d="M23 41c-1-16 11-25 27-25s28 9 27 25c-4-6-9-9-15-9-4 5-11 6-18 3-6 5-15 6-21 6z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {look.hair === "bob" && (
          <path
            d="M24 41c0-16 11-24 26-24s26 8 26 24c-6-4-11-8-14-12-6 6-16 8-25 7-4 3-9 5-13 5z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {look.hair === "spiky" && (
          <path
            d="M24 39c-1-10 4-19 10-22l4 4 6-9 6 6 7-8 4 8 9-4-2 9 7 2c2 5 2 10 1 14-5-5-11-8-18-9-5 4-12 5-19 3-5 3-10 5-15 6z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {look.hair === "bun" && (
          <path
            d="M24 39c1-14 12-22 26-22s25 8 26 22c-6-5-13-8-26-8s-20 3-26 8z"
            fill={HAIR}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {/* Hair gloss */}
        <path d="M36 24q12-6 25-3" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="2.4" />

        {/* Expressive Cute Face */}
        <ellipse cx="39.5" cy="44" rx="2.9" ry="3.4" fill={INK} />
        <ellipse cx="60.5" cy="44" rx="2.9" ry="3.4" fill={INK} />
        <circle cx="40.6" cy="42.7" r="1.1" fill="#ffffff" />
        <circle cx="61.6" cy="42.7" r="1.1" fill="#ffffff" />

        {/* Rosy cheeks */}
        <ellipse cx="33.5" cy="50" rx="4.4" ry="2.2" fill="#f0836c" opacity=".55" />
        <ellipse cx="66.5" cy="50" rx="4.4" ry="2.2" fill="#f0836c" opacity=".55" />

        {/* Friendly smile */}
        <path d="M45 52q5 4.8 10 0" fill="none" stroke={INK} strokeWidth="2.1" />

        {/* Round Glasses */}
        {look.accessory === "glasses" && (
          <g fill="none" stroke={INK} strokeWidth="1.8">
            <circle cx="39.5" cy="44" r="6.6" fill="#ffffff" fillOpacity="0.22" />
            <circle cx="60.5" cy="44" r="6.6" fill="#ffffff" fillOpacity="0.22" />
            <path d="M46.2 44h7.6" />
          </g>
        )}

        {/* Sunglasses */}
        {look.accessory === "sunglasses" && (
          <g>
            <rect x="31.5" y="38.5" width="15.5" height="10.5" rx="4" fill="#142b35" stroke={INK} strokeWidth="1.5" />
            <rect x="53" y="38.5" width="15.5" height="10.5" rx="4" fill="#142b35" stroke={INK} strokeWidth="1.5" />
            <path d="M47 43h6" stroke={INK} strokeWidth="2" />
            <path d="M35 42l5-1.5M56.5 42l5-1.5" stroke="#ffffff" strokeWidth="1.3" opacity="0.45" />
          </g>
        )}

        {/* Travel Headphones */}
        {look.accessory === "headphones" && (
          <g>
            <path d="M23 41C23 20 35 12 50 12s27 8 27 29" fill="none" stroke="#142b35" strokeWidth="3.8" />
            <rect x="18" y="37" width="7.5" height="14" rx="3.8" fill="#f37549" stroke={INK} strokeWidth="1.5" />
            <rect x="74.5" y="37" width="7.5" height="14" rx="3.8" fill="#f37549" stroke={INK} strokeWidth="1.5" />
          </g>
        )}

        {/* Hats */}
        {look.hat === "cap" && (
          <g>
            <path d="M24 30c2-12 12-18 26-18s24 6 26 18z" fill={look.bag} stroke={INK} strokeWidth="1.7" />
            <path d="M24 30q26 5 52 0l8 3.5q0 3.5-8 3.5-26 2-52-3z" fill={look.bag} stroke={INK} strokeWidth="1.6" />
            <path d="M41 18q9-3 18 0" fill="none" stroke="#fff6e3" strokeWidth="1.8" opacity=".65" />
          </g>
        )}

        {look.hat === "bucket" && (
          <g>
            <path d="M29 16q21-7 42 0l5 13H24z" fill={look.bag} stroke={INK} strokeWidth="1.7" />
            <path d="M18 32q32 7 64 0l-5-4q-27 5-54 0z" fill={look.bag} stroke={INK} strokeWidth="1.6" />
            <path d="M28 28q22 3 44 0" fill="none" stroke="#fff6e3" strokeWidth="1.6" opacity=".65" />
          </g>
        )}

        {look.hat === "beanie" && (
          <g>
            <circle cx="50" cy="10" r="4.8" fill="#fff6e3" stroke={INK} strokeWidth="1.5" />
            <path d="M25 29c2-13 12-18 25-18s23 5 25 18z" fill={look.bag} stroke={INK} strokeWidth="1.7" />
            <rect x="23" y="25" width="54" height="7.5" rx="3.8" fill="#fff6e3" stroke={INK} strokeWidth="1.5" />
            <path d="M36 26v5.5M46 26v5.5M56 26v5.5M65 26v5.5" stroke={INK} strokeOpacity=".2" strokeWidth="1.2" />
          </g>
        )}

        {look.hat === "beret" && (
          <g>
            <path d="M48 11l3-3" stroke={INK} strokeWidth="2" />
            <path
              d="M23 28c-2-10 11-17 28-16 17 1 27 8 24 16-14 4-38 4-52 0z"
              fill="#8b2635"
              stroke={INK}
              strokeWidth="1.7"
            />
            <path d="M28 28q22 3 44 0" fill="none" stroke={INK} strokeWidth="2" />
          </g>
        )}

        {look.hat === "crown" && (
          <g>
            <path
              d="M32 23l-2-12 10 6 10-10 10 10 10-6-2 12z"
              fill="#f4b942"
              stroke="#9a6700"
              strokeWidth="1.5"
            />
            <circle cx="50" cy="17" r="2.4" fill="#f37549" />
            <circle cx="39" cy="18.5" r="1.7" fill={INK} />
            <circle cx="61" cy="18.5" r="1.7" fill={INK} />
          </g>
        )}
      </g>
    </svg>
  );
}
