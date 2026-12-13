import { getAppStorage } from "./safeStorage.js";
import { loadLocalAvatarPhoto, saveLocalAvatarPhoto, loadRpgState, saveRpgState } from "./travelerRpg.js";

const syncListeners = new Set();
const cloudProfileCache = new Map();

function emitProfileSync(userId, row) {
  for (const fn of syncListeners) {
    try {
      fn(userId, row);
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeProfileSync(listener) {
  syncListeners.add(listener);
  return () => syncListeners.delete(listener);
}

export function getCachedCloudProfile(userId) {
  if (!userId) return null;
  return cloudProfileCache.get(userId) || null;
}

export function clearCachedCloudProfile(userId) {
  if (userId) {
    cloudProfileCache.delete(userId);
  } else {
    cloudProfileCache.clear();
  }
}

function getMetaKey(userId) {
  return userId ? `nuvyu.profile.meta.${userId}` : "nuvyu.profile.meta.guest";
}

function getSavedKey(userId) {
  return userId ? `tp.saved.${userId}` : "tp.saved";
}

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
  return {
    homeCity: typeof meta.homeCity === "string" ? meta.homeCity.slice(0, 60) : "",
    bio: typeof meta.bio === "string" ? meta.bio.slice(0, 140) : "",
    styles: Array.isArray(meta.styles)
      ? meta.styles.filter((s) => typeof s === "string").slice(0, 4)
      : ["cafe", "photo", "slow"],
  };
}

function sanitizeSavedList(list) {
  if (!Array.isArray(list)) return null;
  return Array.from(new Set(list.filter((id) => typeof id === "string" && id.trim())));
}

function applyRowToLocalCaches(userId, row) {
  if (!userId || !row || typeof row !== "object") return;
  const st = getAppStorage();

  if (typeof row.avatar_photo === "string") {
    const curPhoto = loadLocalAvatarPhoto(userId);
    if (row.avatar_photo !== curPhoto) {
      saveLocalAvatarPhoto(userId, row.avatar_photo);
    }
  }

  const cleanMeta = sanitizeMeta(row.meta);
  if (cleanMeta && (cleanMeta.homeCity || cleanMeta.bio || Object.keys(row.meta || {}).length > 0)) {
    try {
      st.setItem(getMetaKey(userId), JSON.stringify(cleanMeta));
    } catch {}
  }

  if (row.companions && typeof row.companions === "object" && Array.isArray(row.companions.companions)) {
    try {
      const cur = loadRpgState(userId);
      const next = {
        partyMode: row.companions.partyMode || cur.partyMode || "solo",
        companions: row.companions.companions,
      };
      if (JSON.stringify(cur) !== JSON.stringify(next)) {
        saveRpgState(userId, next);
      }
    } catch {}
  }

  const cleanSaved = sanitizeSavedList(row.saved_destinations);
  if (cleanSaved !== null) {
    try {
      st.setItem(getSavedKey(userId), JSON.stringify(cleanSaved));
    } catch {}
  }
}

function buildSeedFromLocal(user) {
  if (!user?.id) return null;
  const st = getAppStorage();
  const uid = user.id;

  let localMeta = {};
  try {
    const raw = st.getItem(getMetaKey(uid));
    if (raw) {
      const parsed = sanitizeMeta(JSON.parse(raw));
      if (parsed) localMeta = parsed;
    }
  } catch {}

  let localSaved = [];
  try {
    const raw = st.getItem(getSavedKey(uid));
    if (raw) {
      const parsed = sanitizeSavedList(JSON.parse(raw));
      if (parsed) localSaved = parsed;
    }
  } catch {}

  let localCompanions = {};
  try {
    const rpg = loadRpgState(uid);
    if (rpg && (rpg.companions?.length > 0 || rpg.partyMode !== "solo")) {
      localCompanions = rpg;
    }
  } catch {}

  const localPhoto = loadLocalAvatarPhoto(uid);
  const metaNick =
    typeof user.user_metadata?.nickname === "string"
      ? user.user_metadata.nickname.slice(0, 40)
      : "";
  const metaLook =
    user.user_metadata?.nuvyu_traveler && typeof user.user_metadata.nuvyu_traveler === "object"
      ? user.user_metadata.nuvyu_traveler
      : {};

  return {
    user_id: uid,
    email: String(user.email || "").trim().toLowerCase(),
    nickname: metaNick,
    look: { ...metaLook, photoDataUrl: "" },
    avatar_photo: localPhoto || "",
    meta: localMeta,
    companions: localCompanions,
    saved_destinations: localSaved,
  };
}

/**
 * Fetch the user's cloud profile from `public.user_profiles`.
 * If no row exists yet, initializes one from existing user_metadata + local caches.
 */
export async function fetchCloudUserProfile(supabase, user) {
  if (!supabase || !user?.id || user?.isLocalAuth) return null;
  const uid = user.id;

  const { data, error } = await supabase
    .from("user_profiles")
    .select("user_id, email, nickname, look, avatar_photo, meta, companions, saved_destinations, updated_at")
    .eq("user_id", uid)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (data) {
    cloudProfileCache.set(uid, data);
    applyRowToLocalCaches(uid, data);
    emitProfileSync(uid, data);
    return data;
  }

  // First-time cloud profile creation: seed non-destructively from existing metadata & local storage
  const seed = buildSeedFromLocal(user);
  if (!seed) return null;

  const { data: inserted, error: insertErr } = await supabase
    .from("user_profiles")
    .upsert(seed, { onConflict: "user_id" })
    .select("user_id, email, nickname, look, avatar_photo, meta, companions, saved_destinations, updated_at")
    .single();

  if (insertErr) {
    throw insertErr;
  }

  if (inserted) {
    cloudProfileCache.set(uid, inserted);
    applyRowToLocalCaches(uid, inserted);
    emitProfileSync(uid, inserted);
  }
  return inserted || null;
}

/**
 * Upsert partial fields into `public.user_profiles` for the logged-in user.
 */
export async function saveCloudUserProfile(supabase, user, patch = {}) {
  if (!supabase || !user?.id || user?.isLocalAuth) return null;
  const uid = user.id;
  const base = cloudProfileCache.get(uid) || buildSeedFromLocal(user) || {
    user_id: uid,
    email: String(user.email || "").trim().toLowerCase(),
    nickname: "",
    look: {},
    avatar_photo: "",
    meta: {},
    companions: {},
    saved_destinations: [],
  };

  const nextRow = {
    user_id: uid,
    email: String(user.email || base.email || "").trim().toLowerCase(),
    nickname:
      typeof patch.nickname === "string"
        ? patch.nickname.slice(0, 40)
        : String(base.nickname || ""),
    look:
      patch.look && typeof patch.look === "object"
        ? { ...patch.look, photoDataUrl: "" }
        : base.look || {},
    avatar_photo:
      typeof patch.avatar_photo === "string"
        ? patch.avatar_photo.length < 250000
          ? patch.avatar_photo
          : ""
        : String(base.avatar_photo || ""),
    meta:
      patch.meta && typeof patch.meta === "object"
        ? sanitizeMeta(patch.meta) || {}
        : base.meta || {},
    companions:
      patch.companions && typeof patch.companions === "object"
        ? patch.companions
        : base.companions || {},
    saved_destinations: Array.isArray(patch.saved_destinations)
      ? sanitizeSavedList(patch.saved_destinations) || []
      : Array.isArray(base.saved_destinations)
        ? base.saved_destinations
        : [],
  };

  // Update in-memory cache optimistically
  cloudProfileCache.set(uid, { ...base, ...nextRow });
  emitProfileSync(uid, { ...base, ...nextRow });

  const { data, error } = await supabase
    .from("user_profiles")
    .upsert(nextRow, { onConflict: "user_id" })
    .select("user_id, email, nickname, look, avatar_photo, meta, companions, saved_destinations, updated_at")
    .single();

  if (error) {
    throw error;
  }

  if (data) {
    cloudProfileCache.set(uid, data);
    applyRowToLocalCaches(uid, data);
    emitProfileSync(uid, data);
  }
  return data || null;
}

/**
 * Subscribe to real-time updates for the user's cloud profile across devices.
 */
export function startCloudProfileRealtime(supabase, user) {
  if (!supabase || !user?.id || user?.isLocalAuth || typeof supabase.channel !== "function") {
    return () => {};
  }
  const uid = user.id;
  let active = true;
  let lastFetchMs = 0;

  const refresh = (force = false) => {
    if (!active) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const now = Date.now();
    if (!force && now - lastFetchMs < 3000) return;
    lastFetchMs = now;
    fetchCloudUserProfile(supabase, user).catch(() => {});
  };

  const channel = supabase
    .channel(`nuvyu-profile:${uid}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "user_profiles",
        filter: `user_id=eq.${uid}`,
      },
      (payload) => {
        if (!active) return;
        const row = payload?.new;
        if (row && row.user_id === uid) {
          cloudProfileCache.set(uid, row);
          applyRowToLocalCaches(uid, row);
          emitProfileSync(uid, row);
        } else {
          refresh(true);
        }
      }
    )
    .subscribe();

  const onVisible = () => {
    if (document.visibilityState === "visible") refresh(false);
  };
  const onFocus = () => refresh(false);
  const onOnline = () => refresh(true);

  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisible);
  }

  return () => {
    active = false;
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisible);
    }
    try {
      supabase.removeChannel?.(channel);
    } catch {}
  };
}
