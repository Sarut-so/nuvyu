import React from "react";
import { DEFAULT_LOOK } from "../data/travelerRpg.js";

// Flat-shaded editorial cartoon vector style (lineless color-blocking + warm shading,
// expressive eyes with sclera, rosy nose bridge, sculpted hair, and tailored travel jacket).
const HAIR_DARK = "#26333d";
const HAIR_LIGHT = "#3c4d5b";
const SHADE = "#8c3d2b";
const PANTS = "#243442";
const PANTS_SHADE = "#1a2732";
const SHOE = "#1f252b";

export default function TravelerAvatar({
  look: rawLook,
  face = false,
  walking = false,
  pose = "default",
  className = "",
  ...rest
}) {
  const look = { ...DEFAULT_LOOK, ...(rawLook || {}) };
  const activePose = face ? "default" : pose;
  const bodyTransform =
    activePose === "stride"
      ? "rotate(-3 50 96)"
      : activePose === "peace"
        ? "rotate(2.5 50 100)"
        : activePose === "wave"
          ? "rotate(-2.5 50 98)"
          : undefined;

  return (
    <svg
      {...rest}
      viewBox={face ? "16 6 68 68" : activePose === "default" ? "0 0 100 144" : "-10 0 120 146"}
      aria-hidden="true"
      className={`traveler-art ${walking ? "traveler-walking" : ""} ${activePose !== "default" ? `traveler-pose-${activePose}` : ""} ${className}`.trim()}
    >
      {/* Subtle Background Aura Decorations (full-body mode) */}
      {!face && look.aura === "sakura" && (
        <g opacity="0.85" aria-hidden="true">
          <ellipse cx="13" cy="30" rx="4.2" ry="2.3" transform="rotate(-24 13 30)" fill="#f7a8b8" />
          <ellipse cx="87" cy="42" rx="4" ry="2.2" transform="rotate(26 87 42)" fill="#f48fa6" />
          <ellipse cx="16" cy="112" rx="3.4" ry="2" transform="rotate(18 16 112)" fill="#f9bfd0" />
          <ellipse cx="85" cy="108" rx="3.3" ry="1.9" transform="rotate(-16 85 108)" fill="#f7a8b8" />
        </g>
      )}
      {!face && look.aura === "aurora" && (
        <g fill="none" strokeLinecap="round" opacity="0.55" aria-hidden="true">
          <path d="M10 22q20-12 40-4t40-4" stroke="#45d3b5" strokeWidth="3.2" />
          <path d="M12 31q20-9 40-3t34-3" stroke="#7c8cff" strokeWidth="2.2" />
          <circle cx="86" cy="22" r="2" fill="#99f6e4" />
          <circle cx="15" cy="40" r="1.6" fill="#c4b5fd" />
        </g>
      )}
      {!face && look.aura === "gold" && (
        <g aria-hidden="true">
          <path d="M15 24l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" fill="#f5b841" />
          <path d="M85 32l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z" fill="#f37549" />
          <circle cx="83" cy="106" r="2.2" fill="#f7c85c" opacity="0.88" />
          <circle cx="17" cy="104" r="1.9" fill="#f5b841" opacity="0.82" />
        </g>
      )}

      {/* Soft flat ground shadow */}
      {!face && (
        <ellipse
          cx="50"
          cy="138"
          rx={activePose === "stride" ? 31 : 26}
          ry="4.5"
          fill="#182732"
          opacity=".18"
        />
      )}

      <g className="traveler-character" transform={bodyTransform}>
        {/* Back hair silhouette for bob / bun */}
        {look.hair === "bob" && (
          <path
            d="M24 44c-1-17 10-28 26-28s27 11 26 28l3 20c-4 3-9 4-13 2l-2-12H36l-2 12c-4 2-9 1-13-2z"
            fill={HAIR_DARK}
          />
        )}
        {look.hair === "bun" && (
          <g>
            <circle cx="50" cy="12" r="8.5" fill={HAIR_DARK} />
            <path d="M45 9q5-4 10 0" fill="none" stroke={HAIR_LIGHT} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {/* Full-body tailored editorial outfit */}
        {!face && (
          <>
            {/* Backpack peeking behind */}
            <rect x="23" y="68" width="54" height="34" rx="11" fill={look.bag} />
            <rect x="25" y="84" width="50" height="14" rx="6" fill="#182732" opacity=".16" />

            {/* Dynamic Legs & Sleek Editorial Boots per pose */}
            {activePose === "stride" ? (
              <g>
                <path d="M36 105 L26 131 L36 133 L47 106 Z" fill={PANTS} />
                <path d="M52 105 L65 128 L74 124 L61 103 Z" fill={PANTS_SHADE} />
                <path d="M23 129h14v5.2c0 1.4-1 2.2-2.5 2.2H22c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.6 4.5-4.6z" fill={SHOE} />
                <path d="M62 124l13-5c2.8-1 5.4.6 6.3 3 .5 1.5-.1 3-2.4 3.8l-12.5 4.6c-1.4.5-2.6 0-3.1-1.3z" fill={SHOE} />
                <path d="M19.5 135h16M64 130l14-5" stroke={look.bag} strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
              </g>
            ) : activePose === "peace" || activePose === "camera" ? (
              <g>
                <path d="M36 105 L31 131 L41 131 L46 105 Z" fill={PANTS} />
                <path d="M54 105 L59 131 L69 131 L64 105 Z" fill={PANTS_SHADE} />
                <path d="M28 129h14v5.5c0 1.4-1 2.2-2.5 2.2H26.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M58 129h14c3 0 5 2.3 5 4.9 0 1.6-1 2.8-3.5 2.8H60.5c-1.5 0-2.5-.8-2.5-2.2z" fill={SHOE} />
                <path d="M24 135.2h17M59 135.2h17" stroke={look.bag} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
              </g>
            ) : activePose === "wave" ? (
              <g>
                <path d="M37 105 L35 131 L45 131 L47 105 Z" fill={PANTS} />
                <path d="M53 105 L61 129 L70 127 L62 104 Z" fill={PANTS_SHADE} />
                <path d="M32 129h14v5.5c0 1.4-1 2.2-2.5 2.2H30.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M59 126l13-2c3-.4 5.2 1.6 5.6 4.1.2 1.6-.6 2.9-3.1 3.3l-12.5 2c-1.5.2-2.6-.5-2.8-1.9z" fill={SHOE} />
                <path d="M28 135.2h17M61 132.5l15-2.3" stroke={look.bag} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
              </g>
            ) : (
              <g>
                <path d="M36 105h11l-1 26h-9z" fill={PANTS} />
                <path d="M53 105h11l1 26h-9z" fill={PANTS_SHADE} />
                <path d="M34 129h14v5.5c0 1.4-1 2.2-2.5 2.2H32.5c-2.5 0-3.5-1.2-3.5-2.8 0-2.6 2-4.9 5-4.9z" fill={SHOE} />
                <path d="M52 129h14c3 0 5 2.3 5 4.9 0 1.6-1 2.8-3.5 2.8H54.5c-1.5 0-2.5-.8-2.5-2.2z" fill={SHOE} />
                <path d="M30 135.2h17M53 135.2h17" stroke={look.bag} strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
              </g>
            )}

            {/* Back/Side Coat Sleeves per pose */}
            {activePose === "stride" && (
              <g>
                {/* Left arm gripping strap / forward swing */}
                <path d="M32 71c-10 4-15 11-12 20 2 5 8 7 13 4l4-10z" fill={look.top} />
                <path d="M32 71c-10 4-15 11-12 20 2 5 8 7 13 4l4-10z" fill="#182732" opacity=".1" />
                <circle cx="33" cy="91" r="4.6" fill={look.skin} />
                {/* Right arm swinging back/out */}
                <path d="M68 71c10 4 17 12 18 22 0 4-3 7-7 6l-10-16z" fill={look.top} />
                <path d="M68 71c10 4 17 12 18 22 0 4-3 7-7 6l-10-16z" fill="#182732" opacity=".1" />
                <circle cx="83" cy="96" r="4.6" fill={look.skin} />
              </g>
            )}

            {activePose === "peace" && (
              <g>
                {/* Left arm akimbo on hip */}
                <path d="M32 71c-12 5-16 14-10 23 3 4 8 6 13 4l-1-9c-4 0-5-4-2-7z" fill={look.top} />
                <path d="M32 71c-12 5-16 14-10 23 3 4 8 6 13 4l-1-9c-4 0-5-4-2-7z" fill="#182732" opacity=".1" />
                <circle cx="33" cy="94" r="4.4" fill={look.skin} />
                {/* Right arm raised flashing V Peace Sign */}
                <path d="M67 73c10-1 17-7 19-18 1-4-2-7-6-7-3 0-5 2-6 6-1 5-4 8-8 9z" fill={look.top} />
                <path d="M67 73c10-1 17-7 19-18 1-4-2-7-6-7-3 0-5 2-6 6-1 5-4 8-8 9z" fill="#182732" opacity=".08" />
                <circle cx="82" cy="46" r="4.7" fill={look.skin} />
                <path d="M80 43 L77 33 M84 43 L88 33" stroke={look.skin} strokeWidth="2.8" strokeLinecap="round" />
              </g>
            )}

            {activePose === "wave" && (
              <g>
                {/* Left arm relaxed in jacket pocket */}
                <path d="M32 71c-9 5-12 14-9 23 1 4 6 6 10 4l2-14z" fill={look.top} />
                <path d="M32 71c-9 5-12 14-9 23 1 4 6 6 10 4l2-14z" fill="#182732" opacity=".1" />
                {/* Right arm raised high waving hello */}
                <path d="M67 71c11-4 20-14 23-28 1-4-2-7-6-7-3 0-5 2-6 6-3 10-8 16-13 19z" fill={look.top} />
                <path d="M67 71c11-4 20-14 23-28 1-4-2-7-6-7-3 0-5 2-6 6-3 10-8 16-13 19z" fill="#182732" opacity=".08" />
                <circle cx="87" cy="36" r="5" fill={look.skin} />
                <path d="M94 28q4 4 2 10 M98 30q3 3 2 7" fill="none" stroke="#f37549" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
              </g>
            )}

            {activePose === "camera" && (
              <g>
                {/* Both arms bent up holding camera */}
                <path d="M32 71c-10 4-13 13-8 20 3 4 9 4 15 1l1-9c-4 1-6-1-5-5z" fill={look.top} />
                <path d="M68 71c10 4 13 13 8 20-3 4-9 4-15 1l-1-9c4 1 6-1 5-5z" fill={look.top} />
                <path d="M32 71c-10 4-13 13-8 20 3 4 9 4 15 1l1-9c-4 1-6-1-5-5z" fill="#182732" opacity=".1" />
                <path d="M68 71c10 4 13 13 8 20-3 4-9 4-15 1l-1-9c4 1 6-1 5-5z" fill="#182732" opacity=".1" />
              </g>
            )}

            {activePose === "default" && (
              <g>
                <path d="M31 71c-8 4-12 14-10 25 1 4 4 7 8 6l5-20z" fill={look.top} />
                <path d="M31 71c-8 4-12 14-10 25 1 4 4 7 8 6l5-20z" fill="#182732" opacity=".1" />
                <circle cx="25.5" cy="100" r="4.8" fill={look.skin} />
                <path d="M69 71c8 4 12 14 10 25-1 4-4 7-8 6l-5-20z" fill={look.top} />
                <path d="M69 71c8 4 12 14 10 25-1 4-4 7-8 6l-5-20z" fill="#182732" opacity=".1" />
                <circle cx="74.5" cy="100" r="4.8" fill={look.skin} />
              </g>
            )}

            {/* Tailored Travel Coat / Sweater Torso */}
            <path
              d="M32 70c0-5 7-9 18-9s18 4 18 9l4 36c0 3-4 5-10 5H38c-6 0-10-2-10-5z"
              fill={look.top}
            />
            {/* Subtle side coat shading */}
            <path d="M50 61c11 0 18 4 18 9l4 36c0 3-4 5-10 5H50z" fill="#182732" opacity=".07" />
            {/* Crisp white inner collar (like editorial reference!) */}
            <path d="M40 62l10 12 10-12-4-2H44z" fill="#fffaf0" />
            {/* Coat placket & subtle buttons */}
            <path d="M50 74v34" stroke="#182732" strokeOpacity=".16" strokeWidth="1.5" />
            <circle cx="50" cy="81" r="1.7" fill="#182732" opacity=".28" />
            <circle cx="50" cy="90" r="1.7" fill="#182732" opacity=".28" />
            <circle cx="50" cy="99" r="1.7" fill="#182732" opacity=".28" />

            {/* Backpack straps */}
            <path d="M37 64l-2 32M63 64l2 32" stroke={look.bag} strokeWidth="4" strokeLinecap="round" />
            <path d="M37 64l-2 32M63 64l2 32" stroke="#182732" strokeOpacity=".16" strokeWidth="1.2" strokeLinecap="round" />

            {/* Scarf trailing tail */}
            {look.accessory === "scarf" && (
              <g>
                <path d="M55 68c3 7 3 15 1 22l8.5-1.5c1.5-6.5 1-13-1.5-19.5z" fill="#d95334" />
                <path d="M58 86l.6 3.5M61.8 85.4l.6 3.5" stroke="#fff6e3" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            )}

            {/* Held Camera for camera pose (hands gripping sides + shutter sparkle) */}
            {activePose === "camera" && (
              <g>
                <rect x="38" y="75" width="24" height="15.5" rx="3.8" fill="#1e2c38" />
                <rect x="43" y="72" width="8" height="3.5" rx="1.2" fill="#cbd5e1" />
                <circle cx="50" cy="82.7" r="5" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.6" />
                <circle cx="51.6" cy="81.2" r="1.4" fill="#38bdf8" />
                <circle cx="38" cy="83" r="4.3" fill={look.skin} />
                <circle cx="62" cy="83" r="4.3" fill={look.skin} />
                <path d="M66 70l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4z" fill="#f5b841" />
              </g>
            )}

            {/* Retro Film Camera (accessory mode when not already holding camera) */}
            {activePose !== "camera" && look.accessory === "camera" && (
              <g>
                <path d="M37 65 L55 84" fill="none" stroke="#2c3e50" strokeWidth="2.2" />
                <rect x="44" y="78" width="17" height="11.5" rx="2.8" fill="#23323d" />
                <rect x="47" y="75.8" width="5.5" height="2.6" rx="1" fill="#cbd5e1" />
                <circle cx="52.5" cy="83.7" r="3.6" fill="#111827" stroke="#f8fafc" strokeWidth="1.2" />
                <circle cx="53.6" cy="82.7" r="1" fill="#38bdf8" />
              </g>
            )}
          </>
        )}

        {/* Neck & warm neck shadow */}
        <rect x="43.5" y="55" width="13" height="11" rx="5" fill={look.skin} />
        <path d="M43.5 59q6.5 4 13 0v4q-6.5 3-13 0z" fill={SHADE} opacity=".2" />

        {/* Scarf collar */}
        {look.accessory === "scarf" && (
          <path d="M35 61q15 7 30 0c2 3.2 1 7.2-2 8.8q-13 5.2-26 0c-3-1.6-4-5.6-2-8.8z" fill="#f37549" />
        )}

        {/* Ears with warm inner detail */}
        <circle cx="28" cy="43" r="5" fill={look.skin} />
        <circle cx="28.3" cy="43.4" r="2.3" fill={SHADE} opacity=".22" />
        <circle cx="72" cy="43" r="5" fill={look.skin} />
        <circle cx="71.7" cy="43.4" r="2.3" fill={SHADE} opacity=".22" />

        {/* Sculpted Editorial Head (flat shaded, no harsh black stroke) */}
        <path
          d="M29 38c0-13 9-20 21-20s21 7 21 20v7c0 11-8.5 18-21 18s-21-7-21-18z"
          fill={look.skin}
        />
        {/* Subtle right-side & chin warm shading */}
        <path
          d="M66 30c3 3 5 7 5 15 0 11-8.5 18-21 18-6 0-11-1.6-14.5-4.3 4.2 1.8 9.2 2.5 14.5 2.3 10.5-.4 17.5-7 17.5-17.5 0-5.8-.5-9.8-1.5-13.5z"
          fill={SHADE}
          opacity=".14"
        />

        {/* Expressive Sculpted Hair Styles */}
        {look.hair === "crop" && (
          <g>
            <path d="M27 39c-1-15 9-24 23-24s24 9 23 24c-4-6-9-10-16-11-5 4-12 5-19 3-4 4-8 6-11 8z" fill={HAIR_DARK} />
            <path d="M35 23q13-6 27-2" fill="none" stroke={HAIR_LIGHT} strokeWidth="2.8" strokeLinecap="round" opacity=".7" />
          </g>
        )}
        {look.hair === "wave" && (
          <g>
            <path d="M26 41c-2-16 9-26 24-26s26 10 24 26c-4-7-9-10-15-10-4 6-12 6-18 3-5 5-11 6-15 7z" fill={HAIR_DARK} />
            <path d="M34 22q15-6 28-1" fill="none" stroke={HAIR_LIGHT} strokeWidth="2.8" strokeLinecap="round" opacity=".7" />
          </g>
        )}
        {look.hair === "bob" && (
          <g>
            <path d="M27 40c0-15 10-24 23-24s23 9 23 24c-5-5-10-8-13-12-6 6-15 8-22 6-4 3-7 5-11 6z" fill={HAIR_DARK} />
            <path d="M35 22q14-5 26-1" fill="none" stroke={HAIR_LIGHT} strokeWidth="2.6" strokeLinecap="round" opacity=".65" />
          </g>
        )}
        {look.hair === "spiky" && (
          <g>
            <path d="M27 39c-1-10 3-18 9-21l4 4 6-9 5 6 7-8 4 8 8-4-2 9 6 2c2 5 2 9 1 13-5-5-10-8-17-9-5 4-11 5-17 3-5 3-9 5-14 6z" fill={HAIR_DARK} />
          </g>
        )}
        {look.hair === "bun" && (
          <g>
            <path d="M27 39c1-14 10-22 23-22s22 8 23 22c-5-6-12-9-23-9s-18 3-23 9z" fill={HAIR_DARK} />
            <path d="M36 23q14-5 26 0" fill="none" stroke={HAIR_LIGHT} strokeWidth="2.4" strokeLinecap="round" opacity=".65" />
          </g>
        )}

        {/* Expressive Eyebrows */}
        <path d="M35 37q4.5-2.6 9-1.2" fill="none" stroke={HAIR_DARK} strokeWidth="2.3" strokeLinecap="round" />
        <path d="M56 35.8q4.5-1.4 9 1.2" fill="none" stroke={HAIR_DARK} strokeWidth="2.3" strokeLinecap="round" />

        {/* Expressive Editorial Eyes (white sclera + dark pupils + catchlight) */}
        <ellipse cx="40.5" cy="42.5" rx="4.2" ry="3.8" fill="#ffffff" />
        <ellipse cx="59.5" cy="42.5" rx="4.2" ry="3.8" fill="#ffffff" />
        <circle cx="41.2" cy="42.6" r="2.3" fill="#1c2a35" />
        <circle cx="60.2" cy="42.6" r="2.3" fill="#1c2a35" />
        <circle cx="42" cy="41.7" r=".8" fill="#ffffff" />
        <circle cx="61" cy="41.7" r=".8" fill="#ffffff" />

        {/* Characteristic Warm Editorial Nose (like reference!) */}
        <path d="M50 40.5c1.6 3 2.2 5.4 1.6 6.8-.5 1.1-2.7 1.2-3.5.3" fill="#e58c73" opacity=".82" />

        {/* Soft Rosy Cheeks */}
        <ellipse cx="35.5" cy="49" rx="4" ry="2" fill="#e87a64" opacity=".38" />
        <ellipse cx="64.5" cy="49" rx="4" ry="2" fill="#e87a64" opacity=".38" />

        {/* Warm Cheerful Smile (open happy mouth like reference!) */}
        <path d="M43.5 52.2q6.5 2.4 13 0c-1 4.4-4 6.4-6.5 6.4s-5.5-2-6.5-6.4z" fill="#6d2a2a" />
        <path d="M45 52.8q5 1.5 10 0" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="50" cy="57" rx="3" ry="1.3" fill="#e06d6d" opacity=".85" />

        {/* Round Glasses */}
        {look.accessory === "glasses" && (
          <g fill="none" stroke="#243442" strokeWidth="1.8">
            <circle cx="40.5" cy="42.5" r="6.5" fill="#ffffff" fillOpacity="0.16" />
            <circle cx="59.5" cy="42.5" r="6.5" fill="#ffffff" fillOpacity="0.16" />
            <path d="M47 42.5h6" />
          </g>
        )}

        {/* Cool Sunglasses */}
        {look.accessory === "sunglasses" && (
          <g>
            <rect x="33" y="38" width="15" height="9.5" rx="3.5" fill="#142b35" />
            <rect x="52" y="38" width="15" height="9.5" rx="3.5" fill="#142b35" />
            <path d="M48 42h4" stroke="#142b35" strokeWidth="2.2" />
            <path d="M36 41l4.8-1.4M55 41l4.8-1.4" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />
          </g>
        )}

        {/* Travel Headphones */}
        {look.accessory === "headphones" && (
          <g>
            <path d="M26 40C26 20 37 13 50 13s24 7 24 27" fill="none" stroke="#142b35" strokeWidth="3.6" strokeLinecap="round" />
            <rect x="21" y="37" width="7" height="13.5" rx="3.5" fill="#f37549" />
            <rect x="72" y="37" width="7" height="13.5" rx="3.5" fill="#f37549" />
          </g>
        )}

        {/* Hats */}
        {look.hat === "cap" && (
          <g>
            <path d="M27 30c2-11 11-17 23-17s21 6 23 17z" fill={look.bag} />
            <path d="M26 29.5q24 4.5 48 0l8 3.5q0 3.2-8 3.2-24 1.8-48-2.8z" fill={look.bag} />
            <path d="M26 29.5q24 4.5 48 0l8 3.5q0 3.2-8 3.2-24 1.8-48-2.8z" fill="#182732" opacity=".14" />
          </g>
        )}

        {look.hat === "bucket" && (
          <g>
            <path d="M31 16q19-6 38 0l4 13H27z" fill={look.bag} />
            <path d="M21 31.5q29 6.5 58 0l-4.5-3.8q-24.5 4.8-49 0z" fill={look.bag} />
            <path d="M21 31.5q29 6.5 58 0l-4.5-3.8q-24.5 4.8-49 0z" fill="#182732" opacity=".14" />
          </g>
        )}

        {look.hat === "beanie" && (
          <g>
            <circle cx="50" cy="11" r="4.5" fill="#fff6e3" />
            <path d="M27 29c2-12 11-17 23-17s21 5 23 17z" fill={look.bag} />
            <rect x="25" y="25" width="50" height="7" rx="3.5" fill="#fff6e3" />
          </g>
        )}

        {look.hat === "beret" && (
          <g>
            <path d="M48 11l3-3" stroke="#5b1924" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M24 28c-2-10 11-17 27-16 16 1 26 8 23 16-14 4-36 4-50 0z" fill="#9c2839" />
            <path d="M29 28q21 3 42 0" fill="none" stroke="#6d1b28" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}

        {look.hat === "crown" && (
          <g>
            <path d="M33 23l-2-11 9 5.5 10-9.5 10 9.5 9-5.5-2 11z" fill="#f4b942" />
            <circle cx="50" cy="17" r="2.3" fill="#f37549" />
            <circle cx="40" cy="18.5" r="1.6" fill="#142b35" />
            <circle cx="60" cy="18.5" r="1.6" fill="#142b35" />
          </g>
        )}
      </g>
    </svg>
  );
}
