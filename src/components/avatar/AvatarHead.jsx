import React from "react";

const INK = "#222c32";
const SHADE = "#a4523b";

export function AvatarHeadBack({ look }) {
  const hairFill = look.hairColor || "#3d2d25";
  if (look.hat === "hijab") return null;

  return (
    <g className="nv-avatar-head-back" strokeLinejoin="round" strokeLinecap="round">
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
    </g>
  );
}

export default function AvatarHead({ look }) {
  const hairFill = look.hairColor || "#3d2d25";

  return (
    <g className="nv-avatar-head" strokeLinejoin="round" strokeLinecap="round">
      {/* Delicate Editorial Neck */}
      <rect x="63" y="69" width="14" height="15" rx="6" fill={look.skin} stroke={INK} strokeWidth="2" />
      <path d="M63.5 74q6.5 4 13 0v4q-6.5 3-13 0z" fill={SHADE} opacity=".18" />

      {/* Scarf collar */}
      {look.accessory === "scarf" && (
        <path
          d="M51 78 Q70 88 89 78 C92 83 90 90 86 93 Q70 100 54 93 C50 90 48 83 51 78 Z"
          fill="#d9a566"
          stroke={INK}
          strokeWidth="2"
        />
      )}

      {/* Ears & Earrings */}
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
      <path
        d="M87 36 C90 40 91 45 91 52 C91 65 82 73 70 73 C64 73 59 71 55 68 C60 70 65 71 70 71 C81 70 88 63 88 51 C88 45 88 40 87 36 Z"
        fill={SHADE}
        opacity=".12"
      />

      {/* Front Hair Styles */}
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

      {look.hat === "hijab" && (
        <path
          d="M48 45 C48 30 57 23 70 23 C83 23 92 30 92 45 V52 C92 65 83 74 70 74 C57 74 48 65 48 52 Z"
          fill="none"
          stroke="#f6ead4"
          strokeWidth="2.8"
        />
      )}

      {/* Expressive Editorial Face */}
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
  );
}
