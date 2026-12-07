import React from "react";

const INK = "#222c32";

export function AvatarGearBack({ look }) {
  const bagStyle = look.bagStyle || "backpack";

  return (
    <g className="nv-avatar-gear-back" strokeLinejoin="round" strokeLinecap="round">
      {bagStyle === "suitcase" && (
        <g transform="translate(114, 152)" stroke={INK} strokeWidth="2">
          <path d="M12 0v-24h14v24" fill="none" strokeWidth="2.4" />
          <rect x="4" y="0" width="30" height="74" rx="7" fill={look.bag} />
          <path d="M12 10v54M26 10v54" stroke={INK} strokeOpacity=".22" strokeWidth="1.6" />
          <rect x="8" y="14" width="10" height="7" rx="1.5" fill="#f6e7cb" strokeWidth="1.2" transform="rotate(-10 13 17)" />
          <circle cx="25" cy="36" r="5" fill="#3a6b5c" strokeWidth="1.2" />
          <rect x="9" y="48" width="12" height="7" rx="1.5" fill="#f5b841" strokeWidth="1.2" transform="rotate(8 15 51)" />
          <circle cx="11" cy="78" r="3.6" fill={INK} />
          <circle cx="27" cy="78" r="3.6" fill={INK} />
        </g>
      )}

      {bagStyle === "backpack" && (
        <g stroke={INK} strokeWidth="2.1">
          <rect x="33" y="82" width="74" height="66" rx="16" fill={look.bag} />
          <rect x="41" y="72" width="58" height="14" rx="7" fill="#4f6c62" />
          <path d="M52 72v14M88 72v14" stroke={INK} strokeWidth="1.8" />
          <rect x="31" y="114" width="12" height="26" rx="5" fill={look.bag} />
          <rect x="97" y="114" width="12" height="26" rx="5" fill={look.bag} />
        </g>
      )}
    </g>
  );
}

export default function AvatarGear({ look, pose = "stride" }) {
  const bagStyle = look.bagStyle || "backpack";
  const handheld = look.handheld || "none";
  const pet = look.pet || "none";

  return (
    <g className="nv-avatar-gear" strokeLinejoin="round" strokeLinecap="round">
      {/* Backpack Straps or Crossbody Messenger */}
      {bagStyle === "backpack" && (
        <g>
          <path d="M53 84 L50 144 M87 84 L90 144" stroke={INK} strokeWidth="7.4" />
          <path d="M53 84 L50 144 M87 84 L90 144" stroke={look.bag} strokeWidth="4" />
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
      {pose === "camera" && (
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
      {pose !== "camera" && look.accessory === "camera" && (
        <g stroke={INK} strokeWidth="1.7">
          <path d="M56 86 L70 112 L84 86" fill="none" strokeWidth="2.2" />
          <rect x="59" y="110" width="22" height="15" rx="3.5" fill="#2a3840" />
          <rect x="64" y="107" width="7" height="3.2" rx="1.2" fill="#d6d3cb" />
          <circle cx="70" cy="117.5" r="4.8" fill="#111827" stroke="#f8fafc" strokeWidth="1.4" />
        </g>
      )}

      {/* Handheld Props */}
      {pose !== "camera" && handheld === "coffee" && (
        <g transform="translate(32, 122)" stroke={INK} strokeWidth="1.8">
          <path d="M4 5 H18 L16 24 H6 Z" fill="#fffaf0" />
          <path d="M4.8 11 H17.2 L16.4 19 H5.6 Z" fill="#c9794b" />
          <rect x="2.5" y="1.5" width="17" height="4" rx="1.6" fill="#e7ded0" />
          <path d="M8 -4q2-3 0-6M13 -3q2-3 0-6" fill="none" stroke="#c9794b" strokeWidth="1.5" opacity=".8" />
        </g>
      )}
      {pose !== "camera" && handheld === "map" && (
        <g transform="translate(27, 122)" stroke={INK} strokeWidth="1.7">
          <path d="M0 4 L9 1 L18 4 L27 1 V22 L18 25 L9 22 L0 25 Z" fill="#f6ead4" />
          <path d="M9 1 V22 M18 4 V25" strokeWidth="1.4" />
          <path d="M4 12 Q12 17 22 10" fill="none" stroke="#d27447" strokeWidth="2" />
          <circle cx="21" cy="10" r="2.2" fill="#3a6b5c" stroke="none" />
        </g>
      )}
      {pose !== "camera" && handheld === "passport" && (
        <g transform="translate(32, 124)" stroke={INK} strokeWidth="1.7">
          <rect x="0" y="0" width="17" height="23" rx="2.8" fill="#213a47" />
          <circle cx="8.5" cy="10.5" r="4" fill="none" stroke="#e8c888" strokeWidth="1.4" />
          <path d="M4.5 18.5 H12.5" stroke="#e8c888" strokeWidth="1.4" />
        </g>
      )}
      {pose !== "camera" && handheld === "book" && (
        <g transform="translate(29, 124)" stroke={INK} strokeWidth="1.7">
          <path d="M0 3 L12 6 V25 L0 22 Z" fill="#33534c" />
          <path d="M24 3 L12 6 V25 L24 22 Z" fill="#f6ead4" />
        </g>
      )}
      {pose !== "camera" && handheld === "shopping" && (
        <g transform="translate(22, 146)" stroke={INK} strokeWidth="1.9">
          <path d="M6 4 C6 -1 14 -1 14 4" fill="none" />
          <rect x="0" y="4" width="20" height="25" rx="2.5" fill="#f2e4cc" />
          <path d="M16 9 C16 4 24 4 24 9" fill="none" />
          <rect x="10" y="9" width="20" height="25" rx="2.5" fill="#d27447" />
        </g>
      )}
      {pose !== "camera" && handheld === "ticket" && (
        <g transform="translate(26, 126) rotate(-14)" stroke={INK} strokeWidth="1.7">
          <rect x="0" y="0" width="26" height="14" rx="2.5" fill="#fffaf0" />
          <path d="M17 0 V14" strokeDasharray="2.5 2" />
          <path d="M4 5 H13 M4 9.5 H10" stroke="#d27447" strokeWidth="1.8" />
        </g>
      )}

      {/* 4-Legged Travel Companion Pet */}
      {pet === "corgi" && (
        <g transform="translate(110, 192)" stroke={INK} strokeWidth="1.9">
          <ellipse cx="22" cy="26" rx="16" ry="11" fill="#d9874c" />
          <ellipse cx="20" cy="30" rx="11" ry="6.5" fill="#fffaf0" stroke="none" />
          <rect x="11" y="32" width="5.5" height="11" rx="2.5" fill="#fffaf0" />
          <rect x="27" y="32" width="5.5" height="11" rx="2.5" fill="#fffaf0" />
          <path d="M35 20 Q43 15 41 7" fill="none" stroke="#d9874c" strokeWidth="4.5" />
          <path d="M7 22 L16 29 L24 22 Z" fill="#33534c" />
          <path d="M5 10 L2 -3 L13 6 Z M24 10 L27 -3 L16 6 Z" fill="#d9874c" />
          <circle cx="14.5" cy="14" r="10.5" fill="#d9874c" />
          <ellipse cx="14.5" cy="17.5" rx="7.5" ry="5.5" fill="#fffaf0" stroke="none" />
          <circle cx="11" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <circle cx="18" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <ellipse cx="14.5" cy="16.8" rx="2.2" ry="1.5" fill={INK} stroke="none" />
        </g>
      )}
      {pet === "cat" && (
        <g transform="translate(112, 194)" stroke={INK} strokeWidth="1.9">
          <path d="M30 29 C37 27 41 20 38 11" fill="none" stroke="#e49b57" strokeWidth="4" />
          <ellipse cx="19" cy="27" rx="12" ry="13" fill="#e49b57" />
          <ellipse cx="19" cy="30" rx="6.5" ry="8" fill="#fffaf0" stroke="none" />
          <path d="M10 10 L7 0 L16 7 Z M28 10 L31 0 L22 7 Z" fill="#e49b57" />
          <circle cx="19" cy="14" r="9.5" fill="#e49b57" />
          <circle cx="15.5" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <circle cx="22.5" cy="13.5" r="1.5" fill={INK} stroke="none" />
          <path d="M17 17 L19 19 L21 17" fill="none" strokeWidth="1.5" />
        </g>
      )}
    </g>
  );
}
