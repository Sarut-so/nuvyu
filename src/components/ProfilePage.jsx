import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  Check,
  ChevronRight,
  Cloud,
  Compass,
  Globe,
  HardDrive,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Landmark,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  PawPrint,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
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
  getPaletteById,
  getTripCrewMembers,
  loadRpgState,
  saveRpgState,
  subscribeRpgState,
} from "../data/travelerRpg.js";
import TravelerAvatar, { MemberBubbles } from "./TravelerAvatar.jsx";
import PresetAvatarIcon, {
  PRESET_AVATAR_ICONS,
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
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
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

  // Avatar Mode Switcher ("monogram" | "preset" | "photo") & Preset Category ("animals" | "landmarks")
  const [avatarTab, setAvatarTab] = useState(() => {
    const m = look?.avatarMode;
    if (["monogram", "preset", "photo"].includes(m)) return m;
    if (look?.presetIcon) return "preset";
    if (look?.photoDataUrl) return "photo";
    return "monogram";
  });
  const [presetCategory, setPresetCategory] = useState("animals");
  const [lockedNotice, setLockedNotice] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [crewOpen, setCrewOpen] = useState(false);
  const [crewState, setCrewState] = useState(() => loadRpgState(user));
  const [savedToast, setSavedToast] = useState("");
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
    if (nickname) setDraftNickname(nickname);
    else if (user?.user_metadata?.full_name) setDraftNickname(user.user_metadata.full_name);
  }, [nickname, user?.user_metadata?.full_name]);

  useEffect(() => {
    setDraftLook((prev) => ({
      ...DEFAULT_LOOK,
      ...(defaultLook || {}),
      ...prev,
      ...(look || {}),
    }));
  }, [look, defaultLook]);

  useEffect(() => {
    setCrewState(loadRpgState(user));
    return subscribeRpgState(() => setCrewState(loadRpgState(user)));
  }, [user?.id]);

  const safeTrips = useMemo(() => (Array.isArray(trips) ? trips : []), [trips]);
  const safeDocs = useMemo(() => (Array.isArray(documents) ? documents : []), [documents]);

  // Unlocked landmark countries derived directly from the user's trips
  const unlockedCountries = useMemo(() => getUnlockedCountryKeys(safeTrips), [safeTrips]);

  const animalPresets = useMemo(
    () => PRESET_AVATAR_ICONS.filter((i) => i.category === "animals"),
    []
  );
  const landmarkPresets = useMemo(
    () => PRESET_AVATAR_ICONS.filter((i) => i.category === "landmarks"),
    []
  );
  const unlockedLandmarkCount = useMemo(
    () => landmarkPresets.filter((item) => isPresetIconUnlocked(item.id, unlockedCountries)).length,
    [landmarkPresets, unlockedCountries]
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

  const primaryCountry = useMemo(() => {
    if (meta.homeCity) return meta.homeCity;
    const withCountry = safeTrips.find((tr) => tr?.country && String(tr.country).trim());
    return withCountry ? String(withCountry.country).trim() : "";
  }, [meta.homeCity, safeTrips]);

  const featuredTrip = safeTrips[0] || null;
  const activePalette = getPaletteById(draftLook.avatarPalette);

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
    });
  }, [user?.id, displayName, draftLook, oauthPhoto, featuredTrip, crewState.companions, locale]);

  function flashSaved(msg) {
    setSavedToast(msg || (isThai ? "บันทึกแล้ว" : "Saved"));
    setTimeout(() => setSavedToast(""), 2400);
  }

  function persistLook(nextLook) {
    setDraftLook(nextLook);
    if (typeof saveProfile === "function") {
      saveProfile({
        nickname: draftNickname.trim() || nickname || "",
        look: nextLook,
      });
    }
  }

  function handleSwitchAvatarTab(mode) {
    setAvatarTab(mode);
    setLockedNotice(null);
    if (mode === "monogram") {
      persistLook({ ...draftLook, avatarMode: "monogram" });
    } else if (mode === "preset") {
      const nextPreset = draftLook.presetIcon || "shiba-scarf";
      persistLook({ ...draftLook, avatarMode: "preset", presetIcon: nextPreset });
    } else if (mode === "photo") {
      if (draftLook.photoDataUrl || oauthPhoto) {
        persistLook({ ...draftLook, avatarMode: "photo" });
      }
    }
  }

  function handleSelectPalette(paletteId) {
    const nextLook = {
      ...draftLook,
      avatarPalette: paletteId,
    };
    persistLook(nextLook);
    flashSaved(isThai ? "เปลี่ยนโทนสีวงกลมแล้ว" : "Background color updated");
  }

  function handleSelectPresetIcon(item) {
    const unlocked = isPresetIconUnlocked(item.id, unlockedCountries);
    if (!unlocked) {
      setLockedNotice(item);
      return;
    }
    setLockedNotice(null);
    setAvatarTab("preset");
    const nextLook = {
      ...draftLook,
      avatarMode: "preset",
      presetIcon: item.id,
    };
    persistLook(nextLook);
    flashSaved(isThai ? `เลือกไอคอน "${item.th}" แล้ว` : `Selected "${item.en}"`);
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
      setAvatarTab("photo");
      const nextLook = {
        ...draftLook,
        avatarMode: "photo",
        photoDataUrl: dataUrl,
      };
      persistLook(nextLook);
      flashSaved(isThai ? "อัปเดตรูปโปรไฟล์แล้ว" : "Profile photo updated");
    } catch {
      setUploadError(
        isThai ? "ไม่สามารถอ่านไฟล์รูปนี้ได้ ลองใหม่อีกครั้ง" : "Could not process image"
      );
    }
  }

  function handleRemovePhoto() {
    setAvatarTab("monogram");
    const nextLook = {
      ...draftLook,
      avatarMode: "monogram",
      photoDataUrl: "",
    };
    persistLook(nextLook);
    flashSaved(isThai ? "กลับไปใช้อักษรย่อแล้ว" : "Switched to monogram");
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
    if (typeof saveProfile === "function") {
      saveProfile({
        nickname: cleanName,
        look: draftLook,
      });
    }
    setEditOpen(false);
    flashSaved(isThai ? "บันทึกโปรไฟล์เรียบร้อย" : "Profile saved");
  }

  function toggleStyle(styleId) {
    setDraftStyles((prev) => {
      if (prev.includes(styleId)) return prev.filter((id) => id !== styleId);
      if (prev.length >= 4) return [...prev.slice(1), styleId];
      return [...prev, styleId];
    });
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
    setCrewState(saveRpgState(user, next));
  }

  function handleUpdateCompanion(compId, patch) {
    const next = {
      ...crewState,
      companions: (crewState.companions || []).map((c) =>
        c.id === compId ? { ...c, ...patch } : c
      ),
    };
    setCrewState(saveRpgState(user, next));
  }

  function handleRemoveCompanion(compId) {
    const remaining = (crewState.companions || []).filter((c) => c.id !== compId);
    const next = {
      ...crewState,
      partyMode: remaining.length >= 2 ? "group" : remaining.length === 1 ? "duo" : "solo",
      companions: remaining,
    };
    setCrewState(saveRpgState(user, next));
  }

  function handleRemoveSavedPlace(placeId) {
    const next = savedIds.filter((id) => id !== placeId);
    setSavedIds(next);
    try {
      getAppStorage().setItem(savedKey, JSON.stringify(next));
    } catch {
      // ignore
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
      await importTrips(localOnlyTrips, typeof localDocs === "function" ? localDocs() : []);
      setMigrateDone(true);
    } finally {
      setMigrateBusy(false);
    }
  }

  const hasCustomPhoto = Boolean(draftLook.photoDataUrl);
  const activeStyleLabels = TRAVEL_STYLES.filter((s) => meta.styles.includes(s.id));
  const tier = stats.tier;
  const visiblePresets = presetCategory === "animals" ? animalPresets : landmarkPresets;

  return (
    <main className="nv-ed-profile" id="profile-page-root">
      <div className="nv-ed-container">
        {/* Page Eyebrow */}
        <div className="nv-ed-page-head">
          <div>
            <span className="nv-ed-eyebrow">NUVYU · TRAVELER PASSPORT</span>
            <h1>{isThai ? "โปรไฟล์นักเดินทาง" : "Traveler Profile"}</h1>
          </div>
          {savedToast && (
            <span className="nv-ed-toast" role="status">
              <Check size={14} aria-hidden="true" />
              {savedToast}
            </span>
          )}
        </div>

        {/* HERO MINIMAL EDITORIAL PASSPORT CARD */}
        <section className="nv-ed-passport-card" aria-label={t("profile")}>
          <div className="nv-ed-passport-top">
            <div className="nv-ed-identity">
              <div className="nv-ed-avatar-wrap">
                <TravelerAvatar
                  look={draftLook}
                  name={displayName}
                  photoUrl={oauthPhoto}
                  size={72}
                />
                <button
                  type="button"
                  className="nv-ed-avatar-cam"
                  onClick={() => fileInputRef.current?.click()}
                  title={isThai ? "อัปโหลดรูปโปรไฟล์" : "Upload profile photo"}
                  aria-label={isThai ? "อัปโหลดรูปโปรไฟล์" : "Upload profile photo"}
                >
                  <Camera size={13} aria-hidden="true" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="nv-ed-hidden-input"
                  onChange={handlePhotoUpload}
                />
              </div>

              <div className="nv-ed-identity-meta">
                <div className="nv-ed-name-row">
                  <h2>{displayName}</h2>
                  {/* Dynamic Traveler Tier Pill */}
                  <span
                    id="profile-traveler-tier"
                    className={`nv-ed-role-pill is-tier-${tier.tone}`}
                    title={
                      isThai
                        ? "ระดับอัตโนมัติ: 1–2 ทริป = First-Timer · 3–5 ทริป = Explorer · 3+ ประเทศ = Globetrotter · 15+ วัน = Seasoned Traveler"
                        : "Auto tier: 1–2 trips = First-Timer · 3–5 trips = Explorer · 3+ countries = Globetrotter · 15+ days = Seasoned Traveler"
                    }
                  >
                    {tier.label}
                    {primaryCountry ? ` · ${primaryCountry}` : ""}
                  </span>
                </div>
                <p className="nv-ed-subline">
                  {user?.email ? (
                    <>
                      <span>{user.email}</span>
                      <span className="nv-ed-dot">·</span>
                      <span className="nv-ed-sync-tag is-cloud">
                        <Cloud size={12} aria-hidden="true" />
                        {isThai ? "ซิงก์คลาวด์" : "Cloud synced"}
                      </span>
                    </>
                  ) : (
                    <span className="nv-ed-sync-tag">
                      <HardDrive size={12} aria-hidden="true" />
                      {isThai ? "บันทึกบนอุปกรณ์นี้" : "Saved on this device"}
                    </span>
                  )}
                </p>
                {meta.bio && <p className="nv-ed-bio">{meta.bio}</p>}
              </div>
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

          {/* Clean 3-Column Stats Strip */}
          <div className="nv-ed-stats-strip">
            <div className="nv-ed-stat-box">
              <strong>{stats.tripCount}</strong>
              <span>{isThai ? "ทริปทั้งหมด" : "Total trips"}</span>
            </div>
            <div className="nv-ed-stat-box">
              <strong>{stats.totalDays}</strong>
              <span>{isThai ? "วันเดินทาง" : "Travel days"}</span>
            </div>
            <div className="nv-ed-stat-box">
              <strong>{stats.countryCount}</strong>
              <span>{isThai ? "ประเทศ" : "Countries"}</span>
            </div>
          </div>

          {/* AVATAR MODE SWITCHER + COLOR PALETTE BAR */}
          <div className="nv-ed-avatar-studio">
            <div className="nv-ed-mode-bar">
              <div className="nv-ed-mode-tabs" role="tablist" aria-label={isThai ? "โหมดอวาตาร์" : "Avatar mode"}>
                <button
                  type="button"
                  role="tab"
                  id="avatar-mode-monogram"
                  aria-selected={avatarTab === "monogram"}
                  className={`nv-ed-mode-tab ${avatarTab === "monogram" ? "is-active" : ""}`}
                  onClick={() => handleSwitchAvatarTab("monogram")}
                >
                  <Type size={13} aria-hidden="true" />
                  <span>{isThai ? "อักษรย่อ" : "Monogram"}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="avatar-mode-preset"
                  aria-selected={avatarTab === "preset"}
                  className={`nv-ed-mode-tab ${avatarTab === "preset" ? "is-active" : ""}`}
                  onClick={() => handleSwitchAvatarTab("preset")}
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{isThai ? "Preset Icons" : "Preset Icons"}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="avatar-mode-photo"
                  aria-selected={avatarTab === "photo"}
                  className={`nv-ed-mode-tab ${avatarTab === "photo" ? "is-active" : ""}`}
                  onClick={() => handleSwitchAvatarTab("photo")}
                >
                  <ImageIcon size={13} aria-hidden="true" />
                  <span>{isThai ? "รูปจริง" : "Photo"}</span>
                </button>
              </div>

              {/* Circle Background Swatches (Dark Slate, Terracotta, Sage + Editorial tones) */}
              <div className="nv-ed-swatch-group">
                <span className="nv-ed-bar-label">
                  {isThai ? "สีพื้นหลัง:" : "Circle color:"}
                </span>
                <div
                  className="nv-ed-swatches"
                  role="radiogroup"
                  aria-label={isThai ? "เลือกสีพื้นหลังอวาตาร์" : "Choose avatar background"}
                >
                  {AVATAR_PALETTES.map((pal) => {
                    const active = (draftLook.avatarPalette || "deep") === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`nv-ed-swatch ${active ? "is-active" : ""}`}
                        style={{ background: pal.solid, borderColor: pal.ring }}
                        title={isThai ? pal.th : pal.en}
                        onClick={() => handleSelectPalette(pal.id)}
                      >
                        {active && <Check size={11} color="#fffaf0" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* PRESET ICONS PICKER PANEL */}
            {avatarTab === "preset" && (
              <div className="nv-ed-preset-panel" id="profile-preset-panel">
                <div className="nv-ed-preset-head">
                  <div className="nv-ed-preset-cats">
                    <button
                      type="button"
                      id="preset-cat-animals"
                      className={`nv-ed-cat-pill ${presetCategory === "animals" ? "is-active" : ""}`}
                      onClick={() => {
                        setPresetCategory("animals");
                        setLockedNotice(null);
                      }}
                    >
                      <PawPrint size={13} aria-hidden="true" />
                      <span>
                        {isThai
                          ? `สัตว์น่ารัก & เท่ (${animalPresets.length})`
                          : `Cute & Cool Animals (${animalPresets.length})`}
                      </span>
                    </button>
                    <button
                      type="button"
                      id="preset-cat-landmarks"
                      className={`nv-ed-cat-pill ${presetCategory === "landmarks" ? "is-active" : ""}`}
                      onClick={() => {
                        setPresetCategory("landmarks");
                        setLockedNotice(null);
                      }}
                    >
                      <Landmark size={13} aria-hidden="true" />
                      <span>
                        {isThai
                          ? `แลนด์มาร์กโลก (${unlockedLandmarkCount}/${landmarkPresets.length})`
                          : `World Landmarks (${unlockedLandmarkCount}/${landmarkPresets.length})`}
                      </span>
                    </button>
                  </div>

                  {presetCategory === "landmarks" && (
                    <span className="nv-ed-preset-hint">
                      {isThai
                        ? "สร้างทริปไปประเทศนั้นเพื่อปลดล็อกแลนด์มาร์ก"
                        : "Create a trip to that country to unlock its landmark"}
                    </span>
                  )}
                </div>

                <div className="nv-ed-preset-grid">
                  {visiblePresets.map((item) => {
                    const unlocked = isPresetIconUnlocked(item.id, unlockedCountries);
                    const selected =
                      draftLook.avatarMode === "preset" && draftLook.presetIcon === item.id;
                    const lockLabel = item.countryKey
                      ? isThai
                        ? `สร้างทริปไป${item.countryTh}เพื่อปลดล็อก`
                        : `Create a ${item.countryEn} trip to unlock`
                      : "";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        id={`preset-icon-${item.id}`}
                        className={`nv-ed-preset-card ${selected ? "is-selected" : ""} ${
                          unlocked ? "" : "is-locked"
                        }`}
                        title={unlocked ? (isThai ? item.th : item.en) : lockLabel}
                        onClick={() => handleSelectPresetIcon(item)}
                      >
                        <span
                          className="nv-ed-preset-circle"
                          style={{
                            background: activePalette.bg,
                            borderColor: selected ? activePalette.ring : "transparent",
                          }}
                        >
                          <PresetAvatarIcon id={item.id} />
                          {!unlocked && (
                            <span className="nv-ed-lock-badge" aria-hidden="true">
                              <Lock size={10} />
                            </span>
                          )}
                        </span>
                        <span className="nv-ed-preset-name">
                          {isThai ? item.th : item.en}
                        </span>
                        {!unlocked && (
                          <span className="nv-ed-preset-lock-sub">
                            {isThai ? `ไป${item.countryTh}` : item.countryEn}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {lockedNotice && (
                  <div className="nv-ed-locked-banner" role="status" id="preset-locked-banner">
                    <div className="nv-ed-locked-text">
                      <Lock size={14} aria-hidden="true" />
                      <span>
                        {isThai
                          ? `ไอคอน "${lockedNotice.th}" ยังล็อกอยู่ — สร้างทริปไป${lockedNotice.countryTh}เพื่อปลดล็อกได้เลย`
                          : `"${lockedNotice.en}" is locked — create a trip to ${lockedNotice.countryEn} to unlock it`}
                      </span>
                    </div>
                    <Link to="/plan" className="nv-ed-btn nv-ed-btn-primary nv-ed-btn-xs">
                      <Plus size={13} aria-hidden="true" />
                      <span>{isThai ? "สร้างทริปเลย" : "Plan trip"}</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* PHOTO UPLOAD PANEL */}
            {avatarTab === "photo" && (
              <div className="nv-ed-photo-panel">
                <div className="nv-ed-photo-panel-left">
                  <p>
                    {isThai
                      ? "อัปโหลดรูปโปรไฟล์จริง (ระบบครอปวงกลมและย่อขนาดให้คมชัดอัตโนมัติ) หรือใช้รูปจากบัญชี Google / LINE"
                      : "Upload a real profile photo (auto-cropped to a crisp circle) or use your Google / LINE account photo."}
                  </p>
                </div>
                <div className="nv-ed-photo-actions">
                  <button
                    type="button"
                    id="profile-upload-photo-btn"
                    className="nv-ed-btn nv-ed-btn-primary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>{isThai ? "อัปโหลดรูปจริง" : "Upload photo"}</span>
                  </button>
                  {hasCustomPhoto && (
                    <button
                      type="button"
                      id="profile-remove-photo-btn"
                      className="nv-ed-btn nv-ed-btn-subtle"
                      onClick={handleRemovePhoto}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>{isThai ? "ลบรูป" : "Remove"}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {uploadError && (
            <p className="nv-ed-inline-error" role="alert">
              {uploadError}
            </p>
          )}

          {/* Active Travel Style Chips */}
          {activeStyleLabels.length > 0 && !editOpen && (
            <div className="nv-ed-style-row">
              {activeStyleLabels.map((st) => (
                <span key={st.id} className="nv-ed-style-chip">
                  {isThai ? st.th : st.en}
                </span>
              ))}
            </div>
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
                    placeholder={isThai ? "เช่น Sarut S." : "e.g. Sarut S."}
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

          {/* Mini Trip Cover Preview with Interactive Avatar Stack */}
          <div className="nv-ed-cover-preview">
            <div className="nv-ed-cover-info">
              <span className="nv-ed-cover-kicker">
                {featuredTrip
                  ? `${(featuredTrip.country || "TRIP").toUpperCase()} · ${getTripMetrics(featuredTrip).dayCount || 1} ${isThai ? "วัน" : "days"}`
                  : isThai
                    ? "INTERACTIVE AVATAR STACK · ลองเอาเมาส์ชี้ที่วงกลม"
                    : "INTERACTIVE AVATAR STACK · HOVER BUBBLES"}
              </span>
              <strong>
                {featuredTrip
                  ? featuredTrip.name
                  : isThai
                    ? "ป้ายสมาชิกวงกลมซ้อนกัน + สถานะออนไลน์"
                    : "Expandable member bubbles with live status"}
              </strong>
            </div>

            <div className="nv-ed-cover-right">
              <div className="nv-ed-cover-bubbles-row">
                <MemberBubbles
                  members={previewCrew.members}
                  overflow={previewCrew.overflow}
                  size={32}
                  borderColor="#142b35"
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

          {/* Collapsible Companion Bubbles Manager */}
          {crewOpen && (
            <div className="nv-ed-crew-drawer" id="profile-crew-drawer">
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
                        placeholder="Co-Traveler"
                        onChange={(e) =>
                          handleUpdateCompanion(comp.id, { role: e.target.value })
                        }
                        aria-label={isThai ? "บทบาทในทริป" : "Trip role"}
                      />
                      <div className="nv-ed-crew-swatches">
                        {AVATAR_PALETTES.slice(0, 5).map((pal) => (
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
            </div>
          )}
        </section>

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

        {typeof tripsError === "string" && tripsError.trim() && (
          <div className="nv-ed-alert" role="alert">
            {tripsError}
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
                              borderColor="#fffcf6"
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
    </main>
  );
}
