import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  Briefcase,
  Check,
  ChevronRight,
  Cloud,
  Compass,
  Flame,
  Footprints,
  Globe,
  HardDrive,
  Heart,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Palette,
  Plus,
  RefreshCw,
  Shield,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trophy,
  Upload,
  User,
  Users,
  Wand2,
} from "lucide-react";
import { getAppStorage } from "../data/safeStorage.js";
import { signOutLocal, updateLocalUserMetadata } from "../data/accountAuth.js";
import { getTripShareRecord, getUserTripRole } from "../data/tripSharing.js";
import {
  PARTY_MODES,
  TRAVELER_CLASSES,
  TRIP_COVER_POSES,
  computeTravelerProgress,
  createDefaultCompanion,
  getItemUnlockLevel,
  getTodayDateIso,
  getUnlocksByLevel,
  isLookItemUnlocked,
  loadRpgState,
  sanitizeLookForLevel,
  saveRpgState,
  subscribeRpgState,
  suggestAvatarForTrips,
} from "../data/travelerRpg.js";
import { WardrobeItemIcon } from "./TravelerAvatar.jsx";
import "../styles/profile.css";

const WARDROBE_COLUMNS = [
  {
    id: "style",
    th: "สไตล์ตัวละครภาพวาด",
    en: "Illustrated Style",
    subTh: "8 สไตล์ภาพวาด + น้องคอร์กี้",
    subEn: "8 Hand-drawn Travelers + Corgi",
    previewPart: "character",
    previewVal: "coat-guide",
    parts: ["character", "pet"],
  },
  {
    id: "head",
    th: "ทรงผมและใบหน้า",
    en: "Head & Hair",
    subTh: "สีผิว · ทรงผม · สีผม · หมวก",
    subEn: "Skin · Hair · Color · Hat",
    previewPart: "hat",
    previewVal: "cap",
    parts: ["skin", "hair", "hairColor", "hat"],
  },
  {
    id: "outfit",
    th: "เครื่องแต่งกาย",
    en: "Outfits",
    subTh: "ทรงชุด · สีเสื้อผ้า",
    subEn: "Coat · Parka · Hoodie · Colors",
    previewPart: "outfitStyle",
    previewVal: "coat",
    parts: ["outfitStyle", "top"],
  },
  {
    id: "gear",
    th: "อุปกรณ์เสริม",
    en: "Gears & Bags",
    subTh: "เป้ · ล้อลาก · แว่น · กล้อง",
    subEn: "Packs · Suitcase · Accessories",
    previewPart: "bagStyle",
    previewVal: "backpack",
    parts: ["bagStyle", "bag", "accessory"],
  },
  {
    id: "props",
    th: "ไอเทมถือ & ท่าทาง",
    en: "Props & Pose",
    subTh: "กาแฟ · แผนที่ · ท่าโพส · ออร่า",
    subEn: "Coffee · Map · Poses · Aura",
    previewPart: "handheld",
    previewVal: "coffee",
    parts: ["handheld", "pose", "aura"],
  },
];

const TRAVEL_STYLES = [
  { id: "cafe", th: "คาเฟ่ & อาหาร", en: "Cafes & Food" },
  { id: "photo", th: "ถ่ายรูป", en: "Photography" },
  { id: "nature", th: "ธรรมชาติ", en: "Nature" },
  { id: "culture", th: "วัฒนธรรม", en: "Culture" },
  { id: "slow", th: "เดินชิล", en: "Slow travel" },
  { id: "shopping", th: "ช้อปปิ้ง", en: "Shopping" },
  { id: "snow", th: "ภูเขา & หิมะ", en: "Snow & Peaks" },
  { id: "beach", th: "ทะเล", en: "Coastal" },
];

const DEFAULT_META = {
  homeCity: "",
  bio: "",
  styles: ["cafe", "photo", "slow"],
};

function getMetaKey(user) {
  return user?.id ? `nuvyu.profile.meta.${user.id}` : "nuvyu.profile.meta.guest";
}

function loadProfileMeta(user) {
  try {
    const raw = getAppStorage().getItem(getMetaKey(user));
    if (!raw) return DEFAULT_META;
    const parsed = JSON.parse(raw);
    return {
      homeCity: typeof parsed.homeCity === "string" ? parsed.homeCity.slice(0, 60) : "",
      bio: typeof parsed.bio === "string" ? parsed.bio.slice(0, 140) : "",
      styles: Array.isArray(parsed.styles) ? parsed.styles.slice(0, 4) : DEFAULT_META.styles,
    };
  } catch {
    return DEFAULT_META;
  }
}

function resolvePlaceImage(src) {
  const base = import.meta.env.BASE_URL || "/";
  if (!src) return `${base}images/places/fuji.jpg`;
  if (/^https?:\/\//i.test(src)) return src;
  const clean = src.replace(/^\/+/, "");
  return `${base}${clean}`;
}

function getTripMetrics(trip) {
  const dayBuckets = Array.isArray(trip?.days)
    ? trip.days
    : Object.values(trip?.days || {});
  const dayCount =
    Number(trip?.duration) > 0 ? Number(trip.duration) : dayBuckets.length;
  let stopCount = 0;
  let firstImage = "";

  for (const bucket of dayBuckets) {
    const items = Array.isArray(bucket)
      ? bucket
      : Array.isArray(bucket?.items)
        ? bucket.items
        : [];
    stopCount += items.length;
    if (!firstImage) {
      const hit = items.find((item) => item && typeof item.image === "string" && item.image.trim());
      if (hit) firstImage = hit.image;
    }
  }

  const checklist = Array.isArray(trip?.checklist) ? trip.checklist : [];
  const checklistDone = checklist.filter(
    (item) => item?.status === "booked" || item?.status === "completed" || item?.done === true
  ).length;

  return {
    dayCount,
    stopCount,
    checklistTotal: checklist.length,
    checklistDone,
    cover: resolvePlaceImage(trip?.cover || trip?.image || firstImage),
  };
}

export default function ProfilePage({
  user,
  locale,
  setLocale,
  t,
  languages,
  trips,
  documents,
  importTrips,
  tripsError,
  cloud,
  nickname,
  look,
  saveProfile,
  travelerParts,
  travelerLabels,
  defaultLook,
  TravelerArt,
  savedKey,
  destinations,
  getDestinationName,
  getUnsplashUrl,
  supabase,
  loginPath,
  getLocalTrips,
  localDocs,
  BackupPanel,
  StorageNote,
  OfflineBadge,
  InstallCard,
  hash,
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();

  // Extra traveler passport metadata (bio, home city, travel styles)
  const [meta, setMeta] = useState(() => loadProfileMeta(user));
  const [draftHomeCity, setDraftHomeCity] = useState(meta.homeCity);
  const [draftBio, setDraftBio] = useState(meta.bio);
  const [draftStyles, setDraftStyles] = useState(meta.styles);

  // Core traveler identity & character wardrobe
  const [draftNickname, setDraftNickname] = useState(() => {
    if (nickname) return nickname;
    try {
      return sessionStorage.getItem("nuvyu.profile-draft") || "";
    } catch {
      return "";
    }
  });
  const [draftLook, setDraftLook] = useState(() => ({ ...defaultLook, ...(look || {}) }));
  const [heroWalking, setHeroWalking] = useState(false);
  const [studioWalking, setStudioWalking] = useState(false);
  const [studioOpen, setStudioOpen] = useState(true);
  const [studioTab, setStudioTab] = useState("wardrobe");
  const [openWardrobeCol, setOpenWardrobeCol] = useState(null);

  // Traveler RPG progression state (Class, Quests, Daily Check-in)
  const [rpgState, setRpgState] = useState(() => loadRpgState(user));
  const [rpgBusy, setRpgBusy] = useState(false);

  // Account & migration status
  const [busy, setBusy] = useState(false);
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    if (user || !(query.has("error") || hashParams.has("error"))) return "";
    return isThai
      ? "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองอีกครั้ง"
      : "Google sign-in did not complete. Please try again.";
  });
  const [successMsg, setSuccessMsg] = useState("");
  const [migrateOpen, setMigrateOpen] = useState(false);
  const [selectedLocalIds, setSelectedLocalIds] = useState([]);

  const localSnapshot = useMemo(() => {
    if (!user) return { trips: [], error: false };
    try {
      return { trips: getLocalTrips(), error: false };
    } catch {
      return { trips: [], error: true };
    }
  }, [user?.id, getLocalTrips]);

  const localOnlyTrips = useMemo(
    () => localSnapshot.trips.filter((lt) => !trips.some((tr) => tr.id === lt.id)),
    [localSnapshot.trips, trips]
  );

  const selectedMigrateTrips = useMemo(
    () => localOnlyTrips.filter((lt) => selectedLocalIds.includes(lt.id)),
    [localOnlyTrips, selectedLocalIds]
  );

  // Sync when switching accounts
  useEffect(() => {
    const nextMeta = loadProfileMeta(user);
    setMeta(nextMeta);
    setDraftHomeCity(nextMeta.homeCity);
    setDraftBio(nextMeta.bio);
    setDraftStyles(nextMeta.styles);
    setRpgState(loadRpgState(user));
  }, [user?.id, user?.user_metadata?.nuvyu_rpg]);

  useEffect(() => {
    return subscribeRpgState(() => {
      setRpgState(loadRpgState(user));
    });
  }, [user?.id]);

  useEffect(() => {
    if (nickname) setDraftNickname(nickname);
  }, [nickname]);

  useEffect(() => {
    if (look) setDraftLook({ ...defaultLook, ...look });
  }, [look, defaultLook]);

  // Smooth scroll to #trip-backup or #account-security when linked
  useEffect(() => {
    if (hash !== "#trip-backup" && hash !== "#account-security") return;
    const targetId = hash.slice(1);
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [hash]);

  // Saved destinations
  const savedIds = useMemo(() => {
    try {
      const parsed = JSON.parse(getAppStorage().getItem(savedKey) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [savedKey]);

  const savedPlaces = useMemo(
    () => destinations.filter((dest) => savedIds.includes(dest.id)),
    [destinations, savedIds]
  );

  const sharedTripsCount = useMemo(
    () => trips.filter((tr) => (getTripShareRecord(tr.id)?.members?.length || 0) > 0).length,
    [trips]
  );

  const rpg = useMemo(
    () =>
      computeTravelerProgress({
        trips,
        savedCount: savedPlaces.length,
        nickname,
        sharedTripsCount,
        rpgState,
      }),
    [trips, savedPlaces.length, nickname, sharedTripsCount, rpgState]
  );

  const unlockRoadmap = useMemo(() => getUnlocksByLevel(), []);

  // Passport summary metrics & destination stamps
  const stats = useMemo(() => {
    let totalDays = 0;
    let totalStops = 0;
    const stampSet = new Set();

    for (const trip of trips) {
      const m = getTripMetrics(trip);
      totalDays += m.dayCount;
      totalStops += m.stopCount;
      if (trip.country) stampSet.add(trip.country.toUpperCase());
      if (Array.isArray(trip.cities)) {
        trip.cities.forEach((city) => {
          if (city) stampSet.add(city);
        });
      }
    }

    return {
      tripCount: trips.length,
      totalDays,
      totalStops,
      savedCount: savedPlaces.length,
      stamps: Array.from(stampSet).slice(0, 8),
    };
  }, [trips, savedPlaces.length]);

  const activeLook = studioOpen ? draftLook : { ...defaultLook, ...(look || {}) };
  const lockedDraftItems = useMemo(() => {
    const locked = [];
    for (const partKey of Object.keys(travelerParts)) {
      const val = draftLook[partKey];
      const reqLv = getItemUnlockLevel(partKey, val);
      if (val && reqLv > rpg.level) {
        const hit = (travelerParts[partKey] || []).find((x) => x[0] === val);
        locked.push({
          partKey,
          value: val,
          reqLv,
          label: hit ? (isThai ? hit[1] : hit[2]) : val,
        });
      }
    }
    return locked;
  }, [draftLook, rpg.level, travelerParts, isThai]);

  const displayName =
    nickname ||
    (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");

  const displayBio =
    meta.bio ||
    (isThai
      ? "รวมแผนเดินทาง หมุดสถานที่ และเช็กลิสต์สำคัญไว้ในพาสปอร์ตเดียว"
      : "Keep your itineraries, favorite places, and travel checklists in one passport.");

  function openStudio(defaultTab = "wardrobe") {
    setDraftNickname(nickname || draftNickname);
    setDraftLook({ ...defaultLook, ...(look || {}) });
    setDraftHomeCity(meta.homeCity);
    setDraftBio(meta.bio);
    setDraftStyles(meta.styles);
    setStudioTab(defaultTab);
    setErrorMsg("");
    setSuccessMsg("");
    setStudioOpen(true);
  }

  function closeStudio() {
    setStudioOpen(false);
    setStudioWalking(false);
    setDraftLook({ ...defaultLook, ...(look || {}) });
    setDraftNickname(nickname || "");
    setDraftHomeCity(meta.homeCity);
    setDraftBio(meta.bio);
    setDraftStyles(meta.styles);
  }

  function randomizeLook() {
    const next = { ...draftLook };
    for (const key of Object.keys(travelerParts)) {
      const allChoices = travelerParts[key] || [];
      const unlocked = allChoices.filter((item) => Number(item[3] || 1) <= rpg.level);
      const pool = unlocked.length > 0 ? unlocked : allChoices;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) next[key] = pick[0];
    }
    setDraftLook(next);
  }

  function applyUnlockedDraft() {
    setDraftLook((prev) => sanitizeLookForLevel(prev, rpg.level));
    setErrorMsg("");
  }

  function toggleStyle(styleId) {
    setDraftStyles((prev) => {
      if (prev.includes(styleId)) return prev.filter((id) => id !== styleId);
      if (prev.length >= 4) return [...prev.slice(1), styleId];
      return [...prev, styleId];
    });
  }

  const activePartyMode = rpgState?.partyMode || "solo";
  const savedCompanions = Array.isArray(rpgState?.companions) ? rpgState.companions : [];
  const visibleCompanions = useMemo(() => {
    if (activePartyMode === "solo") return [];
    if (activePartyMode === "duo") {
      return [savedCompanions[0] || createDefaultCompanion(0)];
    }
    const base = savedCompanions.length >= 2
      ? savedCompanions.slice(0, 3)
      : [
          savedCompanions[0] || createDefaultCompanion(0),
          savedCompanions[1] || createDefaultCompanion(1),
        ];
    return base;
  }, [activePartyMode, savedCompanions]);

  function handleChangePartyMode(nextMode) {
    persistRpgUpdate(
      (prev) => {
        const currentComps = Array.isArray(prev.companions) ? [...prev.companions] : [];
        if (nextMode === "duo" && currentComps.length < 1) {
          currentComps.push(createDefaultCompanion(0));
        } else if (nextMode === "squad") {
          while (currentComps.length < 2) {
            currentComps.push(createDefaultCompanion(currentComps.length));
          }
        }
        return { ...prev, partyMode: nextMode, companions: currentComps.slice(0, 3) };
      },
      () =>
        nextMode === "solo"
          ? isThai ? "เปลี่ยนเป็นโหมดเดินทางคนเดียวแล้ว" : "Switched to Solo mode"
          : nextMode === "duo"
            ? isThai ? "เปลี่ยนเป็นโหมดคู่หู (2 คน) แล้ว" : "Switched to Duo mode (2 travelers)"
            : isThai ? "เปลี่ยนเป็นโหมดแก๊งเพื่อนแล้ว! กด + เพิ่มสมาชิกได้สูงสุด 4 คน" : "Switched to Squad mode! Add up to 4 travelers"
    );
  }

  function handleAddCompanion() {
    persistRpgUpdate(
      (prev) => {
        const currentComps = Array.isArray(prev.companions) ? [...prev.companions] : [];
        if (currentComps.length >= 3) return prev;
        const nextComps = [...currentComps, createDefaultCompanion(currentComps.length)];
        return {
          ...prev,
          partyMode: nextComps.length >= 2 ? "squad" : "duo",
          companions: nextComps,
        };
      },
      () => (isThai ? "เพิ่มเพื่อนร่วมทริปในทีมแล้ว!" : "Added a companion to your crew!")
    );
  }

  function handleRemoveCompanion(index) {
    persistRpgUpdate(
      (prev) => {
        const currentComps = Array.isArray(prev.companions) ? [...prev.companions] : [];
        const nextComps = currentComps.filter((_, i) => i !== index);
        const nextMode = nextComps.length === 0 ? "solo" : nextComps.length === 1 ? "duo" : "squad";
        return { ...prev, partyMode: nextMode, companions: nextComps };
      },
      () => (isThai ? "อัปเดตจำนวนสมาชิกในทีมแล้ว" : "Updated crew size")
    );
  }

  function handleRandomizeCompanion(index) {
    persistRpgUpdate(
      (prev) => {
        const base =
          prev.partyMode === "duo"
            ? [prev.companions?.[0] || createDefaultCompanion(0)]
            : prev.companions?.length >= 2
              ? [...prev.companions]
              : [
                  prev.companions?.[0] || createDefaultCompanion(0),
                  prev.companions?.[1] || createDefaultCompanion(1),
                ];
        const target = base[index] || createDefaultCompanion(index);
        const nextLook = { ...target.look };
        for (const key of Object.keys(travelerParts)) {
          const allChoices = travelerParts[key] || [];
          const unlocked = allChoices.filter((item) => Number(item[3] || 1) <= rpg.level);
          const pool = unlocked.length > 0 ? unlocked : allChoices;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          if (pick) nextLook[key] = pick[0];
        }
        base[index] = { ...target, look: nextLook };
        return { ...prev, companions: base };
      },
      () => (isThai ? "สุ่มลุคเพื่อนร่วมทริปใหม่แล้ว!" : "Randomized companion look!")
    );
  }

  async function persistRpgUpdate(updater, feedbackBuilder) {
    if (rpgBusy) return;
    setRpgBusy(true);
    setErrorMsg("");
    try {
      const beforeLevel = rpg.level;
      const nextRaw = updater(rpgState);
      const saved = await saveRpgState({
        user,
        supabase,
        nextState: nextRaw,
        updateLocalUserMeta: updateLocalUserMetadata,
      });
      setRpgState(saved);
      const afterProgress = computeTravelerProgress({
        trips,
        savedCount: savedPlaces.length,
        nickname,
        sharedTripsCount,
        rpgState: saved,
      });
      if (afterProgress.level > beforeLevel) {
        setSuccessMsg(
          isThai
            ? `🎉 เลเวลอัปเป็น Lv.${afterProgress.level} (${afterProgress.rankTh})! ปลดล็อกไอเทมใหม่แล้ว`
            : `🎉 Leveled up to Lv.${afterProgress.level} (${afterProgress.rankEn})! New gear unlocked.`
        );
      } else if (feedbackBuilder) {
        setSuccessMsg(feedbackBuilder(afterProgress));
      }
    } catch {
      setErrorMsg(
        isThai ? "บันทึกข้อมูลความก้าวหน้าไม่สำเร็จ ลองอีกครั้ง" : "Could not save progress. Please try again."
      );
    } finally {
      setRpgBusy(false);
    }
  }

  async function handleCheckIn() {
    const today = getTodayDateIso();
    if (rpg.todayCheckedIn || rpgBusy) return;
    await persistRpgUpdate(
      (prev) => ({
        ...prev,
        checkInDates: Array.from(new Set([...(prev.checkInDates || []), today])),
      }),
      (after) =>
        isThai
          ? `เช็กอินรายวันสำเร็จ! รับ +40 EXP (ต่อเนื่อง ${after.streak} วัน)`
          : `Daily check-in complete! +40 EXP (${after.streak}-day streak)`
    );
  }

  async function handleClaimQuest(quest) {
    if (!quest || !quest.claimable || rpgBusy) return;
    await persistRpgUpdate(
      (prev) => ({
        ...prev,
        claimedQuests: Array.from(new Set([...(prev.claimedQuests || []), quest.id])),
      }),
      () =>
        isThai
          ? `รับรางวัลภารกิจ "${quest.titleTh}" +${quest.exp} EXP เรียบร้อย!`
          : `Quest "${quest.titleEn}" claimed! +${quest.exp} EXP`
    );
  }

  async function handleSelectClass(classId) {
    if (classId === rpgState.classId || rpgBusy) return;
    const picked = TRAVELER_CLASSES.find((c) => c.id === classId);
    await persistRpgUpdate(
      (prev) => ({ ...prev, classId }),
      () =>
        picked
          ? isThai
            ? `เปลี่ยนสายอาชีพเป็น ${picked.icon} ${picked.nameTh} แล้ว!`
            : `Switched class to ${picked.icon} ${picked.nameEn}!`
          : ""
    );
  }

  function goToAiByClass(classOverride) {
    const cls = classOverride || rpg.activeClass;
    const styleNames = TRAVEL_STYLES.filter((s) => meta.styles.includes(s.id))
      .map((s) => (isThai ? s.th : s.en))
      .join(", ");
    const basePrompt = isThai ? cls.aiPromptTh : cls.aiPromptEn;
    const fullPrompt = styleNames
      ? isThai
        ? `${basePrompt} (สไตล์ที่ชอบ: ${styleNames})`
        : `${basePrompt} (Preferred styles: ${styleNames})`
      : basePrompt;
    navigate(
      `/ai?class=${encodeURIComponent(cls.id)}&pace=${encodeURIComponent(cls.defaultPace)}&preset=${encodeURIComponent(fullPrompt)}`
    );
  }

  async function handleSaveStudio(event) {
    event.preventDefault();
    const trimmedName = draftNickname.trim() || (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");
    if (busy) return;

    if (studioTab === "wardrobe" && lockedDraftItems.length > 0) {
      setErrorMsg(
        isThai
          ? `คุณกำลังลองสวมไอเทมที่ยังล็อกอยู่ (${lockedDraftItems.map((x) => `${x.label} · Lv.${x.reqLv}`).join(", ")}) — เก็บ EXP เพิ่ม หรือกด "สวมเฉพาะไอเทมที่ปลดล็อกแล้ว"`
          : `You are previewing locked gear (${lockedDraftItems.map((x) => `${x.label} · Lv.${x.reqLv}`).join(", ")}). Gain more EXP or click "Use unlocked items only".`
      );
      return;
    }

    const safeLook = sanitizeLookForLevel(draftLook, rpg.level);
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await saveProfile({ nickname: trimmedName, look: safeLook });
      const nextMeta = {
        homeCity: draftHomeCity.trim().slice(0, 60),
        bio: draftBio.trim().slice(0, 140),
        styles: draftStyles,
      };
      try {
        getAppStorage().setItem(getMetaKey(user), JSON.stringify(nextMeta));
        sessionStorage.removeItem("nuvyu.profile-draft");
      } catch {}

      setMeta(nextMeta);
      setDraftNickname(trimmedName);
      setDraftLook(safeLook);
      setStudioWalking(false);
      setStudioOpen(false);
      setSuccessMsg(
        isThai
          ? "บันทึกโปรไฟล์และตัวละครเรียบร้อยแล้ว"
          : "Profile and traveler character saved."
      );
    } catch {
      setErrorMsg(
        isThai
          ? "บันทึกโปรไฟล์ไม่ได้ กรุณาลองอีกครั้ง"
          : "Could not save your profile. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (busy) return;
    setBusy(true);
    setErrorMsg("");
    try {
      if (user?.isLocalAuth) {
        signOutLocal();
      } else if (supabase) {
        const res = await supabase.auth.signOut({ scope: "local" });
        if (res.error) throw res.error;
      }
      navigate(loginPath);
    } catch {
      setErrorMsg(
        isThai
          ? "ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง"
          : "Could not sign out. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSetPassword(event) {
    event.preventDefault();
    if (!supabase || !user || user.isLocalAuth || pwBusy) return;
    setPwMsg(null);
    if (pw1.length < 6) {
      setPwMsg({
        type: "error",
        text: isThai
          ? "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"
          : "Password must be at least 6 characters.",
      });
      return;
    }
    if (pw1 !== pw2) {
      setPwMsg({
        type: "error",
        text: isThai ? "รหัสผ่านทั้งสองช่องไม่ตรงกัน" : "Passwords do not match.",
      });
      return;
    }
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw1 });
      if (error) throw error;
      setPw1("");
      setPw2("");
      setPwMsg({
        type: "info",
        text: isThai
          ? `บันทึกรหัสผ่านให้บัญชี ${user.email} เรียบร้อยแล้ว! ตอนนี้เข้าสู่ระบบด้วยอีเมลหรือ Google จะซิงก์ข้อมูลชุดเดียวกันทันที`
          : `Password saved for ${user.email}! Email and Google sign-in now sync the exact same account.`,
      });
    } catch {
      setPwMsg({
        type: "error",
        text: isThai
          ? "บันทึกรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
          : "Could not save password. Please try again.",
      });
    } finally {
      setPwBusy(false);
    }
  }

  async function handleMigrateLocalTrips() {
    if (busy || !selectedMigrateTrips.length) return;
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const docMap = new Map(
        selectedMigrateTrips.flatMap((tr) => (tr.documents ?? []).map((d) => [d.id, d]))
      );
      const blobs = [];
      for (const [id, metaDoc] of docMap) {
        const blob = await localDocs.readDocument(id);
        if (!blob || blob.type !== metaDoc.type || blob.size !== metaDoc.size) {
          throw new Error("Missing attachment");
        }
        blobs.push({ id, blob });
      }
      if (blobs.length) await documents.writeDocuments(blobs);
      const ok = await importTrips(selectedMigrateTrips);
      if (!ok) throw new Error("Import failed");
      setSelectedLocalIds([]);
      setMigrateOpen(false);
      setSuccessMsg(isThai ? "นำเข้าทริปเข้าสู่บัญชีเรียบร้อยแล้ว" : "Trips imported to your account.");
    } catch {
      setErrorMsg(
        isThai
          ? "นำเข้าทริปไม่สำเร็จ ตรวจสอบไฟล์แนบและการเชื่อมต่อแล้วลองอีกครั้ง"
          : "Import failed. Check your attachments and connection, then try again."
      );
    } finally {
      setBusy(false);
    }
  }

  const activeStyleObjects = TRAVEL_STYLES.filter((s) => meta.styles.includes(s.id));

  return (
    <main className="nvp-page" id="profile-page-root">
      {/* ── Boutique Traveler Membership Card ────────────────────────────── */}
      <section className="nvp-passport" aria-label={t("profile")}>
        <div className="nvp-passport-top">
          <div className="nvp-passport-top-left">
            <div className="nvp-kicker">
              <span className="nvp-kicker-dot" aria-hidden="true" />
              <span>{isThai ? "สมุดพาสปอร์ตนักเดินทาง" : "TRAVELER PASSPORT"}</span>
            </div>
            <div className="nvp-rank-row">
              <span className="nvp-rank-badge">
                <Trophy size={12} aria-hidden="true" />
                {isThai ? rpg.rankTh : rpg.rankEn}
              </span>
              <span className="nvp-class-badge">
                <span>{rpg.activeClass.icon}</span>
                <span>{isThai ? rpg.activeClass.nameTh : rpg.activeClass.nameEn}</span>
              </span>
            </div>
          </div>

          <div className="nvp-passport-top-right">
            <span className={`nvp-status-pill ${user ? "is-cloud" : ""}`}>
              {cloud ? <Cloud size={13} aria-hidden="true" /> : <HardDrive size={13} aria-hidden="true" />}
              {user
                ? user.email
                : isThai
                  ? "โหมดผู้เยี่ยมชม · บันทึกบนเครื่อง"
                  : "Guest mode · This device"}
            </span>

            {user ? (
              <button
                type="button"
                id="profile-signout-btn"
                className="nvp-btn-top-action"
                onClick={handleSignOut}
                disabled={busy}
              >
                <LogOut size={13} aria-hidden="true" />
                {isThai ? "ออกจากระบบ" : "Sign out"}
              </button>
            ) : (
              <Link
                to={loginPath}
                id="profile-signin-link"
                className="nvp-btn-top-action"
                style={{ background: "#f37549", color: "#fff", borderColor: "#f37549", fontWeight: 700 }}
              >
                <LogIn size={14} aria-hidden="true" />
                {isThai ? "เข้าสู่ระบบ / สมัครสมาชิก" : "Sign in / Sign up"}
              </Link>
            )}
          </div>
        </div>

        <div className="nvp-passport-body">
          {/* Travel Crew Character Stage Card (Solo / Duo / Squad) */}
          <div
            className={`nvp-avatar-stage is-aura-${activeLook.aura || "warm"} nvp-crew-stage is-crew-${activePartyMode}`}
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              overflow: "hidden",
              padding: "30px 10px 10px",
              height: "auto",
              minHeight: 164,
              width: activePartyMode === "solo" ? 164 : activePartyMode === "duo" ? 188 : 224,
              maxWidth: "100%",
            }}
          >
            <span className="nvp-stage-lv" aria-label={`Level ${rpg.level}`}>
              Lv.{rpg.level}
            </span>
            <div
              className="nvp-crew-lineup"
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                width: "100%",
                flex: 1,
                padding: "4px 2px 2px",
              }}
            >
              <div
                style={{
                  width: visibleCompanions.length === 0 ? 74 : visibleCompanions.length === 1 ? 62 : visibleCompanions.length === 2 ? 52 : 46,
                  flexShrink: 0,
                  zIndex: 4,
                  lineHeight: 0,
                }}
                title={displayName}
              >
                <TravelerArt look={activeLook} pose={activeLook.pose || "stride"} walking={false} />
              </div>
              {visibleCompanions.map((comp, idx) => (
                <button
                  key={comp.id || idx}
                  type="button"
                  onClick={() => handleRandomizeCompanion(idx)}
                  title={isThai ? "คลิกเพื่อสุ่มลุคเพื่อนคนนี้" : "Click to randomize this companion"}
                  style={{
                    width: visibleCompanions.length === 1 ? 60 : visibleCompanions.length === 2 ? 50 : 44,
                    marginLeft: visibleCompanions.length >= 2 ? -6 : -2,
                    flexShrink: 0,
                    background: "transparent",
                    border: 0,
                    padding: 0,
                    lineHeight: 0,
                    cursor: "pointer",
                    zIndex: 3 - idx,
                  }}
                >
                  <TravelerArt look={comp.look} pose={comp.look?.pose || TRIP_COVER_POSES[(idx + 1) % TRIP_COVER_POSES.length]} walking={false} />
                </button>
              ))}
            </div>
            <div
              className="nvp-crew-bar"
              role="group"
              aria-label={isThai ? "โหมดทีมเดินทาง" : "Travel crew mode"}
              style={{
                position: "relative",
                zIndex: 20,
                marginTop: 8,
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                background: "rgba(255,255,255,0.95)",
                border: "1px solid #e2e4db",
                borderRadius: 999,
                padding: 3,
              }}
            >
              {PARTY_MODES.map((pm) => {
                const isActive = activePartyMode === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    id={`profile-party-${pm.id}`}
                    aria-pressed={isActive}
                    onClick={() => handleChangePartyMode(pm.id)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 0,
                      borderRadius: 999,
                      padding: "4px 4px",
                      fontSize: 11,
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                      background: isActive ? "#142b35" : "transparent",
                      color: isActive ? "#fff" : "#51615c",
                    }}
                  >
                    {isThai ? pm.th : pm.en}
                  </button>
                );
              })}
              {activePartyMode === "squad" && visibleCompanions.length < 3 && (
                <button
                  type="button"
                  id="profile-party-add"
                  aria-label={isThai ? "เพิ่มเพื่อนในแก๊ง" : "Add crew member"}
                  onClick={handleAddCompanion}
                  title={isThai ? "เพิ่มเพื่อนในแก๊ง (สูงสุด 4 คน)" : "Add crew member (max 4)"}
                  style={{
                    border: 0,
                    borderRadius: 999,
                    width: 24,
                    height: 24,
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    background: "#fcf3df",
                    color: "#c84b20",
                  }}
                >
                  +
                </button>
              )}
              {activePartyMode === "squad" && visibleCompanions.length >= 3 && (
                <button
                  type="button"
                  id="profile-party-remove"
                  aria-label={isThai ? "ลดจำนวนสมาชิกในแก๊ง" : "Remove crew member"}
                  onClick={() => handleRemoveCompanion(visibleCompanions.length - 1)}
                  title={isThai ? "ลดจำนวนสมาชิก" : "Remove member"}
                  style={{
                    border: 0,
                    borderRadius: 999,
                    width: 24,
                    height: 24,
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    background: "#f4f4ef",
                    color: "#6a7974",
                  }}
                >
                  −
                </button>
              )}
            </div>
          </div>

          {/* Traveler Identity Details */}
          <div className="nvp-identity">
            <div className="nvp-name-row">
              <h1>
                {displayName}
                <span className="nv-coral-dot">.</span>
              </h1>
              {meta.homeCity && (
                <span className="nvp-home-base">
                  <MapPin size={14} aria-hidden="true" />
                  {meta.homeCity}
                </span>
              )}
            </div>

            <p className="nvp-bio">{displayBio}</p>

            {activeStyleObjects.length > 0 && (
              <div className="nvp-styles-row" aria-label={isThai ? "สไตล์การเดินทาง" : "Travel styles"}>
                {activeStyleObjects.map((style) => (
                  <span key={style.id} className="nvp-style-tag">
                    {isThai ? style.th : style.en}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="nvp-hero-actions">
            <button
              type="button"
              id="profile-open-studio"
              className="nvp-btn-primary"
              onClick={() => (studioOpen ? closeStudio() : openStudio("wardrobe"))}
            >
              <Palette size={16} aria-hidden="true" />
              {studioOpen
                ? isThai
                  ? "ปิดสตูดิโอแก้ไข"
                  : "Close editor"
                : isThai
                  ? "แต่งตัวละคร & สายอาชีพ"
                  : "Customize & Class"}
            </button>

            <button
              type="button"
              id="profile-edit-info-btn"
              className="nvp-btn-secondary"
              onClick={() => openStudio("identity")}
            >
              <User size={15} aria-hidden="true" />
              {isThai ? "แก้ชื่อเล่น & สไตล์เที่ยว" : "Edit bio & travel style"}
            </button>
          </div>
        </div>

        {/* Tight Cream EXP + Check-In + Stats Strip */}
        <div className="nvp-boarding-pass">
          <div className="nvp-boarding-main">
            <div className="nvp-exp-info">
              <div className="nvp-exp-head">
                <strong id="profile-exp-summary">
                  Lv.{rpg.level} · {rpg.totalExp.toLocaleString()} / {rpg.nextLevelExp.toLocaleString()} EXP
                </strong>
                <span>
                  {isThai
                    ? `อีก ${rpg.expToNext.toLocaleString()} EXP ถึง Lv.${rpg.level + 1}`
                    : `${rpg.expToNext.toLocaleString()} EXP to Lv.${rpg.level + 1}`}
                </span>
              </div>
              <div
                className="nvp-exp-track"
                role="progressbar"
                aria-valuenow={rpg.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={isThai ? "ความคืบหน้า EXP" : "EXP progress"}
              >
                <div className="nvp-exp-fill" style={{ width: `${rpg.progressPct}%` }} />
              </div>
            </div>

            <div className="nvp-passport-footer">
              <div className="nvp-stat-cell">
                <span className="nvp-stat-value">{stats.tripCount}</span>
                <span className="nvp-stat-label">{isThai ? "ทริปทั้งหมด" : "Trips planned"}</span>
              </div>
              <div className="nvp-stat-cell">
                <span className="nvp-stat-value">{stats.totalDays}</span>
                <span className="nvp-stat-label">{isThai ? "วันเดินทางรวม" : "Travel days"}</span>
              </div>
              <div className="nvp-stat-cell">
                <span className="nvp-stat-value">{stats.totalStops}</span>
                <span className="nvp-stat-label">{isThai ? "จุดหมายในแผน" : "Planned stops"}</span>
              </div>
              <div className="nvp-stat-cell">
                <span className="nvp-stat-value">{stats.savedCount}</span>
                <span className="nvp-stat-label">{isThai ? "สถานที่ที่บันทึก" : "Saved places"}</span>
              </div>
            </div>
          </div>

          <div className="nvp-boarding-stub">
            <button
              type="button"
              id="profile-checkin-btn"
              className={`nvp-checkin-btn ${rpg.todayCheckedIn ? "is-done" : ""}`}
              disabled={rpg.todayCheckedIn || rpgBusy}
              onClick={handleCheckIn}
            >
              <Flame size={15} aria-hidden="true" />
              <span>
                {rpg.todayCheckedIn
                  ? isThai
                    ? `เช็กอินวันนี้แล้ว ✓ · ต่อเนื่อง ${rpg.streak} วัน`
                    : `Checked in ✓ · ${rpg.streak}d streak`
                  : isThai
                    ? "เช็กอินรับ +40 EXP"
                    : "Check in +40 EXP"}
              </span>
            </button>
          </div>
        </div>

        {/* Passport Destination Stamps */}
        {stats.stamps.length > 0 && (
          <div className="nvp-stamps-bar">
            <span className="nvp-stamps-label">
              {isThai ? "ตราประทับในพาสปอร์ต" : "PASSPORT STAMPS"}
            </span>
            {stats.stamps.map((stamp) => (
              <span key={stamp} className="nvp-stamp">
                <span className="nvp-stamp-dot" aria-hidden="true" />
                {stamp}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Status feedback banners */}
      {successMsg && (
        <div className="nvp-banner is-success" role="status">
          <Check size={16} aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="nvp-banner is-error" role="alert">
          <span>{errorMsg}</span>
        </div>
      )}
      {user && tripsError && (
        <div className="nvp-banner is-error nvp-banner-between" role="status">
          <span>
            {isThai
              ? "โหลดหรือบันทึกข้อมูลบัญชีไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วโหลดหน้าใหม่"
              : "Account data could not load or save. Check your connection and reload."}
          </span>
          <button
            type="button"
            className="nvp-btn-secondary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{isThai ? "โหลดใหม่" : "Reload"}</span>
          </button>
        </div>
      )}

      {/* ── Expandable 4-Tab Traveler Atelier Studio ──────────────────────── */}
      {studioOpen && (
        <section
          className="nvp-studio"
          id="traveler-atelier-studio"
          aria-label={isThai ? "สตูดิโอปรับแต่งโปรไฟล์และตัวละคร" : "Profile and traveler studio"}
        >
          <div className="nvp-studio-header">
            <div className="nvp-studio-title">
              <h2>{isThai ? "สตูดิโอนักเดินทาง" : "Traveler Atelier"}</h2>
              <p>
                {isThai
                  ? "แต่งลุค ปลดล็อกไอเทมตามเลเวล เลือกสายอาชีพเพื่อรับโบนัส EXP และใช้เป็นคู่หูใน AI & แผนที่"
                  : "Customize gear, unlock level rewards, pick a Traveler Class for EXP perks & AI presets."}
              </p>
            </div>

            <div className="nvp-studio-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                id="studio-tab-wardrobe"
                aria-selected={studioTab === "wardrobe"}
                className={`nvp-studio-tab ${studioTab === "wardrobe" ? "is-active" : ""}`}
                onClick={() => setStudioTab("wardrobe")}
              >
                <Palette size={15} aria-hidden="true" />
                {isThai ? "แต่งตัว & อุปกรณ์" : "Gear & Look"}
              </button>
              <button
                type="button"
                role="tab"
                id="studio-tab-class"
                aria-selected={studioTab === "class"}
                className={`nvp-studio-tab ${studioTab === "class" ? "is-active" : ""}`}
                onClick={() => setStudioTab("class")}
              >
                <Shield size={15} aria-hidden="true" />
                {isThai ? "อาชีพ & ค่าพลัง" : "Class & Stats"}
              </button>
              <button
                type="button"
                role="tab"
                id="studio-tab-roadmap"
                aria-selected={studioTab === "roadmap"}
                className={`nvp-studio-tab ${studioTab === "roadmap" ? "is-active" : ""}`}
                onClick={() => setStudioTab("roadmap")}
              >
                <Award size={15} aria-hidden="true" />
                {isThai ? "เส้นทางเลเวล" : "Level Roadmap"}
              </button>
              <button
                type="button"
                role="tab"
                id="studio-tab-identity"
                aria-selected={studioTab === "identity"}
                className={`nvp-studio-tab ${studioTab === "identity" ? "is-active" : ""}`}
                onClick={() => setStudioTab("identity")}
              >
                <User size={15} aria-hidden="true" />
                {isThai ? "ข้อมูลส่วนตัว" : "Identity"}
              </button>
            </div>
          </div>

          <div className="nvp-studio-grid nvp-editorial-grid">
            {/* Left Column: Full-Crew Warm-Paper Editorial Canvas (IMG_7253 style) */}
            <div className={`nvp-studio-preview nvp-editorial-canvas is-aura-${draftLook.aura || "warm"}`}>
              {/* Decorative Mt. Fuji Postage Stamp & Postmark */}
              <svg className="nvp-deco-stamp" viewBox="0 0 86 70" aria-hidden="true">
                <g transform="rotate(8 43 35)">
                  <rect x="24" y="6" width="46" height="54" rx="2" fill="#fffaf0" stroke="#31424a" strokeWidth="1.6" strokeDasharray="3 2" />
                  <rect x="30" y="12" width="34" height="42" fill="#d97149" />
                  <circle cx="48" cy="24" r="5" fill="#fffaf0" />
                  <path d="M30 54 L47 32 L64 54 Z" fill="#2d4847" />
                  <path d="M42 38 L47 32 L52 38 L49 40 L47 38 L45 40 Z" fill="#fffaf0" />
                </g>
                <path d="M4 22q10-4 20 0M4 28q10-4 20 0M4 34q10-4 20 0" fill="none" stroke="#c8946e" strokeWidth="1.4" strokeLinecap="round" />
              </svg>

              {/* Decorative Passport Sticker */}
              <svg className="nvp-deco-passport" viewBox="0 0 64 56" aria-hidden="true">
                <g transform="rotate(-10 32 28)">
                  <rect x="14" y="8" width="34" height="42" rx="3" fill="#d26c47" stroke="#fffaf0" strokeWidth="2" strokeDasharray="3 2" />
                  <circle cx="31" cy="25" r="8" fill="none" stroke="#fffaf0" strokeWidth="1.3" />
                  <ellipse cx="31" cy="25" rx="4" ry="8" fill="none" stroke="#fffaf0" strokeWidth="1.1" />
                  <path d="M23 25h16" stroke="#fffaf0" strokeWidth="1.1" />
                  <text x="31" y="42" textAnchor="middle" fill="#fffaf0" fontSize="6" fontWeight="700" letterSpacing="0.8">PASSPORT</text>
                </g>
              </svg>

              <div className="nvp-editorial-stage-top">
                <span className="nvp-stage-lv">Lv.{rpg.level}</span>
                <div className="nvp-preview-class-line">
                  {rpg.activeClass.icon} {isThai ? rpg.activeClass.nameTh : rpg.activeClass.nameEn}
                </div>
              </div>

              {/* Full Crew Lineup standing together on warm editorial paper (Solo / Duo facing / Squad interacting) */}
              <div className={`nvp-editorial-lineup is-mode-${activePartyMode} is-count-${1 + visibleCompanions.length}`}>
                <div className="nvp-editorial-member is-main" title={draftNickname || displayName}>
                  <TravelerArt look={draftLook} pose={draftLook.pose || "stride"} walking={false} />
                  <span className="nvp-member-tag">{draftNickname || displayName}</span>
                </div>
                {activePartyMode === "duo" && visibleCompanions.length >= 1 && (
                  <span className="nvp-duo-interact-pill" aria-hidden="true">
                    {isThai ? "☕ ชนแก้ว · คุยแผน" : "☕ Cheers!"}
                  </span>
                )}
                {visibleCompanions.map((comp, idx) => (
                  <button
                    key={comp.id || idx}
                    type="button"
                    className={`nvp-editorial-member is-comp ${activePartyMode === "duo" && idx === 0 ? "is-duo-partner" : ""}`}
                    onClick={() => handleRandomizeCompanion(idx)}
                    title={isThai ? "คลิกเพื่อสุ่มลุคเพื่อนคนนี้" : "Click to randomize this companion"}
                  >
                    <TravelerArt
                      look={comp.look}
                      pose={comp.look?.pose || TRIP_COVER_POSES[(idx + 1) % TRIP_COVER_POSES.length]}
                      flip={activePartyMode === "duo" && idx === 0}
                      walking={false}
                    />
                    <span className="nvp-member-tag">{comp.name}</span>
                  </button>
                ))}
              </div>

              {/* Solo / Duo / Squad Switcher right below the lineup */}
              <div className="nvp-editorial-party-bar" role="group" aria-label={isThai ? "โหมดทีมเดินทาง" : "Travel crew mode"}>
                {PARTY_MODES.map((pm) => {
                  const isActive = activePartyMode === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      className={`nvp-party-pill ${isActive ? "is-active" : ""}`}
                      aria-pressed={isActive}
                      onClick={() => handleChangePartyMode(pm.id)}
                    >
                      {isThai ? pm.th : pm.en}
                    </button>
                  );
                })}
              </div>

              <div className="nvp-preview-controls">
                <button
                  type="button"
                  id="studio-randomize-btn"
                  className="nvp-preview-btn"
                  onClick={randomizeLook}
                >
                  <Shuffle size={14} aria-hidden="true" />
                  {isThai ? "สุ่มลุค" : "Random"}
                </button>
                {visibleCompanions.length < 3 && (
                  <button
                    type="button"
                    className="nvp-preview-btn"
                    onClick={handleAddCompanion}
                  >
                    <Users size={14} aria-hidden="true" />
                    {isThai ? "+ เพิ่มเพื่อน" : "+ Add friend"}
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Dashed-Border Editorial Wardrobe Panel (IMG_7253 style) */}
            <form className="nvp-form nvp-editorial-panel" onSubmit={handleSaveStudio}>
              {studioTab === "wardrobe" && (
                <div className="nvp-wardrobe-groups">
                  <div className="nvp-editorial-panel-head">
                    <h3>{isThai ? "ระบบแต่งตัวตามสายอาชีพ & จุดหมาย" : "Traveler Wardrobe & Gear"}</h3>
                    <small>{isThai ? "กดที่หมวดหมู่ด้านล่างเพื่อกางไอเทม" : "Tap any category below to expand items"}</small>
                  </div>

                  {/* Seasonal & Style Tag Auto-Suggest / Auto-Equip Banner */}
                  {(() => {
                    const suggestion = suggestAvatarForTrips(trips, meta.styles, locale);
                    return (
                      <div className="nvp-autosuggest-bar" id="avatar-autosuggest-bar">
                        <div className="nvp-autosuggest-copy">
                          <span className="nvp-autosuggest-kicker">
                            <Sparkles size={13} aria-hidden="true" />
                            {isThai ? "แนะนำชุดตามฤดูและสไตล์เที่ยว" : "Smart Trip Outfit Suggest"}
                          </span>
                          <p>{isThai ? suggestion.titleTh : suggestion.titleEn}</p>
                        </div>
                        <button
                          type="button"
                          id="avatar-auto-equip-btn"
                          className="nvp-autosuggest-btn"
                          onClick={() => setDraftLook((prev) => ({ ...prev, ...suggestion.patch }))}
                          disabled={busy}
                        >
                          <Wand2 size={13} aria-hidden="true" />
                          {isThai ? "สวมชุดแนะนำ" : "Auto-Equip"}
                        </button>
                      </div>
                    );
                  })()}

                  <div className="nvp-field">
                    <label htmlFor="profile-nickname">
                      {isThai ? "ชื่อเล่นนักเดินทาง" : "Traveler nickname"}
                    </label>
                    <input
                      id="profile-nickname"
                      className="nvp-input"
                      autoComplete="nickname"
                      maxLength={40}
                      placeholder={isThai ? "ให้เราเรียกคุณว่าอะไรดี?" : "What should we call you?"}
                      value={draftNickname}
                      onChange={(e) => setDraftNickname(e.target.value)}
                      disabled={busy}
                    />
                  </div>

                  {lockedDraftItems.length > 0 && (
                    <div id="studio-locked-notice" className="nvp-locked-notice" role="status">
                      <div>
                        <Lock size={15} aria-hidden="true" />
                        <span>
                          {isThai
                            ? `ลองสวมไอเทม ${lockedDraftItems.map((x) => `${x.label} (Lv.${x.reqLv})`).join(", ")} · เก็บ EXP เพิ่มเพื่อปลดล็อกถาวร`
                            : `Previewing locked gear: ${lockedDraftItems.map((x) => `${x.label} (Lv.${x.reqLv})`).join(", ")} — gain EXP to unlock.`}
                        </span>
                      </div>
                      <button
                        type="button"
                        id="studio-use-unlocked-btn"
                        className="nvp-btn-secondary"
                        onClick={applyUnlockedDraft}
                      >
                        {isThai ? "สวมเฉพาะไอเทมที่ปลดล็อกแล้ว" : "Use unlocked items only"}
                      </button>
                    </div>
                  )}

                  {/* 4 Dashed-Divider Collapsible Sections (starts collapsed; click any section to expand inline!) */}
                  <div className="nvp-editorial-sections">
                    {WARDROBE_COLUMNS.map((col) => {
                      const isOpen = openWardrobeCol === col.id;
                      const itemCount = col.parts.reduce((sum, pk) => sum + (travelerParts[pk]?.length || 0), 0);
                      return (
                        <div key={col.id} className={`nvp-editorial-sec ${isOpen ? "is-open" : ""}`}>
                          <button
                            type="button"
                            id={`wardrobe-col-${col.id}`}
                            className={`nvp-cat-card ${isOpen ? "is-open" : ""}`}
                            aria-expanded={isOpen}
                            onClick={() => setOpenWardrobeCol((prev) => (prev === col.id ? null : col.id))}
                          >
                            <span className="nvp-cat-icon">
                              <WardrobeItemIcon
                                partKey={col.previewPart}
                                value={col.previewVal}
                                color={draftLook.top || "#d27447"}
                              />
                            </span>
                            <span className="nvp-cat-copy">
                              <strong>
                                {isThai ? col.th : col.en}{" "}
                                <span className="nvp-cat-en">({isThai ? col.en : col.th})</span>
                              </strong>
                              <small>{isThai ? col.subTh : col.subEn}</small>
                            </span>
                            <span className="nvp-cat-count">
                              {itemCount}
                              <ChevronRight
                                size={15}
                                aria-hidden="true"
                                className={`nvp-cat-chev ${isOpen ? "is-open" : ""}`}
                              />
                            </span>
                          </button>

                          {isOpen && (
                            <div className="nvp-cat-drawer" role="region" aria-label={isThai ? col.th : col.en}>
                              {col.parts
                                .filter((pk) => Array.isArray(travelerParts[pk]))
                                .map((partKey) => (
                                  <fieldset key={partKey} className="nvp-wardrobe-group" disabled={busy}>
                                    <legend>{(travelerLabels[partKey] || [partKey, partKey])[isThai ? 0 : 1]}</legend>
                                    <div className="nvp-tile-grid">
                                      {travelerParts[partKey].map(([val, thLabel, enLabel, unlockLv = 1]) => {
                                        const unlocked = isLookItemUnlocked(partKey, val, rpg.level);
                                        const selected = draftLook[partKey] === val;
                                        return (
                                          <button
                                            key={val}
                                            type="button"
                                            className={`nvp-item-tile ${selected ? "is-selected" : ""} ${unlocked ? "" : "is-locked"}`}
                                            aria-pressed={selected}
                                            onClick={() =>
                                              setDraftLook((prev) => ({
                                                ...prev,
                                                ...(partKey === "character" || partKey === "pet" || partKey === "aura"
                                                  ? {}
                                                  : { character: "custom" }),
                                                [partKey]: val,
                                              }))
                                            }
                                          >
                                            <WardrobeItemIcon
                                              partKey={partKey}
                                              value={val}
                                              color={partKey === "bagStyle" || partKey === "hat" ? (draftLook.bag || "#d27447") : (draftLook.top || "#d27447")}
                                            />
                                            <span className="nvp-tile-label">{isThai ? thLabel : enLabel}</span>
                                            {!unlocked && (
                                              <span className="nvp-lock-tag">
                                                <Lock size={10} aria-hidden="true" />
                                                Lv.{unlockLv}
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </fieldset>
                                ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {studioTab === "class" && (
                <div className="nvp-class-section">
                  <div className="nvp-class-grid">
                    {TRAVELER_CLASSES.map((cls) => {
                      const active = rpg.activeClass.id === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          id={`class-card-${cls.id}`}
                          className={`nvp-class-card ${active ? "is-active" : ""}`}
                          disabled={rpgBusy}
                          onClick={() => handleSelectClass(cls.id)}
                        >
                          <div className="nvp-class-card-top">
                            <span className="nvp-class-emoji">{cls.icon}</span>
                            <div className="nvp-class-titles">
                              <strong>{isThai ? cls.nameTh : cls.nameEn}</strong>
                              <small>{isThai ? cls.taglineTh : cls.taglineEn}</small>
                            </div>
                            {active && <span className="nvp-role-pill">{isThai ? "ใช้งานอยู่" : "Active"}</span>}
                          </div>
                          <p className="nvp-class-perk">{isThai ? cls.perkTh : cls.perkEn}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="nvp-class-footer">
                    <button
                      type="button"
                      id="studio-class-ai-btn"
                      className="nvp-btn-secondary"
                      onClick={() => goToAiByClass()}
                    >
                      <Wand2 size={15} aria-hidden="true" />
                      <span>
                        {isThai
                          ? `ใช้สายอาชีพ "${rpg.activeClass.nameTh}" สร้างทริปด้วย AI →`
                          : `Plan trip with "${rpg.activeClass.nameEn}" AI →`}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {studioTab === "roadmap" && (
                <div className="nvp-roadmap-section">
                  <div className="nvp-exp-breakdown">
                    <h3>{isThai ? "แหล่งที่มาของ EXP ปัจจุบัน" : "Current EXP Breakdown"}</h3>
                    <div className="nvp-breakdown-grid">
                      {rpg.breakdown.map((row) => (
                        <div key={row.id} className="nvp-breakdown-row">
                          <span>{isThai ? row.th : row.en}</span>
                          <strong>+{row.exp.toLocaleString()} EXP</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="nvp-roadmap-list">
                    <h3>{isThai ? "แผนที่ปลดล็อกเลเวล 1 – 10" : "Level 1–10 Unlock Roadmap"}</h3>
                    {unlockRoadmap.map((step) => {
                      const reached = rpg.level >= step.level;
                      const current = rpg.level === step.level;
                      return (
                        <div
                          key={step.level}
                          className={`nvp-roadmap-item ${reached ? "is-reached" : ""} ${current ? "is-current" : ""}`}
                        >
                          <div className="nvp-roadmap-head">
                            <span className="nvp-roadmap-lv">Lv.{step.level}</span>
                            <strong>{isThai ? step.th : step.en}</strong>
                            <small>{step.expRequired.toLocaleString()} EXP</small>
                          </div>
                          {step.items.length > 0 ? (
                            <div className="nvp-roadmap-items">
                              {step.items.map((it) => (
                                <span key={`${it.partKey}-${it.value}`} className="nvp-roadmap-chip">
                                  {reached ? "✓" : "🔒"} {isThai ? `${it.categoryTh}: ${it.thLabel}` : `${it.categoryEn}: ${it.enLabel}`}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="nvp-roadmap-starter">
                              {isThai ? "ชุดเริ่มต้นครบพร้อมออกเดินทาง" : "Starter traveler wardrobe unlocked"}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {studioTab === "identity" && (
                <>
                  <div className="nvp-field-grid">
                    <div className="nvp-field">
                      <label htmlFor="profile-nickname-id">
                        {isThai ? "ชื่อเล่น" : "Nickname"}
                      </label>
                      <input
                        id="profile-nickname-id"
                        className="nvp-input"
                        autoComplete="nickname"
                        maxLength={40}
                        placeholder={isThai ? "เช่น Sarut, มิ้นท์" : "e.g. Alex, Mint"}
                        value={draftNickname}
                        onChange={(e) => setDraftNickname(e.target.value)}
                        disabled={busy}
                      />
                    </div>

                    <div className="nvp-field">
                      <label htmlFor="profile-home-city">
                        {isThai ? "เมืองที่อยู่ / บ้านเกิด" : "Home base"}
                      </label>
                      <input
                        id="profile-home-city"
                        className="nvp-input"
                        maxLength={60}
                        placeholder={isThai ? "เช่น กรุงเทพฯ, ไทย" : "e.g. Bangkok, TH"}
                        value={draftHomeCity}
                        onChange={(e) => setDraftHomeCity(e.target.value)}
                        disabled={busy}
                      />
                    </div>
                  </div>

                  <div className="nvp-field">
                    <label htmlFor="profile-bio">
                      {isThai ? "แนะนำตัวสั้น ๆ" : "Short travel bio"}
                    </label>
                    <textarea
                      id="profile-bio"
                      className="nvp-textarea"
                      maxLength={140}
                      placeholder={
                        isThai
                          ? "เช่น ชอบเดินชิล แวะคาเฟ่ เก็บแสงเย็นตามเมืองใหญ่"
                          : "e.g. Coffee hunts, golden-hour walks, and train windows."
                      }
                      value={draftBio}
                      onChange={(e) => setDraftBio(e.target.value)}
                      disabled={busy}
                    />
                  </div>

                  <div className="nvp-field">
                    <label>
                      {isThai
                        ? "สไตล์การเที่ยวที่ชอบ (เลือกได้สูงสุด 4 ข้อ)"
                        : "Favorite travel styles (up to 4)"}
                    </label>
                    <div className="nvp-style-picker">
                      {TRAVEL_STYLES.map((style) => {
                        const selected = draftStyles.includes(style.id);
                        return (
                          <button
                            key={style.id}
                            type="button"
                            className="nvp-style-chip"
                            aria-pressed={selected}
                            onClick={() => toggleStyle(style.id)}
                          >
                            {selected && <Check size={13} aria-hidden="true" />}
                            <span>{isThai ? style.th : style.en}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <div className="nvp-studio-actions">
                <button
                  type="button"
                  className="nvp-btn-secondary"
                  disabled={busy}
                  onClick={closeStudio}
                >
                  {isThai ? "ยกเลิก" : "Cancel"}
                </button>
                {(studioTab === "wardrobe" || studioTab === "identity") && (
                  <button
                    type="submit"
                    id="profile-save-btn"
                    className="nvp-btn-primary"
                    disabled={busy}
                  >
                    <Check size={16} aria-hidden="true" />
                    {busy
                      ? isThai
                        ? "กำลังบันทึก…"
                        : "Saving…"
                      : isThai
                        ? "บันทึกโปรไฟล์"
                        : "Save profile"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Local-to-cloud migration prompt (only when signed in with unimported browser trips) */}
      {localOnlyTrips.length > 0 && !tripsError && (
        <section className="nvp-migrate-box">
          <div className="nvp-card-head">
            <div className="nvp-card-head-title">
              <span className="nvp-card-icon is-orange">
                <Upload size={17} aria-hidden="true" />
              </span>
              <div>
                <h2>
                  {isThai
                    ? `พบ ${localOnlyTrips.length} ทริปที่เก็บไว้ในเบราว์เซอร์นี้`
                    : `Found ${localOnlyTrips.length} local trip(s) in this browser`}
                </h2>
                <p>
                  {isThai
                    ? "คัดลอกทริปพร้อมไฟล์แนบเข้าสู่บัญชีของคุณได้ทันที"
                    : "Copy these trips and their attachments into your signed-in account."}
                </p>
              </div>
            </div>

            {!migrateOpen && (
              <button
                type="button"
                className="nvp-btn-secondary"
                onClick={() => {
                  setSelectedLocalIds(localOnlyTrips.map((tr) => tr.id));
                  setMigrateOpen(true);
                }}
              >
                {isThai ? "เลือกนำเข้า" : "Choose trips"}
              </button>
            )}
          </div>

          {migrateOpen && (
            <div className="backup-review">
              {localOnlyTrips.map((tr) => {
                const prepCount = (tr.checklist?.length || 0) + (tr.lists?.length || 0);
                return (
                  <label key={tr.id} className="tool-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedLocalIds.includes(tr.id)}
                      disabled={busy}
                      onChange={(e) =>
                        setSelectedLocalIds((prev) =>
                          e.target.checked ? [...prev, tr.id] : prev.filter((id) => id !== tr.id)
                        )
                      }
                    />
                    <span>
                      {tr.name}
                      {prepCount > 0
                        ? isThai
                          ? ` (${prepCount} รายการเตรียมตัว/ค่าใช้จ่าย)`
                          : ` (${prepCount} prep/expense items)`
                        : ""}
                    </span>
                  </label>
                );
              })}
              <div className="tool-buttons">
                <button
                  type="button"
                  className="primary"
                  disabled={busy || !selectedMigrateTrips.length}
                  onClick={handleMigrateLocalTrips}
                >
                  {busy ? "…" : isThai ? "นำเข้าทริปที่เลือก" : "Import selected trips"}
                </button>
                <button
                  type="button"
                  className="trip-button"
                  disabled={busy}
                  onClick={() => {
                    setMigrateOpen(false);
                    setSelectedLocalIds([]);
                  }}
                >
                  {isThai ? "ยกเลิก" : "Cancel"}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ── Main Two-Column Content Workspace ────────────────────────────── */}
      <div className="nvp-workspace">
        {/* Left Column: Quests & RPG Stats + Trips + Saved Destinations */}
        <div className="nvp-col">
          {/* Traveler Quests & Class Power Card */}
          <section className="nvp-card nvp-rpg-card" id="profile-rpg-quests" aria-labelledby="nvp-rpg-heading">
            <div className="nvp-card-head">
              <div className="nvp-card-head-title">
                <span className="nvp-card-icon is-sage">
                  <Trophy size={17} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="nvp-rpg-heading">
                    {isThai ? "ภารกิจ & ค่าพลังนักเดินทาง" : "Traveler Quests & Stats"}
                  </h2>
                  <p>
                    {isThai
                      ? `${rpg.activeClass.icon} ${rpg.activeClass.nameTh} · ${rpg.activeClass.perkTh}`
                      : `${rpg.activeClass.icon} ${rpg.activeClass.nameEn} · ${rpg.activeClass.perkEn}`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="profile-class-ai-btn"
                className="nvp-btn-secondary nvp-btn-compact"
                onClick={() => goToAiByClass()}
              >
                <Wand2 size={14} aria-hidden="true" />
                <span>{isThai ? "ให้ AI จัดทริปตามสายอาชีพ →" : "AI trip by class →"}</span>
              </button>
            </div>

            {/* 4 RPG Stat Bars */}
            <div className="nvp-stats4-grid">
              {[
                { key: "planning", th: "วางแผน", en: "Planning", val: rpg.stats4.planning, color: "#2b5264" },
                { key: "foodie", th: "สายกิน", en: "Foodie", val: rpg.stats4.foodie, color: "#f37549" },
                { key: "explorer", th: "สำรวจ", en: "Explorer", val: rpg.stats4.explorer, color: "#748c56" },
                { key: "budget", th: "คุมงบ", en: "Budget", val: rpg.stats4.budget, color: "#c99a3a" },
              ].map((st) => (
                <div key={st.key} className="nvp-stat4-cell">
                  <div className="nvp-stat4-head">
                    <span>{isThai ? st.th : st.en}</span>
                    <strong>{st.val}</strong>
                  </div>
                  <div className="nvp-stat4-track">
                    <div
                      className="nvp-stat4-fill"
                      style={{ width: `${st.val}%`, background: st.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Milestone Quests */}
            <div className="nvp-quest-list">
              {rpg.quests.map((q) => (
                <div
                  key={q.id}
                  className={`nvp-quest-row ${q.claimed ? "is-claimed" : q.claimable ? "is-claimable" : ""}`}
                >
                  <div className="nvp-quest-info">
                    <div className="nvp-quest-title-row">
                      <strong>{isThai ? q.titleTh : q.titleEn}</strong>
                      <span className="nvp-quest-exp">+{q.exp} EXP</span>
                    </div>
                    <small>{isThai ? q.descTh : q.descEn}</small>
                  </div>

                  <div className="nvp-quest-action">
                    {q.claimed ? (
                      <span className="nvp-quest-done">
                        <Check size={13} aria-hidden="true" />
                        {isThai ? "รับแล้ว" : "Claimed"}
                      </span>
                    ) : q.claimable ? (
                      <button
                        type="button"
                        id={`quest-claim-${q.id}`}
                        className="nvp-quest-claim-btn"
                        disabled={rpgBusy}
                        onClick={() => handleClaimQuest(q)}
                      >
                        {isThai ? `รับ +${q.exp} EXP` : `Claim +${q.exp}`}
                      </button>
                    ) : (
                      <span className="nvp-quest-progress">
                        {q.progress}/{q.target}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* My Trips Card */}
          <section className="nvp-card" aria-labelledby="nvp-trips-heading">
            <div className="nvp-card-head">
              <div className="nvp-card-head-title">
                <span className="nvp-card-icon is-orange">
                  <Briefcase size={17} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="nvp-trips-heading">
                    {isThai ? "สมุดทริปของฉัน" : "My Travel Journal"}
                  </h2>
                  <p>
                    {isThai
                      ? "เข้าถึงแผนการเดินทางและเช็กลิสต์การจองของคุณได้ทันที"
                      : "Jump straight into your itineraries and booking checklists."}
                  </p>
                </div>
              </div>
              <Link to="/trips" className="nvp-head-link">
                {isThai ? "ดูทั้งหมด" : "View all"}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {trips.length > 0 ? (
              <div className="nvp-trip-list">
                {trips.slice(0, 4).map((trip) => {
                  const m = getTripMetrics(trip);
                  const subtitleParts = [];
                  if (Array.isArray(trip.cities) && trip.cities.length) {
                    subtitleParts.push(trip.cities.slice(0, 3).join(", "));
                  } else if (trip.country) {
                    subtitleParts.push(trip.country);
                  }
                  if (m.dayCount > 0) {
                    subtitleParts.push(isThai ? `${m.dayCount} วัน` : `${m.dayCount} days`);
                  }
                  if (m.stopCount > 0) {
                    subtitleParts.push(isThai ? `${m.stopCount} จุดหมาย` : `${m.stopCount} stops`);
                  }
                  const pct =
                    m.checklistTotal > 0
                      ? Math.round((m.checklistDone / m.checklistTotal) * 100)
                      : 0;

                  const shareRec = getTripShareRecord(trip.id);
                  const role = user?.email ? getUserTripRole(trip.id, user.email) : "owner";
                  const memberCount = shareRec?.members?.length || 0;

                  return (
                    <Link key={trip.id} to={`/trips/${trip.id}`} className="nvp-trip-row">
                      <img
                        src={m.cover}
                        alt={trip.name}
                        className="nvp-trip-thumb"
                        loading="lazy"
                      />
                      <div className="nvp-trip-info">
                        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                          <span className="nvp-trip-title">{trip.name}</span>
                          {(role !== "owner" || memberCount > 0) && (
                            <span className={`nvc-shared-badge ${role === "viewer" ? "is-viewer" : ""}`}>
                              <Users size={11} aria-hidden="true" />
                              {role === "viewer"
                                ? isThai
                                  ? "ดูอย่างเดียว"
                                  : "View only"
                                : role === "editor"
                                  ? isThai
                                    ? "แชร์ร่วมกับคุณ"
                                    : "Shared with you"
                                  : isThai
                                    ? `แชร์กับ ${memberCount} คน`
                                    : `${memberCount} invited`}
                            </span>
                          )}
                        </div>
                        <div className="nvp-trip-meta">
                          <span>{subtitleParts.join(" · ")}</span>
                        </div>
                        {m.checklistTotal > 0 && (
                          <div className="nvp-trip-progress">
                            <div className="nvp-progress-track">
                              <div
                                className="nvp-progress-fill"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="nvp-progress-text">
                              {isThai
                                ? `จองแล้ว ${m.checklistDone}/${m.checklistTotal}`
                                : `${m.checklistDone}/${m.checklistTotal} booked`}
                            </span>
                          </div>
                        )}
                      </div>
                      <span className="nvp-trip-arrow" aria-hidden="true">
                        <ChevronRight size={18} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="nvp-empty-box">
                <p>
                  {isThai
                    ? "ยังไม่มีแผนทริปในสมุดของคุณ เริ่มสร้างทริปแรกกันเลย"
                    : "No trips yet. Start planning your first journey."}
                </p>
                <Link to="/plan" className="nvp-btn-primary">
                  <Plus size={16} aria-hidden="true" />
                  {isThai ? "สร้างทริปใหม่" : "Create trip"}
                </Link>
              </div>
            )}

            {trips.length > 0 && (
              <div>
                <Link to="/plan" className="nvp-btn-secondary">
                  <Plus size={15} aria-hidden="true" />
                  {isThai ? "สร้างทริปใหม่" : "Plan a new trip"}
                </Link>
              </div>
            )}
          </section>

          {/* Saved Destinations Card */}
          <section className="nvp-card" aria-labelledby="nvp-saved-heading">
            <div className="nvp-card-head">
              <div className="nvp-card-head-title">
                <span className="nvp-card-icon is-sage">
                  <Heart size={17} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="nvp-saved-heading">
                    {isThai ? "จุดหมายที่บันทึกไว้" : "Saved Destinations"}
                  </h2>
                  <p>
                    {isThai
                      ? "เมืองและแรงบันดาลใจที่คุณกดถูกใจไว้สำหรับทริปถัดไป"
                      : "Places you bookmarked for upcoming trips."}
                  </p>
                </div>
              </div>
              <Link to={savedPlaces.length ? "/saved" : "/explore"} className="nvp-head-link">
                {savedPlaces.length
                  ? isThai
                    ? "เปิดทั้งหมด"
                    : "See all"
                  : isThai
                    ? "ไปสำรวจ"
                    : "Explore"}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {savedPlaces.length > 0 ? (
              <div className="nvp-saved-grid">
                {savedPlaces.map((dest) => (
                  <Link key={dest.id} to="/saved" className="nvp-saved-item">
                    <img
                      src={getUnsplashUrl(dest.image, 240)}
                      alt={getDestinationName(dest.id, locale)}
                      loading="lazy"
                    />
                    <div>
                      <strong>{getDestinationName(dest.id, locale)}</strong>
                      <span>{t(dest.category)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="nvp-empty-box">
                <p>
                  {isThai
                    ? "ยังไม่ได้บันทึกจุดหมายไว้ ลองดูเมืองยอดนิยมแล้วกดหัวใจเก็บไว้ได้เลย"
                    : "You haven’t saved any destinations yet. Explore curated spots to bookmark."}
                </p>
                <Link to="/explore" className="nvp-btn-secondary">
                  <Compass size={15} aria-hidden="true" />
                  {isThai ? "สำรวจจุดหมาย" : "Explore destinations"}
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Account Security, Language, Backup, Install & Guide */}
        <div className="nvp-col">
          {/* Cloud Account Login Methods & Password Linking Card */}
          {supabase && user && !user.isLocalAuth && (
            <section id="account-security" className="nvp-card" aria-labelledby="nvp-security-heading">
              <div className="nvp-card-head">
                <div className="nvp-card-head-title">
                  <span className="nvp-card-icon is-orange">
                    <KeyRound size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="nvp-security-heading">
                      {isThai ? "รหัสผ่านและการเชื่อมต่อบัญชี" : "Password & Linked Sign-in"}
                    </h2>
                    <p>
                      {isThai
                        ? "ตั้งรหัสผ่านให้บัญชีนี้ เพื่อให้เข้าสู่ระบบได้ทั้งอีเมล Google และ LINE ด้วยข้อมูลทริปชุดเดียวกัน"
                        : "Set a password so you can sign in with Email, Google, or LINE using the exact same synced account."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="nvp-style-pills" style={{ marginBottom: 14 }}>
                {(Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : []).includes("google") && (
                  <span className="nvp-style-pill is-selected">Google ✓</span>
                )}
                {(Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : []).includes("email") && (
                  <span className="nvp-style-pill is-selected">
                    {isThai ? "อีเมล/รหัสผ่าน ✓" : "Email & Password ✓"}
                  </span>
                )}
                {user.user_metadata?.line_user_id && (
                  <span className="nvp-style-pill is-selected">LINE ✓</span>
                )}
              </div>

              <form onSubmit={handleSetPassword} style={{ display: "grid", gap: 10 }}>
                <div className="nvp-field" style={{ margin: 0 }}>
                  <label htmlFor="profile-new-password">
                    {isThai ? "ตั้ง / เปลี่ยนรหัสผ่าน (อย่างน้อย 6 ตัวอักษร)" : "Set / change password (min 6 chars)"}
                  </label>
                  <input
                    id="profile-new-password"
                    className="nvp-input"
                    type="password"
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={pw1}
                    onChange={(e) => setPw1(e.target.value)}
                    disabled={pwBusy}
                    required
                  />
                </div>
                <div className="nvp-field" style={{ margin: 0 }}>
                  <label htmlFor="profile-confirm-password">
                    {isThai ? "ยืนยันรหัสผ่านอีกครั้ง" : "Confirm password"}
                  </label>
                  <input
                    id="profile-confirm-password"
                    className="nvp-input"
                    type="password"
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={pw2}
                    onChange={(e) => setPw2(e.target.value)}
                    disabled={pwBusy}
                    required
                  />
                </div>
                {pwMsg && (
                  <div
                    className={`nva-feedback ${pwMsg.type === "error" ? "is-error" : "is-info"}`}
                    role={pwMsg.type === "error" ? "alert" : "status"}
                  >
                    {pwMsg.text}
                  </div>
                )}
                <button
                  type="submit"
                  id="profile-save-password-btn"
                  className="nvp-btn-primary"
                  disabled={pwBusy || pw1.length < 6 || pw2.length < 6}
                >
                  <KeyRound size={15} aria-hidden="true" />
                  <span>
                    {pwBusy
                      ? isThai
                        ? "กำลังบันทึก…"
                        : "Saving…"
                      : isThai
                        ? "บันทึกรหัสผ่านสำหรับล็อกอินด้วยอีเมล"
                        : "Save email password"}
                  </span>
                </button>
              </form>
            </section>
          )}

          {/* Preferences & Language Card */}
          <section className="nvp-card" aria-labelledby="nvp-prefs-heading">
            <div className="nvp-card-head">
              <div className="nvp-card-head-title">
                <span className="nvp-card-icon">
                  <SlidersHorizontal size={17} aria-hidden="true" />
                </span>
                <div>
                  <h2 id="nvp-prefs-heading">
                    {isThai ? "ภาษาและการตั้งค่า" : "Language & Preferences"}
                  </h2>
                  <p>
                    {isThai
                      ? "เปลี่ยนภาษาแอปได้ทันทีโดยไม่กระทบข้อมูลทริป"
                      : "Switch app language anytime without affecting your trips."}
                  </p>
                </div>
              </div>
            </div>

            <div className="nvp-lang-quick" role="group" aria-label={isThai ? "เลือกภาษาด่วน" : "Quick language"}>
              <button
                type="button"
                id="profile-lang-th"
                className={`nvp-lang-btn ${locale === "th" ? "is-active" : ""}`}
                onClick={() => setLocale("th")}
              >
                <span>🇹🇭</span>
                <span>ภาษาไทย</span>
              </button>
              <button
                type="button"
                id="profile-lang-en"
                className={`nvp-lang-btn ${locale === "en" ? "is-active" : ""}`}
                onClick={() => setLocale("en")}
              >
                <span>🇬🇧</span>
                <span>English</span>
              </button>
            </div>

            <div className="nvp-field">
              <label htmlFor="profile-language-select">
                {isThai ? "ภาษาอื่น ๆ ที่รองรับ" : "More languages"}
              </label>
              <select
                id="profile-language-select"
                className="nvp-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
              >
                {languages.map(([code, flag, label]) => (
                  <option key={code} value={code}>
                    {flag} {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="nvp-pref-links">
              <Link to="/welcome" className="nvp-pref-link">
                <span className="nvp-pref-link-left">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>{t("welcomeScreen")}</span>
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/install" className="nvp-pref-link">
                <span className="nvp-pref-link-left">
                  <Smartphone size={16} aria-hidden="true" />
                  <span>{isThai ? "วิธีติดตั้ง Nuvyu บนมือถือ / คอม" : "How to install Nuvyu"}</span>
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
              <a
                href="https://line.me/R/ti/p/@539gfsuq"
                target="_blank"
                rel="noopener noreferrer"
                id="profile-add-line-oa-link"
                className="nvp-pref-link"
                style={{ color: "#058a3b" }}
              >
                <span className="nvp-pref-link-left">
                  <Users size={16} aria-hidden="true" />
                  <span>
                    {isThai
                      ? "เพิ่มเพื่อน Nuvyu บน LINE"
                      : "Add Nuvyu on LINE"}
                  </span>
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </a>
            </div>

            <details className="nvp-help-details">
              <summary>
                <span className="nvp-pref-link-left">
                  <HelpCircle size={16} aria-hidden="true" />
                  <span>{isThai ? "เคล็ดลับการใช้หน้าโปรไฟล์" : "Profile tips & help"}</span>
                </span>
                <ChevronRight size={15} aria-hidden="true" />
              </summary>
              <div className="nvp-help-body">
                <p>
                  {isThai
                    ? "1. ตัวละครที่คุณแต่งไว้จะไปปรากฏที่มุมขวาบนและใช้เดินจำลองเส้นทางในหน้าแผนที่ทริป (ปุ่ม \"จำลองเดินตามแผน\")"
                    : "1. Your customized traveler appears in the top badge and walks along your route on the Trip Map."}
                </p>
                <p>
                  {isThai
                    ? "2. หากต้องการย้ายแผนทริปไปเครื่องอื่น สามารถกดส่งออกเป็นไฟล์สำรอง (.json) ด้านล่างแล้วนำเข้าในเครื่องใหม่ได้ทันที"
                    : "2. Use the backup panel below to export a .json file and restore your trips on any other device."}
                </p>
              </div>
            </details>
          </section>

          {/* Backup & Restore Card (preserves #trip-backup anchor) */}
          <div id="trip-backup" tabIndex={-1} className="nvp-backup-wrap">
            <BackupPanel
              storageNote={
                <div className="profile-storage">
                  <p>
                    <StorageNote local={t("local")} />
                  </p>
                  <OfflineBadge />
                </div>
              }
            />
          </div>

          {/* PWA Install Card (renders when not already installed) */}
          <div className="nvp-install-wrap">
            <InstallCard />
          </div>
        </div>
      </div>
    </main>
  );
}
