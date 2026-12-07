import { getAppStorage } from "./safeStorage.js";
import { getEmailTripsKey, isValidEmail, normalizeEmail } from "./accountAuth.js";

const SHARE_REGISTRY_KEY = "nuvyu.shared.registry.v1";
const shareListeners = new Set();

function emitShareChange() {
  shareListeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

export function subscribeShareRegistry(listener) {
  shareListeners.add(listener);
  return () => shareListeners.delete(listener);
}

function readRegistry() {
  try {
    const raw = getAppStorage().getItem(SHARE_REGISTRY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeRegistry(reg) {
  getAppStorage().setItem(SHARE_REGISTRY_KEY, JSON.stringify(reg));
  emitShareChange();
}

function stripHeavyFieldsForShare(trip) {
  const copy = JSON.parse(JSON.stringify(trip));
  // Keep lightweight references; drop raw document blobs metadata if very large
  if (Array.isArray(copy.documents) && copy.documents.length > 0) {
    copy.documents = [];
  }
  return copy;
}

// ── Supabase Cloud Share Cache (backed by public.trip_members) ──────────────
let cloudShareCache = null;

export function clearCloudShareCache() {
  if (cloudShareCache !== null) {
    cloudShareCache = null;
    emitShareChange();
  }
}

export function setCloudShareFromRows(rows = []) {
  const next = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || !row.trip_id) continue;
    const tid = String(row.trip_id);
    if (!next[tid]) {
      next[tid] = {
        tripId: tid,
        ownerId: row.owner_id || "",
        ownerEmail: normalizeEmail(row.owner_email || ""),
        ownerName: String(row.owner_name || row.owner_email || "").trim(),
        linkPermission: "editor",
        members: [],
        isCloud: true,
        updatedAt: row.created_at || new Date().toISOString(),
      };
    }
    const memberEmail = normalizeEmail(row.member_email || "");
    if (memberEmail && !next[tid].members.some((m) => normalizeEmail(m.email) === memberEmail)) {
      next[tid].members.push({
        email: memberEmail,
        role: row.role === "viewer" ? "viewer" : "editor",
        addedAt: row.created_at || new Date().toISOString(),
      });
    }
  }
  cloudShareCache = next;
  emitShareChange();
  return next;
}

export async function fetchCloudTripMembers(supabase) {
  if (!supabase) return {};
  const { data, error } = await supabase
    .from("trip_members")
    .select("owner_id, trip_id, member_email, role, owner_email, owner_name, created_at")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return setCloudShareFromRows(data || []);
}

export async function upsertCloudCollaborator({
  supabase,
  trip,
  user,
  ownerName = "",
  memberEmail,
  role = "editor",
}) {
  if (!supabase || !user?.id) {
    throw Object.assign(new Error("Cloud sync unavailable"), { code: "cloud_unavailable" });
  }
  const normMember = normalizeEmail(memberEmail);
  const normOwner = normalizeEmail(user.email || "");
  if (!isValidEmail(normMember)) {
    throw Object.assign(new Error("Invalid collaborator email"), { code: "invalid_email" });
  }
  if (normOwner && normMember === normOwner) {
    throw Object.assign(new Error("Cannot invite yourself"), { code: "self_invite" });
  }

  const row = {
    owner_id: user.id,
    trip_id: trip.id,
    member_email: normMember,
    role: role === "viewer" ? "viewer" : "editor",
    owner_email: normOwner,
    owner_name: String(ownerName || normOwner || "Nuvyu Traveler").trim().slice(0, 80),
    invited_by: user.id,
  };

  const { error } = await supabase
    .from("trip_members")
    .upsert(row, { onConflict: "owner_id,trip_id,member_email" });
  if (error) throw error;

  const updated = await fetchCloudTripMembers(supabase);
  return updated[trip.id] || null;
}

export async function removeCloudCollaborator({
  supabase,
  tripId,
  ownerId,
  memberEmail,
}) {
  if (!supabase) {
    throw Object.assign(new Error("Cloud sync unavailable"), { code: "cloud_unavailable" });
  }
  const normMember = normalizeEmail(memberEmail);
  let query = supabase
    .from("trip_members")
    .delete()
    .eq("trip_id", tripId)
    .eq("member_email", normMember);
  if (ownerId) {
    query = query.eq("owner_id", ownerId);
  }
  const { error } = await query;
  if (error) throw error;

  const updated = await fetchCloudTripMembers(supabase);
  return updated[tripId] || null;
}

/**
 * Get sharing record for a given tripId.
 */
export function getTripShareRecord(tripId) {
  if (!tripId) return null;
  if (cloudShareCache && cloudShareCache[tripId]) {
    return cloudShareCache[tripId];
  }
  const reg = readRegistry();
  return reg[tripId] || null;
}

/**
 * Determine the current user's role on a trip:
 * 'owner' | 'editor' | 'viewer'
 */
export function getUserTripRole(tripId, userEmail) {
  const rec = getTripShareRecord(tripId);
  if (!rec) return "owner";
  const norm = normalizeEmail(userEmail);
  if (!norm) return "owner";
  if (rec.ownerEmail && normalizeEmail(rec.ownerEmail) === norm) return "owner";
  const member = (rec.members || []).find((m) => normalizeEmail(m.email) === norm);
  return member ? member.role : "owner";
}

/**
 * Invite or update a collaborator by email on a trip.
 */
export function upsertTripCollaborator({
  trip,
  ownerEmail,
  ownerName = "",
  memberEmail,
  role = "editor",
}) {
  const normMember = normalizeEmail(memberEmail);
  const normOwner = normalizeEmail(ownerEmail);
  if (!isValidEmail(normMember)) {
    throw Object.assign(new Error("Invalid collaborator email"), { code: "invalid_email" });
  }
  if (normOwner && normMember === normOwner) {
    throw Object.assign(new Error("Cannot invite yourself"), { code: "self_invite" });
  }

  const reg = readRegistry();
  const existing = reg[trip.id] || {
    tripId: trip.id,
    ownerEmail: normOwner || "guest@local",
    ownerName: ownerName || normOwner || "Nuvyu Traveler",
    linkPermission: "editor",
    members: [],
    payload: stripHeavyFieldsForShare(trip),
    updatedAt: new Date().toISOString(),
  };

  const nextMembers = (existing.members || []).filter(
    (m) => normalizeEmail(m.email) !== normMember
  );
  nextMembers.push({
    email: normMember,
    role: role === "viewer" ? "viewer" : "editor",
    addedAt: new Date().toISOString(),
  });

  reg[trip.id] = {
    ...existing,
    ownerEmail: existing.ownerEmail || normOwner || "guest@local",
    ownerName: ownerName || existing.ownerName,
    members: nextMembers,
    payload: stripHeavyFieldsForShare(trip),
    updatedAt: new Date().toISOString(),
  };

  writeRegistry(reg);
  return reg[trip.id];
}

/**
 * Remove a collaborator email from a shared trip (or leave a shared trip).
 */
export function removeTripCollaborator(tripId, memberEmail) {
  const normMember = normalizeEmail(memberEmail);
  const reg = readRegistry();
  const rec = reg[tripId];
  if (!rec) return null;

  rec.members = (rec.members || []).filter((m) => normalizeEmail(m.email) !== normMember);
  rec.updatedAt = new Date().toISOString();
  reg[tripId] = rec;
  writeRegistry(reg);
  return rec;
}

/**
 * Update default link permission ('editor' | 'viewer') and refresh canonical payload.
 */
export function updateTripLinkSettings({ trip, ownerEmail, ownerName = "", linkPermission }) {
  const normOwner = normalizeEmail(ownerEmail);
  const reg = readRegistry();
  const existing = reg[trip.id] || {
    tripId: trip.id,
    ownerEmail: normOwner || "guest@local",
    ownerName: ownerName || normOwner || "Nuvyu Traveler",
    members: [],
  };

  reg[trip.id] = {
    ...existing,
    ownerEmail: existing.ownerEmail || normOwner || "guest@local",
    ownerName: ownerName || existing.ownerName,
    linkPermission: linkPermission === "viewer" ? "viewer" : "editor",
    payload: stripHeavyFieldsForShare(trip),
    updatedAt: new Date().toISOString(),
  };

  writeRegistry(reg);
  return reg[trip.id];
}

/**
 * Sync updated trip payload across owner's account store & shared registry
 * whenever either Owner or an Editor edits a shared trip.
 */
export function syncSharedTripPayload(trip) {
  if (!trip?.id) return;
  const reg = readRegistry();
  const rec = reg[trip.id];
  if (!rec) return;

  rec.payload = stripHeavyFieldsForShare(trip);
  rec.updatedAt = new Date().toISOString();
  reg[trip.id] = rec;
  getAppStorage().setItem(SHARE_REGISTRY_KEY, JSON.stringify(reg));

  // Also keep owner's per-email trip list synchronized if owner uses local email account
  const ownerNorm = normalizeEmail(rec.ownerEmail);
  if (ownerNorm && ownerNorm !== "guest@local") {
    try {
      const ownerKey = getEmailTripsKey(ownerNorm);
      const raw = getAppStorage().getItem(ownerKey);
      if (raw) {
        const ownerTrips = JSON.parse(raw);
        if (Array.isArray(ownerTrips) && ownerTrips.some((t) => t.id === trip.id)) {
          const updated = ownerTrips.map((t) => (t.id === trip.id ? trip : t));
          getAppStorage().setItem(ownerKey, JSON.stringify(updated));
        }
      }
    } catch {}
  }

  emitShareChange();
}

/**
 * Clean up share record if owner deletes the trip.
 */
export function deleteTripShareRecord(tripId) {
  const reg = readRegistry();
  if (!reg[tripId]) return;
  delete reg[tripId];
  writeRegistry(reg);
}

/**
 * Return all shared trips where userEmail is listed as a collaborator (not owner).
 */
export function getTripsSharedWithEmail(userEmail) {
  const norm = normalizeEmail(userEmail);
  if (!norm) return [];
  const reg = readRegistry();
  const results = [];
  for (const rec of Object.values(reg)) {
    if (!rec || !rec.payload) continue;
    if (normalizeEmail(rec.ownerEmail) === norm) continue;
    const member = (rec.members || []).find((m) => normalizeEmail(m.email) === norm);
    if (member) {
      results.push({
        trip: rec.payload,
        role: member.role,
        ownerEmail: rec.ownerEmail,
        ownerName: rec.ownerName,
        membersCount: (rec.members || []).length + 1,
      });
    }
  }
  return results;
}

// ── Cross-Device Shareable Trip Link Codec (deflate-raw + base64url) ─────────

function bytesToBase64Url(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(b64) {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressDeflateRaw(str) {
  const rawBytes = new TextEncoder().encode(str);
  if (typeof CompressionStream === "undefined") {
    return "u." + bytesToBase64Url(rawBytes);
  }
  const stream = new Blob([rawBytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return "z." + bytesToBase64Url(compressed);
}

async function decompressDeflateRaw(rawToken) {
  const token = typeof rawToken === "string" ? rawToken.trim().replace(/\s+/g, "") : "";
  if (!token) throw new Error("Empty share token");
  if (token.startsWith("u.")) {
    const bytes = base64UrlToBytes(token.slice(2));
    return new TextDecoder().decode(bytes);
  }
  const payload = token.startsWith("z.") ? token.slice(2) : token;
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Browser does not support compressed share links");
  }
  const bytes = base64UrlToBytes(payload);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const decompressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return new TextDecoder().decode(decompressed);
}

export async function encodeTripShareToken({
  trip,
  ownerEmail = "",
  ownerName = "",
  permission = "editor",
}) {
  const envelope = {
    v: 1,
    p: permission === "viewer" ? "viewer" : "editor",
    e: normalizeEmail(ownerEmail),
    n: String(ownerName || "").trim().slice(0, 60),
    s: new Date().toISOString().slice(0, 10),
    t: stripHeavyFieldsForShare(trip),
  };
  return compressDeflateRaw(JSON.stringify(envelope));
}

export async function decodeTripShareToken(token) {
  const jsonText = await decompressDeflateRaw(token);
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.v !== 1 || !parsed.t || !parsed.t.id || !parsed.t.name) {
    throw new Error("Invalid shared trip payload");
  }
  return {
    trip: parsed.t,
    permission: parsed.p === "viewer" ? "viewer" : "editor",
    sharedByEmail: parsed.e || "",
    sharedByName: parsed.n || parsed.e || "Nuvyu Traveler",
    sharedAt: parsed.s || "",
  };
}

export function buildTripShareUrl(token) {
  const base = (import.meta.env?.BASE_URL || "/").replace(/\/?$/, "/");
  const encoded = encodeURIComponent(token);
  if (encoded.length > 3500) {
    return `${window.location.origin}${base}shared#t=${encoded}`;
  }
  return `${window.location.origin}${base}shared?t=${encoded}`;
}
