import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Compass,
  Globe,
  HardDrive,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getAppStorage } from "../data/safeStorage.js";
import { signOutLocal } from "../data/accountAuth.js";
import {
  AVATAR_PALETTES,
  DEFAULT_LOOK,
  computeTravelerProgress,
  createDefaultCompanion,
  getInitialFromName,
  getNextTripInfo,
  getPaletteById,
  getTripCrewMembers,
  getVisitedCountriesBreakdown,
  loadRpgState,
  saveRpgState,
  subscribeRpgState,
} from "../data/travelerRpg.js";
import {
  saveCloudUserProfile,
  subscribeProfileSync,
} from "../data/cloudProfileSync.js";
import { useTripPresence } from "../data/useTripPresence.js";
import TravelerAvatar, { MemberBubbles } from "./TravelerAvatar.jsx";
import CountryFlag from "./CountryFlag.jsx";
import PresetAvatarIcon, {
  PRESET_AVATAR_ICONS,
  PRESET_ICON_MAP,
  getUnlockedCountryKeys,
  isPresetIconUnlocked,
} from "./PresetAvatarIcons.jsx";
import "../styles/profile.css";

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
      const hit = items.find(
        (item) => item && typeof item.image === "string" && item.image.trim()
      );
      if (hit) firstImage = hit.image;
    }
  }

  return {
    dayCount,
    stopCount,
    cover: resolvePlaceImage(trip?.cover || trip?.image || firstImage),
  };
}

function resizeAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read-failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode-failed"));
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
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
  syncState,
  lastSyncedAt,
  onRefreshSync,
  nickname,
  look,
  saveProfile,
  defaultLook,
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
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const popoverRef = useRef(null);

  const oauthPhoto =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || "";

  // Profile metadata (bio, home city, travel styles)
  const [meta, setMeta] = useState(() => loadProfileMeta(user));
  const [draftHomeCity, setDraftHomeCity] = useState(meta.homeCity);
  const [draftBio, setDraftBio] = useState(meta.bio);
  const [draftStyles, setDraftStyles] = useState(meta.styles);

  // Core identity & Minimal Editorial look
  const [draftNickname, setDraftNickname] = useState(() => {
    if (nickname) return nickname;
    return user?.user_metadata?.full_name || "";
  });
  const [draftLook, setDraftLook] = useState(() => ({
    ...DEFAULT_LOOK,
    ...(defaultLook || {}),
    ...(look || {}),
  }));

  // 4-tab switcher: "initial" | "animals" | "landmarks" | "photo"
  const [modeTab, setModeTab] = useState(() => {
    if (look?.avatarMode === "photo") return "photo";
    if (look?.avatarMode === "preset" && look?.presetIcon) {
      const info = PRESET_ICON_MAP[look.presetIcon];
      return info?.category === "landmarks" ? "landmarks" : "animals";
    }
    return "initial";
  });

  // Prototype Interactive States
  const [isFlipped, setIsFlipped] = useState(false);
  const [showCountdownPill, setShowCountdownPill] = useState(false);
  const [countriesOpen, setCountriesOpen] = useState(false);
  const [lockedNotice, setLockedNotice] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [crewOpen, setCrewOpen] = useState(false);
  const [crewState, setCrewState] = useState(() => loadRpgState(user));
  const [toastMsg, setToastMsg] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Account & password state
  const [busy, setBusy] = useState(false);
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);
  const [migrateBusy, setMigrateBusy] = useState(false);
  const [migrateDone, setMigrateDone] = useState(false);

  useEffect(() => {
    const nextMeta = loadProfileMeta(user);
    setMeta(nextMeta);
    setDraftHomeCity(nextMeta.homeCity);
    setDraftBio(nextMeta.bio);
    setDraftStyles(nextMeta.styles);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || user?.isLocalAuth) return;
    return subscribeProfileSync((uid, row) => {
      if (uid !== user.id || !row) return;
      if (row.meta && typeof row.meta === "object" && Object.keys(row.meta).length > 0) {
        const syncedMeta = {
          homeCity: typeof row.meta.homeCity === "string" ? row.meta.homeCity.slice(0, 60) : "",
          bio: typeof row.meta.bio === "string" ? row.meta.bio.slice(0, 140) : "",
          styles: Array.isArray(row.meta.styles) ? row.meta.styles.slice(0, 4) : DEFAULT_META.styles,
        };
        setMeta(syncedMeta);
        setDraftHomeCity(syncedMeta.homeCity);
        setDraftBio(syncedMeta.bio);
        setDraftStyles(syncedMeta.styles);
      }
      if (Array.isArray(row.saved_destinations)) {
        setSavedIds(row.saved_destinations);
      }
      if (row.companions && typeof row.companions === "object" && Array.isArray(row.companions.companions)) {
        setCrewState(loadRpgState(user));
      }
    });
  }, [user?.id, user?.isLocalAuth]);

  useEffect(() => {
    if (nickname) setDraftNickname(nickname);
    else if (user?.user_metadata?.full_name) setDraftNickname(user.user_metadata.full_name);
  }, [nickname, user?.user_metadata?.full_name]);

  const lookSignature = JSON.stringify(look || {});
  useEffect(() => {
    setDraftLook((prev) => {
      const next = {
        ...DEFAULT_LOOK,
        ...(defaultLook || {}),
        ...prev,
        ...(look || {}),
      };
      return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
    });
  }, [lookSignature]);

  useEffect(() => {
    setCrewState(loadRpgState(user));
    return subscribeRpgState(() => setCrewState(loadRpgState(user)));
  }, [user?.id]);

  // Close countries popover on outside click
  useEffect(() => {
    if (!countriesOpen) return;
    function handleOutside(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setCountriesOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [countriesOpen]);

  const safeTrips = useMemo(() => (Array.isArray(trips) ? trips : []), [trips]);
  const safeDocs = useMemo(() => (Array.isArray(documents) ? documents : []), [documents]);

  // Unlocked landmark countries derived directly from user's trips
  const unlockedCountries = useMemo(() => getUnlockedCountryKeys(safeTrips), [safeTrips]);
  const visitedCountries = useMemo(
    () => getVisitedCountriesBreakdown(safeTrips, locale),
    [safeTrips, locale]
  );
  const nextTripInfo = useMemo(() => getNextTripInfo(safeTrips), [safeTrips]);

  const animalPresets = useMemo(
    () => PRESET_AVATAR_ICONS.filter((i) => i.category === "animals"),
    []
  );
  const landmarkPresets = useMemo(
    () => PRESET_AVATAR_ICONS.filter((i) => i.category === "landmarks"),
    []
  );

  // Saved destinations
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = getAppStorage().getItem(savedKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = getAppStorage().getItem(savedKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setSavedIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setSavedIds([]);
    }
  }, [savedKey]);

  const savedPlaces = useMemo(() => {
    const list = Array.isArray(destinations) ? destinations : [];
    return savedIds
      .map((id) => list.find((d) => d.id === id))
      .filter(Boolean);
  }, [savedIds, destinations]);

  // Dynamic Traveler Tier + Stats
  const stats = useMemo(
    () =>
      computeTravelerProgress({
        trips: safeTrips,
        savedCount: savedPlaces.length,
      }),
    [safeTrips, savedPlaces.length]
  );

  const localOnlyTrips = useMemo(() => {
    if (!user || !cloud || typeof getLocalTrips !== "function") return [];
    try {
      const local = getLocalTrips() || [];
      const cloudIds = new Set(safeTrips.map((tr) => tr.id));
      return local.filter((tr) => tr && tr.id && !cloudIds.has(tr.id));
    } catch {
      return [];
    }
  }, [user, cloud, getLocalTrips, safeTrips]);

  const displayName =
    draftNickname.trim() ||
    nickname ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "") ||
    (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");

  const userInitial = getInitialFromName(draftLook.monogram || displayName, "N");
  const activePalette = getPaletteById(draftLook.avatarPalette);
  const featuredTrip = nextTripInfo.trip || safeTrips[0] || null;
  const { selfOnline, onlineKeys } = useTripPresence({
    supabase,
    tripId: featuredTrip?.id,
    user,
    displayName,
  });

  const previewCrew = useMemo(() => {
    const companionCount = Math.max(
      featuredTrip?.travelers || 1,
      (crewState.companions?.length || 0) + 1
    );
    return getTripCrewMembers({
      userId: user?.id,
      nickname: displayName,
      look: draftLook,
      photoUrl: oauthPhoto,
      count: Math.max(2, companionCount),
      locale,
      selfOnline,
      onlineKeys,
    });
  }, [user?.id, displayName, draftLook, oauthPhoto, featuredTrip, crewState.companions, locale, selfOnline, onlineKeys]);

  function flashToast(msg) {
    setToastMsg(msg);
    clearTimeout(window.__nvProfileToastTimer);
    window.__nvProfileToastTimer = setTimeout(() => setToastMsg(""), 2500);
  }

  function persistLook(nextLook) {
    setDraftLook(nextLook);
    setIsFlipped(false);
    if (typeof saveProfile === "function") {
      Promise.resolve(
        saveProfile({
          nickname: draftNickname.trim() || nickname || "",
          look: nextLook,
        })
      ).catch(() => {
        // Local photo & state already preserved even if cloud sync fails
      });
    }
  }

  function handleSelectModeTab(tab) {
    setModeTab(tab);
    setLockedNotice(null);
  }

  function handleSelectPalette(paletteId) {
    persistLook({
      ...draftLook,
      avatarPalette: paletteId,
    });
  }

  function handleSelectPresetIcon(item) {
    const unlocked = isPresetIconUnlocked(item.id, unlockedCountries);
    if (!unlocked) {
      setLockedNotice(item);
      flashToast(
        isThai
          ? `🔒 สร้างทริปไป "${item.countryTh}" เพื่อปลดล็อกไอคอนนี้`
          : `🔒 Create a trip to ${item.countryEn} to unlock`
      );
      return;
    }
    setLockedNotice(null);
    persistLook({
      ...draftLook,
      avatarMode: "preset",
      presetIcon: item.id,
    });
  }

  async function handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError(
        isThai ? "กรุณาเลือกไฟล์รูปภาพ (JPG / PNG / WebP)" : "Please choose an image file"
      );
      return;
    }
    setUploadError("");
    try {
      const dataUrl = await resizeAvatarFile(file);
      setModeTab("photo");
      persistLook({
        ...draftLook,
        avatarMode: "photo",
        photoDataUrl: dataUrl,
      });
      flashToast(isThai ? "อัปเดตรูปโปรไฟล์เรียบร้อย ✨" : "Profile photo updated ✨");
    } catch {
      setUploadError(
        isThai ? "ไม่สามารถอ่านไฟล์รูปนี้ได้ ลองใหม่อีกครั้ง" : "Could not process image"
      );
    }
  }

  function handleRemovePhoto() {
    setModeTab("initial");
    persistLook({
      ...draftLook,
      avatarMode: "monogram",
      photoDataUrl: "",
    });
    flashToast(isThai ? "กลับไปใช้อักษรย่อแล้ว" : "Switched to monogram");
  }

  function handleSaveProfileInfo(event) {
    event.preventDefault();
    const cleanName = draftNickname.trim().slice(0, 40);
    const nextMeta = {
      homeCity: draftHomeCity.trim().slice(0, 60),
      bio: draftBio.trim().slice(0, 140),
      styles: draftStyles.slice(0, 4),
    };
    setMeta(nextMeta);
    try {
      getAppStorage().setItem(getMetaKey(user), JSON.stringify(nextMeta));
    } catch {
      // ignore
    }
    if (supabase && user?.id && !user?.isLocalAuth) {
      saveCloudUserProfile(supabase, user, {
        nickname: cleanName,
        meta: nextMeta,
      }).catch(() => {});
    }
    if (typeof saveProfile === "function") {
      saveProfile({
        nickname: cleanName,
        look: draftLook,
      });
    }
    setEditOpen(false);
    flashToast(isThai ? "บันทึกโปรไฟล์เรียบร้อย ✨" : "Profile saved ✨");
  }

  function toggleStyle(styleId) {
    setDraftStyles((prev) => {
      if (prev.includes(styleId)) return prev.filter((id) => id !== styleId);
      if (prev.length >= 4) return [...prev.slice(1), styleId];
      return [...prev, styleId];
    });
  }

  function syncCompanionsCloud(nextState) {
    if (supabase && user?.id && !user?.isLocalAuth) {
      saveCloudUserProfile(supabase, user, { companions: nextState }).catch(() => {});
    }
  }

  function handleAddCompanion() {
    const current = Array.isArray(crewState.companions) ? crewState.companions : [];
    if (current.length >= 5) return;
    const nextComp = createDefaultCompanion(current.length, locale);
    const next = {
      ...crewState,
      partyMode: current.length + 1 >= 2 ? "group" : "duo",
      companions: [...current, nextComp],
    };
    const saved = saveRpgState(user, next);
    setCrewState(saved);
    syncCompanionsCloud(saved);
  }

  function handleUpdateCompanion(compId, patch) {
    const next = {
      ...crewState,
      companions: (crewState.companions || []).map((c) =>
        c.id === compId ? { ...c, ...patch } : c
      ),
    };
    const saved = saveRpgState(user, next);
    setCrewState(saved);
    syncCompanionsCloud(saved);
  }

  function handleRemoveCompanion(compId) {
    const remaining = (crewState.companions || []).filter((c) => c.id !== compId);
    const next = {
      ...crewState,
      partyMode: remaining.length >= 2 ? "group" : remaining.length === 1 ? "duo" : "solo",
      companions: remaining,
    };
    const saved = saveRpgState(user, next);
    setCrewState(saved);
    syncCompanionsCloud(saved);
  }

  function handleRemoveSavedPlace(placeId) {
    const next = savedIds.filter((id) => id !== placeId);
    setSavedIds(next);
    try {
      getAppStorage().setItem(savedKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (supabase && user?.id && !user?.isLocalAuth) {
      saveCloudUserProfile(supabase, user, { saved_destinations: next }).catch(() => {});
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      signOutLocal();
      if (supabase) {
        await supabase.auth.signOut({ scope: "local" });
      }
      navigate("/");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdatePassword(event) {
    event.preventDefault();
    setPwMsg(null);
    if (pw1.length < 6) {
      setPwMsg({
        type: "error",
        text: isThai ? "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร" : "Password must be at least 6 characters",
      });
      return;
    }
    if (pw1 !== pw2) {
      setPwMsg({
        type: "error",
        text: isThai ? "รหัสผ่านทั้งสองช่องไม่ตรงกัน" : "Passwords do not match",
      });
      return;
    }
    if (!supabase) return;
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw1 });
      if (error) throw error;
      setPw1("");
      setPw2("");
      setPwMsg({
        type: "ok",
        text: isThai ? "อัปเดตรหัสผ่านใหม่แล้ว" : "Password updated",
      });
    } catch (err) {
      setPwMsg({
        type: "error",
        text: err?.message || (isThai ? "เปลี่ยนรหัสผ่านไม่สำเร็จ" : "Could not update password"),
      });
    } finally {
      setPwBusy(false);
    }
  }

  async function handleMigrateLocal() {
    if (!localOnlyTrips.length || typeof importTrips !== "function") return;
    setMigrateBusy(true);
    try {
      if (localDocs?.readDocument && documents?.writeDocuments) {
        const docMap = new Map(
          localOnlyTrips.flatMap((tr) => (tr.documents || []).map((doc) => [doc.id, doc]))
        );
        const blobsToUpload = [];
        for (const [docId, metaDoc] of docMap) {
          try {
            const blob = await localDocs.readDocument(docId);
            if (blob && blob.type === metaDoc.type && blob.size === metaDoc.size) {
              blobsToUpload.push({ id: docId, blob });
            }
          } catch {
            // Skip missing local attachment rather than blocking trip import
          }
        }
        if (blobsToUpload.length > 0) {
          await documents.writeDocuments(blobsToUpload);
        }
      }
      const ok = await importTrips(localOnlyTrips);
      if (ok) {
        setMigrateDone(true);
        flashToast(isThai ? "นำเข้าทริปขึ้นบัญชีคลาวด์แล้ว ✨" : "Imported local trips to cloud ✨");
      }
    } finally {
      setMigrateBusy(false);
    }
  }

  const hasCustomPhoto = Boolean(draftLook.photoDataUrl);
  const tier = stats.tier;
  const activePresetInfo = PRESET_ICON_MAP[draftLook.presetIcon];

  // Dynamic Tier / Countdown Pill text
  const primaryRegionLabel =
    meta.homeCity ||
    (visitedCountries[0]?.label?.split(" ")[0] || (isThai ? tier.criteriaTh : tier.criteriaEn));

  const tierPillLabel = showCountdownPill
    ? nextTripInfo.hasTrip
      ? nextTripInfo.daysUntil !== null
        ? isThai
          ? `กำลังจะไป: ${nextTripInfo.cityLabel} (อีก ${nextTripInfo.daysUntil} วัน)`
          : `Next up: ${nextTripInfo.cityLabel} (in ${nextTripInfo.daysUntil}d)`
        : isThai
          ? `ทริปถัดไป: ${nextTripInfo.cityLabel} (${nextTripInfo.duration || 1} วัน)`
          : `Next trip: ${nextTripInfo.cityLabel} (${nextTripInfo.duration || 1}d)`
      : isThai
        ? "ยังไม่มีทริปถัดไป · กดสร้างทริปเลย"
        : "No upcoming trip yet"
    : `${tier.label} · ${primaryRegionLabel}`;

  const unlockedFlagsStr = visitedCountries
    .slice(0, 4)
    .map((c) => c.flag)
    .join(" ");

  return (
    <main className="nv-ed-profile" id="profile-page-root">
      <div className="nv-ed-container">
        {/* Page Header */}
        <div className="nv-ed-page-head">
          <div>
            <span className="nv-ed-eyebrow">NUVYU · TRAVELER PASSPORT</span>
            <h1>{isThai ? "โปรไฟล์นักเดินทาง" : "Traveler Profile"}</h1>
          </div>

          <div className="nv-ed-head-actions">
            <button
              type="button"
              id="profile-edit-info-btn"
              className="nv-ed-btn nv-ed-btn-ghost"
              onClick={() => setEditOpen((v) => !v)}
            >
              {editOpen ? <X size={15} aria-hidden="true" /> : <Pencil size={15} aria-hidden="true" />}
              <span>
                {editOpen
                  ? isThai
                    ? "ปิดการแก้ไข"
                    : "Close"
                  : isThai
                    ? "แก้ไขโปรไฟล์"
                    : "Edit profile"}
              </span>
            </button>

            {user ? (
              <button
                type="button"
                id="profile-signout-btn"
                className="nv-ed-btn nv-ed-btn-subtle"
                onClick={handleSignOut}
                disabled={busy}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>{isThai ? "ออกจากระบบ" : "Sign out"}</span>
              </button>
            ) : (
              <Link
                to={loginPath || "/login"}
                id="profile-signin-link"
                className="nv-ed-btn nv-ed-btn-primary"
              >
                <LogIn size={15} aria-hidden="true" />
                <span>{isThai ? "เข้าสู่ระบบ" : "Sign in"}</span>
              </Link>
            )}
          </div>
        </div>

        {/* HERO MINIMAL EDITORIAL INTERACTIVE PASSPORT CARD */}
        <section className="nv-ed-passport-card" aria-label={t("profile")}>
          {/* 1. User Profile Header with 80px Flip Avatar + Orbiting Status Ring */}
          <div className="nv-ed-identity-header">
            <div
              id="avatarTrigger"
              className={`nv-flip-avatar ${isFlipped ? "is-flipped" : ""}`}
              onClick={() => setIsFlipped((v) => !v)}
              title={isThai ? "แตะหรือชี้เพื่อดูจุดหมายถัดไป" : "Hover or tap to peek next destination"}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsFlipped((v) => !v);
                }
              }}
            >
              {/* Animated Orbiting Status Ring */}
              <svg className="nv-status-ring-orbit" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="46" fill="none" stroke="#E5DFD5" strokeWidth="2.5" />
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="#E06D3B"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="195 95"
                />
              </svg>
              {/* Live Pulsing Dot on Ring */}
              <span className="nv-status-ring-dot" aria-hidden="true" />

              {/* 3D Flip Inner */}
              <div className="nv-flip-inner">
                {/* Front Face */}
                <div className="nv-flip-face nv-flip-front">
                  <TravelerAvatar
                    look={draftLook}
                    name={displayName}
                    photoUrl={oauthPhoto}
                    size={80}
                    ring={false}
                  />
                </div>
                {/* Back Face: Next Destination Flag & City Tag */}
                <div className="nv-flip-face nv-flip-back">
                  <span className="nv-flip-flag">
                    <CountryFlag
                      code={nextTripInfo.countryCode}
                      alt={nextTripInfo.cityLabel}
                      className="nv-flip-flag-img"
                      iconClassName="nv-flip-flag-icon"
                      iconSize={20}
                      fallback={nextTripInfo.hasTrip ? "globe" : "plane"}
                    />
                  </span>
                  <span className="nv-flip-tag">{nextTripInfo.tag}</span>
                </div>
              </div>
            </div>

            {/* Name, Interactive Tier/Countdown Pill & Subline */}
            <div className="nv-ed-identity-meta">
              <div className="nv-ed-name-row">
                <h2>{displayName}</h2>
                <button
                  type="button"
                  id="profile-traveler-tier"
                  className="nv-tier-toggle-pill"
                  onClick={() => setShowCountdownPill((v) => !v)}
                >
                  <span>{tierPillLabel}</span>
                  <ArrowLeftRight size={12} aria-hidden="true" />
                </button>
              </div>

              <p className="nv-ed-subline">
                {user?.email ? (
                  <>
                    <span>{user.email}</span>
                    <span className="nv-ed-dot">·</span>
                    {cloud ? (
                      <>
                        <span className="nv-ed-sync-tag is-cloud">
                          <Cloud size={12} aria-hidden="true" />
                          {syncState === "syncing"
                            ? isThai
                              ? "กำลังซิงก์คลาวด์…"
                              : "Syncing…"
                            : syncState === "offline"
                              ? isThai
                                ? "ออฟไลน์ (แคชล่าสุด)"
                                : "Offline (cached)"
                              : syncState === "error"
                                ? isThai
                                  ? "ซิงก์ขัดข้อง"
                                  : "Sync issue"
                                : isThai
                                  ? "ซิงก์คลาวด์ตามอีเมลแล้ว"
                                  : "Cloud synced"}
                        </span>
                        {typeof onRefreshSync === "function" && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await onRefreshSync();
                              flashToast(
                                ok
                                  ? isThai
                                    ? "ซิงก์ข้อมูลล่าสุดกับบัญชีแล้ว ✓"
                                    : "Synced latest account data ✓"
                                  : isThai
                                    ? "ไม่สามารถเชื่อมต่อคลาวด์ได้ในขณะนี้"
                                    : "Could not reach cloud right now"
                              );
                            }}
                            disabled={syncState === "syncing"}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              marginLeft: 6,
                              padding: "2px 8px",
                              borderRadius: 999,
                              border: "1px solid rgba(29,48,54,.16)",
                              background: "rgba(255,255,255,.78)",
                              color: "#1d3036",
                              fontSize: 11.5,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <RefreshCw size={11} aria-hidden="true" />
                            <span>{isThai ? "ซิงก์ตอนนี้" : "Sync now"}</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="nv-ed-sync-tag">
                        <HardDrive size={12} aria-hidden="true" />
                        {isThai ? "บันทึกเฉพาะเบราว์เซอร์นี้" : "Saved in this browser only"}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="nv-ed-sync-tag">
                    <HardDrive size={12} aria-hidden="true" />
                    {isThai ? "บันทึกบนอุปกรณ์นี้ · เข้าสู่ระบบเพื่อซิงก์ข้ามเครื่อง" : "Saved on this device · Sign in to sync"}
                  </span>
                )}
              </p>

              <p className="nv-ed-micro-hint">
                <span className="nv-micro-dot" aria-hidden="true" />
                <span>
                  {meta.bio ||
                    (isThai
                      ? "แตะที่ป้ายระดับเพื่อสลับดูวันนับถอยหลัง · แตะรูปเพื่อพลิกดูจุดหมาย"
                      : "Tap tier badge for countdown · tap avatar to peek destination")}
                </span>
              </p>
            </div>
          </div>

          <div className="nv-ed-divider" />

          {/* 2. Stats Row (3 Cards + Interactive Visited Countries Popover) */}
          <div className="nv-ed-stats-wrap" ref={popoverRef}>
            <div className="nv-ed-stats-strip">
              <div className="nv-ed-stat-box">
                <strong>{stats.tripCount}</strong>
                <span>{isThai ? "ทริปทั้งหมด" : "Total trips"}</span>
              </div>

              <div className="nv-ed-stat-box">
                <strong>{stats.totalDays}</strong>
                <span>{isThai ? "วันเดินทาง" : "Travel days"}</span>
              </div>

              <button
                type="button"
                id="profile-countries-btn"
                className="nv-ed-stat-box is-clickable"
                onClick={() => setCountriesOpen((v) => !v)}
                aria-expanded={countriesOpen}
              >
                <div className="nv-stat-val-row">
                  <strong>{stats.countryCount}</strong>
                  <ChevronDown size={15} className="nv-stat-caret" aria-hidden="true" />
                </div>
                <span>{isThai ? "ประเทศ" : "Countries"}</span>
              </button>
            </div>

            {countriesOpen && (
              <div className="nv-countries-popover" id="profile-countries-popover" role="dialog">
                <div className="nv-popover-head">
                  <span>{isThai ? "ประเทศที่ปักหมุดแล้ว" : "Pinned Countries"}</span>
                  <button
                    type="button"
                    className="nv-popover-close"
                    onClick={() => setCountriesOpen(false)}
                    aria-label="Close"
                  >
                    <X size={13} />
                  </button>
                </div>

                {visitedCountries.length === 0 ? (
                  <p className="nv-popover-empty">
                    {isThai
                      ? "ยังไม่มีประเทศที่บันทึกไว้ สร้างทริปแรกเพื่อเริ่มสะสมหมุดประเทศ!"
                      : "No countries pinned yet. Create your first trip to start collecting!"}
                  </p>
                ) : (
                  <div className="nv-popover-list">
                    {visitedCountries.map((c) => (
                      <div key={c.key} className="nv-popover-row">
                        <span className="nv-popover-country">
                          {c.flag} {c.label}
                        </span>
                        <span className="nv-popover-count">
                          {c.count} {isThai ? "ทริป" : "trip(s)"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. Avatar Customization Switcher (Exact 4 Tabs + 3 Core Swatches) */}
          <div className="nv-ed-customizer">
            <div className="nv-ed-customizer-top">
              <span className="nv-ed-bar-label">
                {isThai ? "รูปแบบอวาตาร์:" : "Avatar style:"}
              </span>

              <div className="nv-ed-swatch-group" title={isThai ? "เปลี่ยนสีพื้นหลังวงกลม" : "Change circle color"}>
                <span className="nv-ed-swatch-label">{isThai ? "สีพื้น:" : "Color:"}</span>
                <div className="nv-ed-swatches" role="radiogroup" aria-label={isThai ? "สีพื้นหลัง" : "Background color"}>
                  {AVATAR_PALETTES.map((pal) => {
                    const active = (draftLook.avatarPalette || "deep") === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`nv-ed-swatch ${active ? "is-active" : ""}`}
                        style={{ backgroundColor: pal.solid }}
                        title={isThai ? pal.th : pal.en}
                        onClick={() => handleSelectPalette(pal.id)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4-Tab Segmented Pill Bar */}
            <div className="nv-mode-tabs-4" role="tablist">
              <button
                type="button"
                role="tab"
                id="avatar-mode-monogram"
                aria-selected={modeTab === "initial"}
                className={`nv-mode-tab-btn ${modeTab === "initial" ? "is-active" : ""}`}
                onClick={() => handleSelectModeTab("initial")}
              >
                {isThai ? "อักษรย่อ" : "Initials"}
              </button>
              <button
                type="button"
                role="tab"
                id="avatar-mode-animals"
                aria-selected={modeTab === "animals"}
                className={`nv-mode-tab-btn ${modeTab === "animals" ? "is-active" : ""}`}
                onClick={() => handleSelectModeTab("animals")}
              >
                {isThai ? "สัตว์น่ารัก" : "Animals"}
              </button>
              <button
                type="button"
                role="tab"
                id="avatar-mode-landmarks"
                aria-selected={modeTab === "landmarks"}
                className={`nv-mode-tab-btn ${modeTab === "landmarks" ? "is-active" : ""}`}
                onClick={() => handleSelectModeTab("landmarks")}
              >
                {isThai ? "แลนด์มาร์ก" : "Landmarks"}
              </button>
              <button
                type="button"
                role="tab"
                id="avatar-mode-photo"
                aria-selected={modeTab === "photo"}
                className={`nv-mode-tab-btn ${modeTab === "photo" ? "is-active" : ""}`}
                onClick={() => handleSelectModeTab("photo")}
              >
                {isThai ? "อัปโหลดรูป" : "Photo"}
              </button>
            </div>

            {/* Dynamic Mode Tray */}
            <div className="nv-mode-tray">
              {modeTab === "initial" && (
                <div className="nv-tray-initial" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span>
                    {isThai ? (
                      <>
                        แสดงอักษรย่อชื่อ <strong>"{userInitial}"</strong> สไตล์มินิมอลคลีนๆ พร้อมเปลี่ยนสีพื้นหลังได้ 3 โทนหลักของ Nuvyu
                      </>
                    ) : (
                      <>
                        Minimal monogram <strong>"{userInitial}"</strong> with 3 signature Nuvyu editorial tones.
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    id="apply-monogram-btn"
                    className={`nv-ed-btn nv-ed-btn-xs ${draftLook.avatarMode === "monogram" ? "nv-ed-btn-subtle" : "nv-ed-btn-primary"}`}
                    disabled={draftLook.avatarMode === "monogram"}
                    onClick={() => {
                      persistLook({ ...draftLook, avatarMode: "monogram" });
                      flashToast(isThai ? `ใช้อักษรย่อ "${userInitial}" แล้ว` : `Using monogram "${userInitial}"`);
                    }}
                  >
                    {draftLook.avatarMode === "monogram" ? (
                      <>
                        <Check size={12} aria-hidden="true" />
                        <span>{isThai ? "กำลังใช้งาน" : "Active"}</span>
                      </>
                    ) : (
                      <span>{isThai ? "ใช้อักษรย่อนี้" : "Use initials"}</span>
                    )}
                  </button>
                </div>
              )}

              {modeTab === "animals" && (
                <div className="nv-tray-grid-wrap" id="profile-preset-animals">
                  <div className="nv-icon-tile-grid is-animals">
                    {animalPresets.map((item) => {
                      const selected =
                        draftLook.avatarMode === "preset" && draftLook.presetIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          id={`preset-icon-${item.id}`}
                          className={`nv-icon-tile ${selected ? "is-selected" : ""}`}
                          style={{ backgroundColor: activePalette.solid }}
                          title={isThai ? item.th : item.en}
                          onClick={() => handleSelectPresetIcon(item)}
                        >
                          <PresetAvatarIcon id={item.id} style={{ width: "80%", height: "80%" }} />
                        </button>
                      );
                    })}
                  </div>
                  <p className="nv-tray-caption">
                    {activePresetInfo?.category === "animals"
                      ? isThai
                        ? activePresetInfo.th
                        : activePresetInfo.en
                      : isThai
                        ? "เลือกไอคอนสัตว์คู่ใจ (เปลี่ยนสีพื้นหลังวงกลมด้านบนได้)"
                        : "Choose a companion icon (switch circle color above)"}
                  </p>
                </div>
              )}

              {modeTab === "landmarks" && (
                <div className="nv-tray-grid-wrap" id="profile-preset-landmarks">
                  <div className="nv-icon-tile-grid is-landmarks">
                    {landmarkPresets.map((item) => {
                      const unlocked = isPresetIconUnlocked(item.id, unlockedCountries);
                      const selected =
                        draftLook.avatarMode === "preset" && draftLook.presetIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          id={`preset-icon-${item.id}`}
                          className={`nv-icon-tile ${selected ? "is-selected" : ""} ${
                            unlocked ? "" : "is-locked"
                          }`}
                          style={{ backgroundColor: activePalette.solid }}
                          title={
                            unlocked
                              ? isThai
                                ? `${item.th} (ปลดล็อกแล้ว)`
                                : `${item.en} (Unlocked)`
                              : isThai
                                ? `สร้างทริปไป${item.countryTh}เพื่อปลดล็อก`
                                : `Create a ${item.countryEn} trip to unlock`
                          }
                          onClick={() => handleSelectPresetIcon(item)}
                        >
                          <PresetAvatarIcon id={item.id} style={{ width: "80%", height: "80%" }} />
                          {!unlocked && (
                            <span className="nv-tile-lock" aria-hidden="true">
                              <Lock size={9} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="nv-tray-caption">
                    {activePresetInfo?.category === "landmarks" &&
                    isPresetIconUnlocked(activePresetInfo.id, unlockedCountries)
                      ? isThai
                        ? `${activePresetInfo.th} (ปลดล็อกแล้ว)`
                        : `${activePresetInfo.en} (Unlocked)`
                      : unlockedFlagsStr
                        ? isThai
                          ? `${unlockedFlagsStr} ปลดล็อกแล้วจากทริปของคุณ · แตะไอคอนที่ล็อกเพื่อดูเงื่อนไข`
                          : `${unlockedFlagsStr} unlocked from your trips · tap locked icons for info`
                        : isThai
                          ? "สร้างทริปไปประเทศนั้นๆ เพื่อปลดล็อกไอคอนแลนด์มาร์กโลก"
                          : "Create a trip to any country to unlock its world landmark"}
                  </p>

                  {lockedNotice && (
                    <div className="nv-ed-locked-banner" id="preset-locked-banner" role="status">
                      <div className="nv-ed-locked-text">
                        <Lock size={13} aria-hidden="true" />
                        <span>
                          {isThai
                            ? `สร้างทริปไป "${lockedNotice.countryTh}" เพื่อปลดล็อก ${lockedNotice.th}`
                            : `Create a trip to ${lockedNotice.countryEn} to unlock ${lockedNotice.en}`}
                        </span>
                      </div>
                      <Link to="/plan" className="nv-ed-btn nv-ed-btn-primary nv-ed-btn-xs">
                        <Plus size={12} aria-hidden="true" />
                        <span>{isThai ? "สร้างทริปเลย" : "Plan trip"}</span>
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {modeTab === "photo" && (
                <div className="nv-tray-photo">
                  <div
                    className="nv-photo-dropzone"
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <div className="nv-photo-drop-left">
                      <span className="nv-photo-icon-circle">
                        <ImageIcon size={16} aria-hidden="true" />
                      </span>
                      <div>
                        <strong>{isThai ? "เลือกรูปโปรไฟล์ของคุณ" : "Choose your profile photo"}</strong>
                        <span>{isThai ? "รองรับ JPG, PNG หรือ WebP" : "Supports JPG, PNG or WebP"}</span>
                      </div>
                    </div>
                    <span className="nv-photo-choose-pill">
                      {isThai ? "เลือกไฟล์" : "Choose file"}
                    </span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="nv-ed-hidden-input"
                    onChange={handlePhotoUpload}
                  />
                  {(hasCustomPhoto || oauthPhoto) && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      {draftLook.avatarMode !== "photo" && (
                        <button
                          type="button"
                          id="profile-apply-photo-btn"
                          className="nv-ed-btn nv-ed-btn-primary nv-ed-btn-xs"
                          onClick={() => {
                            persistLook({ ...draftLook, avatarMode: "photo" });
                            flashToast(isThai ? "ใช้รูปโปรไฟล์แล้ว ✨" : "Using profile photo ✨");
                          }}
                        >
                          <Check size={12} aria-hidden="true" />
                          <span>{isThai ? "ใช้รูปนี้เป็นโปรไฟล์" : "Use this photo"}</span>
                        </button>
                      )}
                      {hasCustomPhoto && (
                        <button
                          type="button"
                          id="profile-remove-photo-btn"
                          className="nv-photo-remove-link"
                          onClick={handleRemovePhoto}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>{isThai ? "ลบรูปและกลับไปใช้อักษรย่อ" : "Remove photo"}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {uploadError && (
            <p className="nv-ed-inline-error" role="alert">
              {uploadError}
            </p>
          )}

          {/* Collapsible Inline Profile Editor */}
          {editOpen && (
            <form className="nv-ed-editor" onSubmit={handleSaveProfileInfo}>
              <div className="nv-ed-editor-grid">
                <label className="nv-ed-field">
                  <span>{isThai ? "ชื่อที่แสดง" : "Display name"}</span>
                  <input
                    id="profile-nickname"
                    type="text"
                    maxLength={40}
                    value={draftNickname}
                    onChange={(e) => setDraftNickname(e.target.value)}
                    placeholder={isThai ? "เช่น นัท / Mint" : "e.g. Alex T."}
                  />
                </label>

                <label className="nv-ed-field">
                  <span>{isThai ? "เมืองประจำตัว / ประเทศโปรด" : "Home city / Favorite country"}</span>
                  <input
                    id="profile-home-city"
                    type="text"
                    maxLength={60}
                    value={draftHomeCity}
                    onChange={(e) => setDraftHomeCity(e.target.value)}
                    placeholder={isThai ? "เช่น กรุงเทพฯ หรือ ญี่ปุ่น" : "e.g. Bangkok or Japan"}
                  />
                </label>
              </div>

              <label className="nv-ed-field">
                <span>{isThai ? "คำแนะนำตัวสั้นๆ" : "Short bio"}</span>
                <input
                  id="profile-bio"
                  type="text"
                  maxLength={140}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder={
                    isThai
                      ? "ชอบคาเฟ่บรรยากาศเงียบ เดินถ่ายรูปฟิล์ม และทริปไม่เร่งรีบ"
                      : "Quiet cafes, film photography, and unhurried city walks"
                  }
                />
              </label>

              <div className="nv-ed-field">
                <span>{isThai ? "สไตล์การเที่ยว (เลือกได้สูงสุด 4)" : "Travel style (up to 4)"}</span>
                <div className="nv-ed-style-picker">
                  {TRAVEL_STYLES.map((st) => {
                    const selected = draftStyles.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        className={`nv-ed-style-opt ${selected ? "is-selected" : ""}`}
                        onClick={() => toggleStyle(st.id)}
                      >
                        {isThai ? st.th : st.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-ed-editor-foot">
                <button
                  type="button"
                  className="nv-ed-btn nv-ed-btn-subtle"
                  onClick={() => setEditOpen(false)}
                >
                  {isThai ? "ยกเลิก" : "Cancel"}
                </button>
                <button
                  type="submit"
                  id="profile-save-btn"
                  className="nv-ed-btn nv-ed-btn-primary"
                >
                  <Check size={15} aria-hidden="true" />
                  <span>{isThai ? "บันทึกโปรไฟล์" : "Save profile"}</span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 4. ACTIVE TRIP CARD (Deep Slate #1D3036 + GPS Watermark + Interactive Avatar Stack) */}
        <section className="nv-active-trip-banner" aria-label={isThai ? "ทริปปัจจุบันและผู้ร่วมเดินทาง" : "Active trip"}>
          <div className="nv-gps-watermark" aria-hidden="true">
            {nextTripInfo.coords}
          </div>

          <div className="nv-active-trip-inner">
            <div className="nv-active-trip-left">
              <div className="nv-active-trip-kicker">
                <span>
                  {featuredTrip
                    ? (featuredTrip.country || "NUVYU TRIP").toUpperCase()
                    : isThai
                      ? "ACTIVE TRIP · NUVYU"
                      : "ACTIVE TRIP · NUVYU"}
                </span>
                <span>·</span>
                <span className="nv-active-trip-days">
                  {featuredTrip
                    ? `${getTripMetrics(featuredTrip).dayCount || 1} ${isThai ? "วัน" : "days"}`
                    : isThai
                      ? "พร้อมออกเดินทาง"
                      : "Ready to go"}
                </span>
              </div>
              <h3>
                {featuredTrip
                  ? featuredTrip.name
                  : isThai
                    ? "ยังไม่มีทริปที่กำลังจะไป"
                    : "No active trip yet"}
              </h3>
            </div>

            <div className="nv-active-trip-right">
              <div className="nv-ed-cover-bubbles-row">
                <MemberBubbles
                  members={previewCrew.members}
                  overflow={previewCrew.overflow}
                  size={34}
                  borderColor="#1D3036"
                />
                <span className="nv-ed-cover-count">
                  {previewCrew.total} {isThai ? "ผู้เดินทาง" : "travelers"}
                </span>
              </div>

              <button
                type="button"
                id="profile-manage-crew-btn"
                className="nv-ed-cover-manage-btn"
                onClick={() => setCrewOpen((v) => !v)}
              >
                <Users size={13} aria-hidden="true" />
                <span>{isThai ? "เพื่อนร่วมทริป" : "Companions"}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Collapsible Companion Bubbles Manager */}
        {crewOpen && (
          <section className="nv-ed-crew-drawer" id="profile-crew-drawer">
            <div className="nv-ed-crew-head">
              <div>
                <h3>{isThai ? "รายชื่อเพื่อนร่วมทริปประจำ" : "Saved Travel Companions"}</h3>
                <p>
                  {isThai
                    ? "แสดงเป็นวงกลมซ้อนกันบนการ์ดทริป เมื่อชี้จะขยายพร้อมชื่อและบทบาท"
                    : "Shown as interactive stacked bubbles on trip cards with name, role, and online dot."}
                </p>
              </div>
              <button
                type="button"
                id="profile-party-add"
                className="nv-ed-btn nv-ed-btn-ghost"
                onClick={handleAddCompanion}
                disabled={(crewState.companions || []).length >= 5}
              >
                <UserPlus size={14} aria-hidden="true" />
                <span>{isThai ? "เพิ่มเพื่อน" : "Add companion"}</span>
              </button>
            </div>

            {(crewState.companions || []).length === 0 ? (
              <div className="nv-ed-crew-empty">
                {isThai
                  ? "ยังไม่มีรายชื่อเพื่อนร่วมทริป กด \"เพิ่มเพื่อน\" เพื่อกำหนดชื่อ บทบาท และสีวงกลมบนปกทริป"
                  : "No saved companions yet. Click \"Add companion\" to customize names, roles, and colors."}
              </div>
            ) : (
              <div className="nv-ed-crew-list">
                {crewState.companions.map((comp) => (
                  <div key={comp.id} className="nv-ed-crew-item">
                    <TravelerAvatar look={comp.look} name={comp.name} size={36} />
                    <input
                      type="text"
                      className="nv-ed-crew-name-input"
                      maxLength={32}
                      value={comp.name}
                      onChange={(e) =>
                        handleUpdateCompanion(comp.id, { name: e.target.value })
                      }
                      aria-label={isThai ? "ชื่อเพื่อนร่วมทริป" : "Companion name"}
                    />
                    <input
                      type="text"
                      className="nv-ed-crew-role-input"
                      maxLength={24}
                      value={comp.role || ""}
                      placeholder="Co-traveler"
                      onChange={(e) =>
                        handleUpdateCompanion(comp.id, { role: e.target.value })
                      }
                      aria-label={isThai ? "บทบาทในทริป" : "Trip role"}
                    />
                    <div className="nv-ed-crew-swatches">
                      {AVATAR_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          className={`nv-ed-mini-swatch ${
                            (comp.look?.avatarPalette || "terracotta") === pal.id ? "is-active" : ""
                          }`}
                          style={{ background: pal.solid }}
                          title={isThai ? pal.th : pal.en}
                          onClick={() =>
                            handleUpdateCompanion(comp.id, {
                              look: { ...comp.look, avatarPalette: pal.id },
                            })
                          }
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="nv-ed-icon-del"
                      onClick={() => handleRemoveCompanion(comp.id)}
                      title={isThai ? "ลบ" : "Remove"}
                      aria-label={isThai ? "ลบเพื่อนร่วมทริป" : "Remove companion"}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Local-to-Cloud Migration Notice */}
        {localOnlyTrips.length > 0 && !migrateDone && (
          <section className="nv-ed-migrate-banner">
            <div>
              <strong>
                {isThai
                  ? `พบ ${localOnlyTrips.length} ทริปที่บันทึกไว้ในเครื่องนี้`
                  : `${localOnlyTrips.length} local trip(s) found on this device`}
              </strong>
              <p>
                {isThai
                  ? "นำเข้าสู่บัญชีคลาวด์เพื่อให้เปิดดูได้จากทุกอุปกรณ์"
                  : "Import them into your cloud account to access from any device."}
              </p>
            </div>
            <button
              type="button"
              className="nv-ed-btn nv-ed-btn-primary"
              onClick={handleMigrateLocal}
              disabled={migrateBusy}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>
                {migrateBusy
                  ? isThai
                    ? "กำลังนำเข้า..."
                    : "Importing..."
                  : isThai
                    ? "นำเข้าคลาวด์"
                    : "Import to cloud"}
              </span>
            </button>
          </section>
        )}

        {Boolean(tripsError) && (
          <div className="nv-ed-alert" role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span>
              {typeof tripsError === "string" && tripsError.trim()
                ? tripsError
                : isThai
                  ? "ซิงก์ข้อมูลกับบัญชีคลาวด์ไม่สำเร็จในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วกดลองใหม่"
                  : "Could not sync trips with your cloud account right now. Please check your connection and retry."}
            </span>
            {cloud && typeof onRefreshSync === "function" && (
              <button
                type="button"
                className="nv-ed-btn nv-ed-btn-ghost"
                onClick={() => onRefreshSync()}
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>{isThai ? "ซิงก์ใหม่" : "Retry sync"}</span>
              </button>
            )}
          </div>
        )}

        {/* 2-COLUMN EDITORIAL CONTENT GRID */}
        <div className="nv-ed-grid">
          <div className="nv-ed-main">
            {/* My Trips */}
            <section className="nv-ed-card" aria-labelledby="nvp-trips-heading">
              <div className="nv-ed-card-head">
                <div>
                  <h2 id="nvp-trips-heading">
                    {isThai ? "ทริปของฉัน" : "My Trips"}
                  </h2>
                  <p>
                    {isThai
                      ? `${safeTrips.length} ทริป · ${stats.totalDays} วันเดินทาง`
                      : `${safeTrips.length} trips · ${stats.totalDays} travel days`}
                  </p>
                </div>
                <Link to="/plan" className="nv-ed-btn nv-ed-btn-ghost">
                  <Plus size={15} aria-hidden="true" />
                  <span>{isThai ? "สร้างทริปใหม่" : "New trip"}</span>
                </Link>
              </div>

              {safeTrips.length === 0 ? (
                <div className="nv-ed-empty">
                  <Compass size={26} strokeWidth={1.6} aria-hidden="true" />
                  <p>
                    {isThai
                      ? "ยังไม่มีทริปที่วางแผนไว้ เริ่มสร้างทริปแรกเพื่อปลดล็อกไอคอนแลนด์มาร์กของประเทศนั้นได้เลย"
                      : "No trips planned yet. Start your first trip to unlock its country landmark icon."}
                  </p>
                  <Link to="/plan" className="nv-ed-btn nv-ed-btn-primary">
                    {isThai ? "เริ่มวางแผนทริป" : "Plan a trip"}
                  </Link>
                </div>
              ) : (
                <div className="nv-ed-trip-list">
                  {safeTrips.map((trip) => {
                    const m = getTripMetrics(trip);
                    const crew = getTripCrewMembers({
                      userId: user?.id,
                      nickname: displayName,
                      look: draftLook,
                      photoUrl: oauthPhoto,
                      count: trip.travelers || 1,
                      locale,
                    });
                    return (
                      <Link
                        key={trip.id}
                        to={`/trips/${trip.id}`}
                        className="nv-ed-trip-row"
                      >
                        <img
                          src={m.cover}
                          alt={trip.name}
                          className="nv-ed-trip-thumb"
                          loading="lazy"
                        />
                        <div className="nv-ed-trip-body">
                          <div className="nv-ed-trip-top">
                            <h3>{trip.name}</h3>
                            <MemberBubbles
                              members={crew.members}
                              overflow={crew.overflow}
                              size={26}
                              borderColor="#FDFBF7"
                            />
                          </div>
                          <p className="nv-ed-trip-meta">
                            <span>{trip.country || (isThai ? "ทริปท่องเที่ยว" : "Trip")}</span>
                            <span>·</span>
                            <span>
                              {m.dayCount} {isThai ? "วัน" : "days"}
                            </span>
                            <span>·</span>
                            <span>
                              {m.stopCount} {isThai ? "จุดหมาย" : "stops"}
                            </span>
                          </p>
                        </div>
                        <ChevronRight size={17} className="nv-ed-chevron" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Saved Places */}
            <section className="nv-ed-card" aria-labelledby="nvp-saved-heading">
              <div className="nv-ed-card-head">
                <div>
                  <h2 id="nvp-saved-heading">
                    {isThai ? "จุดหมายที่บันทึกไว้" : "Saved Destinations"}
                  </h2>
                  <p>
                    {isThai
                      ? `${savedPlaces.length} แห่งที่อยากไป`
                      : `${savedPlaces.length} saved places`}
                  </p>
                </div>
                <Link to="/explore" className="nv-ed-link-more">
                  <span>{isThai ? "สำรวจเพิ่ม" : "Explore"}</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
              </div>

              {savedPlaces.length === 0 ? (
                <div className="nv-ed-empty is-compact">
                  <Heart size={20} strokeWidth={1.6} aria-hidden="true" />
                  <p>
                    {isThai
                      ? "ยังไม่มีจุดหมายที่กดถูกใจไว้"
                      : "No saved destinations yet."}
                  </p>
                </div>
              ) : (
                <div className="nv-ed-saved-grid">
                  {savedPlaces.map((place) => {
                    const title =
                      typeof getDestinationName === "function"
                        ? getDestinationName(place)
                        : place.name;
                    const imgSrc =
                      typeof getUnsplashUrl === "function"
                        ? getUnsplashUrl(place)
                        : resolvePlaceImage(place.image);
                    return (
                      <div key={place.id} className="nv-ed-saved-item">
                        <img src={imgSrc} alt={title} loading="lazy" />
                        <div className="nv-ed-saved-info">
                          <strong>{title}</strong>
                          {place.country && (
                            <span>
                              <MapPin size={11} aria-hidden="true" />
                              {place.country}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="nv-ed-icon-del"
                          onClick={() => handleRemoveSavedPlace(place.id)}
                          aria-label={isThai ? "นำออก" : "Remove"}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <aside className="nv-ed-side">
            {/* Language & Preferences */}
            <section className="nv-ed-card" aria-labelledby="nvp-prefs-heading">
              <div className="nv-ed-card-head is-tight">
                <h2 id="nvp-prefs-heading">
                  <SlidersHorizontal size={16} aria-hidden="true" />
                  <span>{isThai ? "ภาษา & การตั้งค่า" : "Language & App"}</span>
                </h2>
              </div>

              <div className="nv-ed-lang-pills">
                <button
                  type="button"
                  id="profile-lang-th"
                  className={`nv-ed-lang-btn ${locale === "th" ? "is-active" : ""}`}
                  onClick={() => setLocale("th")}
                >
                  ภาษาไทย
                </button>
                <button
                  type="button"
                  id="profile-lang-en"
                  className={`nv-ed-lang-btn ${locale === "en" ? "is-active" : ""}`}
                  onClick={() => setLocale("en")}
                >
                  English
                </button>
              </div>

              {Array.isArray(languages) && languages.length > 2 && (
                <label className="nv-ed-select-wrap">
                  <Globe size={14} aria-hidden="true" />
                  <select
                    id="profile-language-select"
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                    aria-label={isThai ? "เลือกภาษาอื่น" : "More languages"}
                  >
                    {languages.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label || lang.name || lang.code}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </section>

            {/* Account Security */}
            {user && supabase && (
              <section id="account-security" className="nv-ed-card" aria-labelledby="nvp-security-heading">
                <div className="nv-ed-card-head is-tight">
                  <h2 id="nvp-security-heading">
                    <Shield size={16} aria-hidden="true" />
                    <span>{isThai ? "ความปลอดภัยบัญชี" : "Account Security"}</span>
                  </h2>
                </div>

                <form className="nv-ed-pw-form" onSubmit={handleUpdatePassword}>
                  <input
                    id="profile-new-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={isThai ? "รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)" : "New password (min 6 chars)"}
                    value={pw1}
                    onChange={(e) => setPw1(e.target.value)}
                  />
                  <input
                    id="profile-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder={isThai ? "ยืนยันรหัสผ่านใหม่" : "Confirm new password"}
                    value={pw2}
                    onChange={(e) => setPw2(e.target.value)}
                  />
                  {pwMsg && (
                    <p className={`nv-ed-pw-msg is-${pwMsg.type}`} role="status">
                      {pwMsg.text}
                    </p>
                  )}
                  <button
                    type="submit"
                    id="profile-save-password-btn"
                    className="nv-ed-btn nv-ed-btn-ghost"
                    disabled={pwBusy || pw1.length < 6 || pw2.length < 6}
                  >
                    <KeyRound size={14} aria-hidden="true" />
                    <span>
                      {pwBusy
                        ? isThai
                          ? "กำลังบันทึก..."
                          : "Saving..."
                        : isThai
                          ? "เปลี่ยนรหัสผ่าน"
                          : "Update password"}
                    </span>
                  </button>
                </form>
              </section>
            )}

            {/* Backup, Offline & Install */}
            <div id="trip-backup" tabIndex={-1} className="nv-ed-backup-stack">
              {BackupPanel && (
                <BackupPanel
                  trips={safeTrips}
                  documents={safeDocs}
                  importTrips={importTrips}
                />
              )}
              {(StorageNote || OfflineBadge) && (
                <div className="nv-ed-status-card">
                  {StorageNote && <StorageNote local={t("local")} />}
                  {OfflineBadge && <OfflineBadge />}
                </div>
              )}
              {InstallCard && <InstallCard />}
            </div>
          </aside>
        </div>
      </div>

      {/* Floating Bottom Toast */}
      {toastMsg && (
        <div className="nv-floating-toast" role="status">
          {toastMsg}
        </div>
      )}
    </main>
  );
}
