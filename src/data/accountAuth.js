import { getAppStorage } from "./safeStorage.js";

const ACCOUNTS_KEY = "nuvyu.accounts.v1";
const SESSION_KEY = "nuvyu.session.v1";

const listeners = new Set();

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function emailToUserId(email) {
  return `email:${normalizeEmail(email)}`;
}

export function getEmailTripsKey(email) {
  return `nuvyu.trips.account.${normalizeEmail(email)}`;
}

async function hashPassword(password, salt) {
  const input = `${salt}::${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Fallback deterministic hash for non-secure contexts
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv:${(hash >>> 0).toString(16)}`;
}

function readAccountsMap() {
  try {
    const raw = getAppStorage().getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeAccountsMap(map) {
  getAppStorage().setItem(ACCOUNTS_KEY, JSON.stringify(map));
}

function buildUserObject(record) {
  if (!record || !record.email) return null;
  return {
    id: record.id || emailToUserId(record.email),
    email: record.email,
    isLocalAuth: true,
    user_metadata: {
      nickname: record.nickname || "",
      nuvyu_traveler: record.look || undefined,
    },
  };
}

function emitAuthChange() {
  const user = getLocalSession();
  listeners.forEach((fn) => {
    try {
      fn(user);
    } catch {}
  });
}

export function subscribeLocalAuth(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLocalSession() {
  try {
    const email = normalizeEmail(getAppStorage().getItem(SESSION_KEY) || "");
    if (!email) return null;
    const accounts = readAccountsMap();
    const rec = accounts[email];
    if (!rec) return null;
    return buildUserObject(rec);
  } catch {
    return null;
  }
}

export function listRecentLocalAccounts() {
  const accounts = readAccountsMap();
  return Object.values(accounts)
    .filter((rec) => rec && rec.email)
    .sort((a, b) => String(b.lastLoginAt || "").localeCompare(String(a.lastLoginAt || "")))
    .map((rec) => ({
      email: rec.email,
      nickname: rec.nickname || "",
      lastLoginAt: rec.lastLoginAt || rec.createdAt || "",
    }));
}

export async function signUpLocal({ email, password, nickname = "" }) {
  const norm = normalizeEmail(email);
  if (!isValidEmail(norm)) {
    throw Object.assign(new Error("Invalid email"), { code: "invalid_email" });
  }
  if (!password || password.length < 6) {
    throw Object.assign(new Error("Password too short"), { code: "weak_password" });
  }

  const accounts = readAccountsMap();
  if (accounts[norm]) {
    throw Object.assign(new Error("Email already registered"), { code: "email_exists" });
  }

  const salt = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const passwordHash = await hashPassword(password, salt);
  const now = new Date().toISOString();

  const record = {
    id: emailToUserId(norm),
    email: norm,
    salt,
    passwordHash,
    nickname: String(nickname || "").trim().slice(0, 40),
    look: null,
    createdAt: now,
    lastLoginAt: now,
  };

  accounts[norm] = record;
  writeAccountsMap(accounts);
  getAppStorage().setItem(SESSION_KEY, norm);
  emitAuthChange();
  return buildUserObject(record);
}

export async function signInLocal({ email, password }) {
  const norm = normalizeEmail(email);
  if (!isValidEmail(norm) || !password) {
    throw Object.assign(new Error("Invalid credentials"), { code: "invalid_credentials" });
  }

  const accounts = readAccountsMap();
  const record = accounts[norm];
  if (!record) {
    throw Object.assign(new Error("Account not found"), { code: "account_not_found" });
  }

  const candidateHash = await hashPassword(password, record.salt);
  if (candidateHash !== record.passwordHash) {
    throw Object.assign(new Error("Wrong password"), { code: "wrong_password" });
  }

  record.lastLoginAt = new Date().toISOString();
  accounts[norm] = record;
  writeAccountsMap(accounts);
  getAppStorage().setItem(SESSION_KEY, norm);
  emitAuthChange();
  return buildUserObject(record);
}

export function signOutLocal() {
  try {
    getAppStorage().removeItem(SESSION_KEY);
  } catch {}
  emitAuthChange();
}

export function updateLocalUserMetadata({ nickname, nuvyu_traveler }) {
  const current = getLocalSession();
  if (!current) throw new Error("Not signed in");
  const norm = normalizeEmail(current.email);
  const accounts = readAccountsMap();
  const record = accounts[norm];
  if (!record) throw new Error("Account missing");

  if (typeof nickname === "string") {
    record.nickname = nickname.trim().slice(0, 40);
  }
  if (nuvyu_traveler && typeof nuvyu_traveler === "object") {
    record.look = nuvyu_traveler;
  }
  accounts[norm] = record;
  writeAccountsMap(accounts);
  emitAuthChange();
  return buildUserObject(record);
}
