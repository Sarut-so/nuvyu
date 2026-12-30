const VALID_STORED_STATUSES = ["planning", "upcoming", "completed", "saved"];

/**
 * Format a Date object into local YYYY-MM-DD (avoids UTC off-by-one shifts).
 */
export function getLocalIsoDate(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDayMs(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ""))) return null;
  const [y, m, d] = String(iso).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function diffIsoDays(fromIso, toIso) {
  const a = parseIsoDayMs(fromIso);
  const b = parseIsoDayMs(toIso);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}

export const TRIP_STATUS_OPTIONS = [
  { value: "planning", th: "กำลังวางแผน", en: "Planning" },
  { value: "upcoming", th: "ทริปที่กำลังจะมาถึง", en: "Upcoming" },
  { value: "completed", th: "เที่ยวแล้ว", en: "Completed" },
  { value: "saved", th: "เก็บไว้", en: "Saved" },
];

/**
 * Compute the live effective status for a trip based on stored status + travel dates.
 * Stored status stays strictly within ["planning", "upcoming", "completed", "saved"]
 * for full compatibility with Supabase rows, Gi() validator, and LINE Bot.
 */
export function getEffectiveTripStatus(trip, now = new Date()) {
  const stored = VALID_STORED_STATUSES.includes(trip?.status) ? trip.status : "planning";
  const today = getLocalIsoDate(now);
  const start = /^\d{4}-\d{2}-\d{2}$/.test(String(trip?.start || "")) ? String(trip.start) : "";
  const end = /^\d{4}-\d{2}-\d{2}$/.test(String(trip?.end || "")) ? String(trip.end) : "";

  const daysUntil = start ? diffIsoDays(today, start) : null;
  const totalDays =
    start && end
      ? Math.max(1, (diffIsoDays(start, end) ?? 0) + 1)
      : Object.keys(trip?.days || {}).length || Number(trip?.duration) || 0;

  // Bookmarked / saved inspiration trips stay "saved" unless user switches them
  if (stored === "saved") {
    return {
      stored,
      effective: "saved",
      filterKey: "saved",
      tone: "saved",
      labelTh: "เก็บไว้",
      labelEn: "Saved",
      subLabelTh: "",
      subLabelEn: "",
      daysUntil,
      currentDay: null,
      totalDays,
      shouldAutoPersist: false,
      nextStoredStatus: stored,
    };
  }

  // 1. Trip has already ended -> automatically Completed
  if (end && today > end) {
    const shouldAutoPersist = stored === "planning" || stored === "upcoming";
    return {
      stored,
      effective: "completed",
      filterKey: "completed",
      tone: "completed",
      labelTh: "เที่ยวแล้ว",
      labelEn: "Completed",
      subLabelTh: "",
      subLabelEn: "",
      daysUntil,
      currentDay: null,
      totalDays,
      shouldAutoPersist,
      nextStoredStatus: "completed",
    };
  }

  // 2. Currently traveling right now (start <= today <= end) -> Ongoing
  if (start && end && today >= start && today <= end) {
    const currentDay = Math.max(1, (diffIsoDays(start, today) ?? 0) + 1);
    const shouldAutoPersist = stored === "planning";
    return {
      stored,
      effective: "ongoing",
      filterKey: "upcoming",
      tone: "ongoing",
      labelTh: totalDays > 1 ? `กำลังเดินทาง · วันที่ ${currentDay}/${totalDays}` : "กำลังเดินทาง",
      labelEn: totalDays > 1 ? `On trip · Day ${currentDay}/${totalDays}` : "On trip now",
      subLabelTh: "",
      subLabelEn: "",
      daysUntil: 0,
      currentDay,
      totalDays,
      shouldAutoPersist,
      nextStoredStatus: "upcoming",
    };
  }

  // 3. Future trip (today < start)
  if (start && daysUntil !== null && daysUntil > 0) {
    if (stored === "completed") {
      return {
        stored,
        effective: "completed",
        filterKey: "completed",
        tone: "completed",
        labelTh: "เที่ยวแล้ว",
        labelEn: "Completed",
        subLabelTh: "",
        subLabelEn: "",
        daysUntil,
        currentDay: null,
        totalDays,
        shouldAutoPersist: false,
        nextStoredStatus: stored,
      };
    }

    // Auto-promote to "upcoming" when departure is within 14 days
    const autoUpcoming = stored === "planning" && daysUntil <= 14;
    const effective = autoUpcoming ? "upcoming" : stored;
    const subLabelTh = daysUntil === 1 ? "พรุ่งนี้" : `อีก ${daysUntil} วัน`;
    const subLabelEn = daysUntil === 1 ? "Tomorrow" : `in ${daysUntil}d`;

    return {
      stored,
      effective,
      filterKey: effective,
      tone: effective,
      labelTh: effective === "upcoming" ? "กำลังจะมาถึง" : "กำลังวางแผน",
      labelEn: effective === "upcoming" ? "Upcoming" : "Planning",
      subLabelTh,
      subLabelEn,
      daysUntil,
      currentDay: null,
      totalDays,
      shouldAutoPersist: autoUpcoming,
      nextStoredStatus: autoUpcoming ? "upcoming" : stored,
    };
  }

  // 4. Flexible / undated trips -> respect stored status
  const labels = {
    planning: { th: "กำลังวางแผน", en: "Planning" },
    upcoming: { th: "กำลังจะมาถึง", en: "Upcoming" },
    completed: { th: "เที่ยวแล้ว", en: "Completed" },
    saved: { th: "เก็บไว้", en: "Saved" },
  };
  const lbl = labels[stored] || labels.planning;
  return {
    stored,
    effective: stored,
    filterKey: stored,
    tone: stored,
    labelTh: lbl.th,
    labelEn: lbl.en,
    subLabelTh: "",
    subLabelEn: "",
    daysUntil,
    currentDay: null,
    totalDays,
    shouldAutoPersist: false,
    nextStoredStatus: stored,
  };
}
