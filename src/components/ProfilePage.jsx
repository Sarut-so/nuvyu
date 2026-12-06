import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Check,
  ChevronRight,
  Cloud,
  Compass,
  Footprints,
  Globe,
  HardDrive,
  Heart,
  HelpCircle,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Palette,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Upload,
  User,
  Users,
} from "lucide-react";
import { getAppStorage } from "../data/safeStorage.js";
import { signOutLocal } from "../data/accountAuth.js";
import { getTripShareRecord, getUserTripRole } from "../data/tripSharing.js";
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
  const [draftLook, setDraftLook] = useState(look ?? defaultLook);
  const [heroWalking, setHeroWalking] = useState(false);
  const [studioWalking, setStudioWalking] = useState(false);
  const [studioOpen, setStudioOpen] = useState(Boolean(user && !nickname));
  const [studioTab, setStudioTab] = useState("wardrobe");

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
  }, [user?.id]);

  useEffect(() => {
    if (nickname) setDraftNickname(nickname);
  }, [nickname]);

  useEffect(() => {
    if (look) setDraftLook(look);
  }, [look]);

  // Smooth scroll to #trip-backup when linked from quick actions
  useEffect(() => {
    if (hash !== "#trip-backup") return;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById("trip-backup");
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

  const activeLook = studioOpen ? draftLook : look ?? defaultLook;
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
    setDraftLook(look ?? defaultLook);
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
    setDraftLook(look ?? defaultLook);
    setDraftNickname(nickname || "");
    setDraftHomeCity(meta.homeCity);
    setDraftBio(meta.bio);
    setDraftStyles(meta.styles);
  }

  function randomizeLook() {
    const next = { ...draftLook };
    for (const key of Object.keys(travelerParts)) {
      const choices = travelerParts[key];
      const pick = choices[Math.floor(Math.random() * choices.length)];
      next[key] = pick[0];
    }
    setDraftLook(next);
  }

  function toggleStyle(styleId) {
    setDraftStyles((prev) => {
      if (prev.includes(styleId)) return prev.filter((id) => id !== styleId);
      if (prev.length >= 4) return [...prev.slice(1), styleId];
      return [...prev, styleId];
    });
  }

  async function handleSaveStudio(event) {
    event.preventDefault();
    const trimmedName = draftNickname.trim() || (isThai ? "นักเดินทาง Nuvyu" : "Nuvyu Traveler");
    if (busy) return;

    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await saveProfile({ nickname: trimmedName, look: draftLook });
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
      {/* ── Traveler Passport Hero ────────────────────────────────────────── */}
      <section className="nvp-passport" aria-label={t("profile")}>
        {/* Subtle compass watermark */}
        <svg
          className="nvp-passport-watermark"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="100" cy="100" r="84" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 6" />
          <circle cx="100" cy="100" r="62" stroke="currentColor" strokeWidth="1.2" />
          <path d="M100 18v164M18 100h164" stroke="currentColor" strokeWidth="1" />
          <polygon points="100,46 112,100 100,154 88,100" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>

        <div className="nvp-passport-top">
          <div className="nvp-kicker">
            <span className="nvp-kicker-dot" aria-hidden="true" />
            <span>NUVYU TRAVELER PASSPORT</span>
          </div>

          <div className="nvp-passport-top-right">
            <span className={`nvp-status-pill ${user ? "is-cloud" : ""}`}>
              {cloud ? <Cloud size={14} aria-hidden="true" /> : <HardDrive size={14} aria-hidden="true" />}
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
                className="nvp-btn-ghost"
                onClick={handleSignOut}
                disabled={busy}
              >
                <LogOut size={14} aria-hidden="true" />
                {isThai ? "ออกจากระบบ" : "Sign out"}
              </button>
            ) : (
              <Link to={loginPath} id="profile-signin-link" className="nvp-btn-secondary">
                <LogIn size={14} aria-hidden="true" />
                {isThai ? "เข้าสู่ระบบ" : "Sign in"}
              </Link>
            )}
          </div>
        </div>

        <div className="nvp-passport-body">
          {/* Interactive Character Stage */}
          <div className="nvp-avatar-stage">
            <TravelerArt look={activeLook} walking={heroWalking} />
            <button
              type="button"
              id="profile-hero-walk-toggle"
              className="nvp-walk-pill"
              aria-pressed={heroWalking}
              onClick={() => setHeroWalking((w) => !w)}
            >
              <Footprints size={12} aria-hidden="true" />
              {heroWalking
                ? isThai
                  ? "หยุดเดิน"
                  : "Stop"
                : isThai
                  ? "ลองเดิน"
                  : "Walk"}
            </button>
          </div>

          {/* Traveler Identity */}
          <div className="nvp-identity">
            <div className="nvp-name-row">
              <h1>{displayName}</h1>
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
                  ? "แต่งตัวละคร & แก้ไขโปรไฟล์"
                  : "Customize & Edit Profile"}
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

        {/* Clean 4-column Passport Metrics Strip */}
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
        <div className="nvp-banner is-error" role="status">
          <span>
            {isThai
              ? "โหลดหรือบันทึกข้อมูลบัญชีไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วโหลดหน้าใหม่"
              : "Account data could not load or save. Check your connection and reload."}
          </span>
        </div>
      )}

      {/* ── Expandable Traveler Atelier Studio ────────────────────────────── */}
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
                  ? "ตัวละครของคุณจะไปแสดงที่ไอคอนโปรไฟล์และเดินนำทางบนแผนที่ทริป"
                  : "Your traveler appears in your profile badge and walks along your trip map."}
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
                {isThai ? "แต่งตัวละคร" : "Character"}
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

          <div className="nvp-studio-grid">
            {/* Live Preview Stage */}
            <div className="nvp-studio-preview">
              <TravelerArt look={draftLook} walking={studioWalking} />
              <div className="nvp-preview-controls">
                <button
                  type="button"
                  id="studio-walk-btn"
                  className="nvp-preview-btn"
                  aria-pressed={studioWalking}
                  onClick={() => setStudioWalking((w) => !w)}
                >
                  <Footprints size={14} aria-hidden="true" />
                  {studioWalking
                    ? isThai
                      ? "หยุดเดิน"
                      : "Stop"
                    : isThai
                      ? "ลองเดิน"
                      : "Walk"}
                </button>
                <button
                  type="button"
                  id="studio-randomize-btn"
                  className="nvp-preview-btn"
                  onClick={randomizeLook}
                >
                  <Shuffle size={14} aria-hidden="true" />
                  {isThai ? "สุ่มลุค" : "Random"}
                </button>
              </div>
            </div>

            {/* Form */}
            <form className="nvp-form" onSubmit={handleSaveStudio}>
              {studioTab === "wardrobe" ? (
                <div className="nvp-wardrobe-groups">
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

                  {Object.keys(travelerParts).map((partKey) => (
                    <fieldset key={partKey} className="nvp-wardrobe-group" disabled={busy}>
                      <legend>{travelerLabels[partKey][isThai ? 0 : 1]}</legend>
                      <div className="nvp-swatch-list">
                        {travelerParts[partKey].map(([val, thLabel, enLabel]) => (
                          <button
                            key={val}
                            type="button"
                            className="nvp-swatch-btn"
                            aria-pressed={draftLook[partKey] === val}
                            onClick={() =>
                              setDraftLook((prev) => ({ ...prev, [partKey]: val }))
                            }
                          >
                            {val.startsWith("#") && (
                              <span
                                className="nvp-swatch-dot"
                                style={{ background: val }}
                                aria-hidden="true"
                              />
                            )}
                            <span>{isThai ? thLabel : enLabel}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              ) : (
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
        {/* Left Column: Trips & Saved Destinations */}
        <div className="nvp-col">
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
