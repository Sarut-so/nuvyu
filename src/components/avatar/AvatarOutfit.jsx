import React from "react";

const INK = "#222c32";
const PANTS = "#2d4049";
const PANTS_ALT = "#3a4d55";
const KHAKI = "#8f7a58";
const SHOE = "#8c4a2e";

export default function AvatarOutfit({ look, pose = "stride" }) {
  const outfit = look.outfitStyle || "coat";
  const pantsFill = outfit === "safari" ? KHAKI : PANTS;
  const pantsShade = outfit === "safari" ? "#776447" : PANTS_ALT;

  return (
    <g className="nv-avatar-outfit" strokeLinejoin="round" strokeLinecap="round">
      {/* Tall Slender Trousers & Boots / Sneakers */}
      {pose === "stride" ? (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M54 162 L44 222 L59 224 L68 164 Z" fill={pantsFill} />
          <path d="M72 162 L85 220 L99 216 L86 160 Z" fill={pantsShade} />
          <path d="M44 217 L59 219 M84 215 L98 211" stroke={INK} strokeWidth="1.8" />
          <path d="M40 221h19l2 8c0 3-2 5-6 5H36c-4 0-6-2-6-5 0-4 4-8 10-8z" fill={SHOE} />
          <path d="M84 216l17-5c5-1 9 1 10 5 1 3-1 6-5 7l-17 5c-3 1-5-1-6-3z" fill={SHOE} />
          <path d="M31 232h29M86 226l23-7" stroke="#f6ead4" strokeWidth="2" />
        </g>
      ) : pose === "peace" || pose === "camera" ? (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M54 162 L48 224 L63 224 L67 162 Z" fill={pantsFill} />
          <path d="M73 162 L77 224 L92 224 L86 162 Z" fill={pantsShade} />
          <path d="M48 218h15M77 218h15" stroke={INK} strokeWidth="1.8" />
          <path d="M44 222h19v8c0 2.5-2 4-5 4H40c-4 0-6-2-6-5 0-4 4-7 10-7z" fill={SHOE} />
          <path d="M77 222h19c6 0 10 3 10 7 0 3-2 5-6 5H82c-3 0-5-1.5-5-4z" fill={SHOE} />
          <path d="M35 232h27M78 232h27" stroke="#f6ead4" strokeWidth="2" />
        </g>
      ) : pose === "wave" ? (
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

      {/* Expressive Sleeves & Hands per Pose */}
      {pose === "stride" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 92 C31 102 27 124 34 139 C38 145 47 144 51 136 L54 116 Z" fill={look.top} />
          <circle cx="44" cy="137" r="5.8" fill={look.skin} />
          <path d="M94 92 C108 100 116 115 119 102 C121 96 115 92 109 96 L96 114 Z" fill={look.top} />
          <circle cx="116" cy="96" r="5.6" fill={look.skin} />
          <path d="M117 91 L120 82" stroke={look.skin} strokeWidth="3.4" />
          <path d="M117 91 L120 82" stroke={INK} strokeWidth="1.4" opacity=".6" />
        </g>
      )}
      {pose === "peace" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 92 C28 104 26 126 36 140 C41 146 49 144 52 138 L47 124 C42 121 42 114 49 109 Z" fill={look.top} />
          <circle cx="48" cy="138" r="5.5" fill={look.skin} />
          <path d="M94 94 C109 92 119 82 121 67 C122 61 117 57 112 58 C108 59 106 64 105 70 C103 78 99 82 92 84 Z" fill={look.top} />
          <circle cx="115" cy="59" r="5.8" fill={look.skin} />
          <path d="M112 54 L108 42 M117 54 L122 42" stroke={look.skin} strokeWidth="3.4" />
          <path d="M112 54 L108 42 M117 54 L122 42" stroke={INK} strokeWidth="1.4" opacity=".6" />
        </g>
      )}
      {pose === "wave" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 92 C33 106 30 132 36 148 C39 153 46 153 49 147 L52 116 Z" fill={look.top} />
          <circle cx="41" cy="149" r="5.5" fill={look.skin} />
          <path d="M93 92 C108 84 120 70 124 52 C125 46 121 42 116 43 C112 44 109 49 107 56 C104 68 98 76 91 81 Z" fill={look.top} />
          <circle cx="119" cy="44" r="6" fill={look.skin} />
          <path d="M128 34q5 5 2 12 M133 37q4 4 2 9" fill="none" stroke="#d27447" strokeWidth="2" />
        </g>
      )}
      {pose === "camera" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 92 C31 102 29 121 38 130 C43 135 51 134 57 128 L55 117 C49 118 46 114 48 108 Z" fill={look.top} />
          <path d="M94 92 C109 102 111 121 102 130 C97 135 89 134 83 128 L85 117 C91 118 94 114 92 108 Z" fill={look.top} />
        </g>
      )}
      {pose === "default" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 92 C33 106 30 134 36 152 C39 157 46 156 49 150 L53 116 Z" fill={look.top} />
          <circle cx="41" cy="153" r="5.5" fill={look.skin} />
          <path d="M94 92 C107 106 110 134 104 152 C101 157 94 156 91 150 L87 116 Z" fill={look.top} />
          <circle cx="99" cy="153" r="5.5" fill={look.skin} />
        </g>
      )}

      {/* Tailored Tall Torso by Outfit Style */}
      {outfit === "coat" && (
        <g stroke={INK} strokeWidth="2.1">
          <path d="M46 90 C46 84 56 80 70 80 C84 80 94 84 94 90 L100 174 C100 178 92 180 84 180 H56 C48 180 40 178 40 174 Z" fill={look.top} />
          <path d="M61 81 H79 L78 164 H62 Z" fill="#f6ead4" />
          <path d="M65 86v74M70 86v74M75 86v74" stroke="#d8c8ae" strokeWidth="1.2" />
          <path d="M56 82 L63 104 L53 108 M84 82 L77 104 L87 108" fill="none" strokeWidth="1.9" />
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
          <path d="M48 84 H67 V164 H48 Z M73 84 H92 V164 H73 Z" fill={look.top} />
          <rect x="51" y="102" width="12" height="12" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
          <rect x="77" y="102" width="12" height="12" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
          <rect x="51" y="124" width="12" height="16" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
          <rect x="77" y="124" width="12" height="16" rx="2" fill={INK} opacity=".14" stroke={INK} strokeWidth="1.5" />
          <rect x="45" y="154" width="50" height="8" rx="2" fill="#d27447" />
        </g>
      )}
    </g>
  );
}
