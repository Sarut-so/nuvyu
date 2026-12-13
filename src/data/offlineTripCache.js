import { getAppStorage } from "./safeStorage.js";

const SNAPSHOT_PREFIX = "nuvyu.cloud-snapshot.v1:";
const OFFLINE_USER_KEY = "nuvyu.offline-user.v1";

function snapshotKey(ownerId) {
  return `${SNAPSHOT_PREFIX}${String(ownerId || "default").trim()}`;
}

export function saveCloudTripSnapshot(ownerId, rows) {
  if (!ownerId || !Array.isArray(rows)) return;
  try {
    const st = getAppStorage();
    st.setItem(
      snapshotKey(ownerId),
      JSON.stringify({
        updatedAt: new Date().toISOString(),
        rows,
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCloudTripSnapshot(ownerId) {
  if (!ownerId) return null;
  try {
    const raw = getAppStorage().getItem(snapshotKey(ownerId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.rows)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearCloudTripSnapshot(ownerId) {
  if (!ownerId) return;
  try {
    getAppStorage().removeItem(snapshotKey(ownerId));
  } catch {}
}

export function saveOfflineCloudUser(user) {
  if (!user || !user.id) return;
  try {
    getAppStorage().setItem(
      OFFLINE_USER_KEY,
      JSON.stringify({
        id: user.id,
        email: user.email || "",
        user_metadata: user.user_metadata || {},
        app_metadata: user.app_metadata || {},
        cachedAt: new Date().toISOString(),
      })
    );
  } catch {}
}

export function loadOfflineCloudUser() {
  try {
    const raw = getAppStorage().getItem(OFFLINE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

export function clearOfflineCloudUser() {
  try {
    getAppStorage().removeItem(OFFLINE_USER_KEY);
  } catch {}
}
