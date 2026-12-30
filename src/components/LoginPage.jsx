import React, { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Cloud,
  Eye,
  EyeOff,
  HardDrive,
  LogIn,
  Mail,
  Plane,
  UserPlus,
  X,
} from "lucide-react";
import {
  getRememberMePref,
  listRememberedAccounts,
  removeRememberedAccount,
  saveRememberedAccount,
  setRememberMePref,
  signInLocal,
  signUpLocal,
} from "../data/accountAuth.js";
import {
  consumeLineOAuthCallback,
  exchangeLineCodeForSession,
  getLineLoginConfig,
  startLineLogin,
} from "../data/lineAuth.js";
import { sanitizeInternalPath } from "../data/security.js";
import "../styles/auth-collab.css";

function LineLogoIcon() {
  return (
    <svg className="nva-line-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

function GoogleLogoIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.22 7.22 0 0 1 4.92 12c0-.79.14-1.56.37-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77z" />
    </svg>
  );
}

async function storeBrowserPasswordCredential(id, password, name = "") {
  try {
    if (typeof window !== "undefined" && window.PasswordCredential && navigator.credentials?.store) {
      const cred = new window.PasswordCredential({ id, password, name: name || id });
      await navigator.credentials.store(cred);
    }
  } catch {}
}

const DEFAULT_SUPABASE_URL = "https://xaelhvyxoawbibfloiue.supabase.co";

function getSupabaseBaseUrl(supabase) {
  const raw =
    supabase?.supabaseUrl ||
    import.meta.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL;
  return String(raw || "").trim().replace(/\/+$/, "");
}

function isServerUnreachableError(err) {
  if (!err) return false;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const name = String(err.name || "");
  const msg = String(err.message || "");
  const status = Number(err.status);
  if (name === "AuthRetryableFetchError" || name === "AbortError") return true;
  if (err.__isAuthError && (status === 0 || Number.isNaN(status))) return true;
  if (status >= 500) return true;
  return /failed to fetch|networkerror|load failed|network request failed|timeout|timed out|enotfound|nxdomain|econnrefused|err_name_not_resolved/i.test(
    msg
  );
}

function getServerUnreachableText(isThai) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return isThai
      ? "อุปกรณ์ของคุณออฟไลน์อยู่ กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองเข้าสู่ระบบอีกครั้ง"
      : "You appear to be offline. Please check your internet connection and try again.";
  }
  return isThai
    ? "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์บัญชีได้ในขณะนี้ (Supabase อาจถูกพักชั่วคราวหรือกำลังปลุกอยู่) กรุณารอสักครู่แล้วลองใหม่อีกครั้ง"
    : "Cannot reach the account server right now (Supabase may be temporarily paused or waking up). Please wait a moment and try again.";
}

async function verifySupabaseReachable(supabase, timeoutMs = 6000) {
  const baseUrl = getSupabaseBaseUrl(supabase);
  if (!baseUrl) return true;
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = {};
    const apiKey =
      supabase?.supabaseKey ||
      import.meta.env.VITE_SUPABASE_ANON_KEY ||
      "";
    if (apiKey) headers.apikey = apiKey;
    const res = await fetch(`${baseUrl}/auth/v1/health`, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: controller?.signal,
    });
    if (res.status >= 500) {
      const err = new Error(`Auth health HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return true;
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

export default function LoginPage({
  user,
  locale,
  supabase,
  onGoogleSignIn,
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = sanitizeInternalPath(searchParams.get("next"), "/profile");
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [rememberMe, setRememberMe] = useState(() => getRememberMePref());
  const [recentAccounts, setRecentAccounts] = useState(() => listRememberedAccounts());
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState(() => {
    if (!getRememberMePref()) return "";
    const firstEmail = listRememberedAccounts().find((a) => a.provider === "email");
    return firstEmail ? firstEmail.email : "";
  });
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [lineConfig, setLineConfig] = useState({ loaded: false, configured: false, channelId: null });
  const passwordInputRef = useRef(null);

  const isEmbedded = window.self !== window.top;

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    getLineLoginConfig().then((cfg) => {
      if (active) setLineConfig({ loaded: true, ...cfg });
    });
    return () => {
      active = false;
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || user) return;
    const cb = consumeLineOAuthCallback();
    if (!cb) return;

    if (cb.error) {
      setFeedback({
        type: "error",
        text:
          cb.error === "access_denied"
            ? isThai
              ? "ยกเลิกการเข้าสู่ระบบด้วย LINE"
              : "LINE sign-in was cancelled."
            : isThai
              ? "เข้าสู่ระบบด้วย LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
              : "LINE sign-in failed. Please try again.",
      });
      return;
    }

    let active = true;
    setBusy("line");
    setFeedback({
      type: "info",
      text: isThai ? "กำลังเข้าสู่ระบบด้วย LINE…" : "Signing in with LINE…",
    });

    exchangeLineCodeForSession({
      supabase,
      code: cb.code,
      nonce: cb.nonce,
      redirectUri: cb.redirectUri,
    })
      .then((res) => {
        if (active) {
          if (getRememberMePref() && res?.user?.email) {
            saveRememberedAccount({
              email: res.user.email,
              nickname: res.user.user_metadata?.nickname || res.user.user_metadata?.full_name || "",
              provider: "line",
            });
          }
          navigate(sanitizeInternalPath(cb.nextPath, nextPath), { replace: true });
        }
      })
      .catch(() => {
        if (active) {
          setBusy("");
          setFeedback({
            type: "error",
            text: isThai
              ? "ยืนยันตัวตนกับ LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
              : "Could not verify LINE sign-in. Please try again.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [supabase, user, isThai, navigate, nextPath]);

  if (user) {
    return <Navigate to={nextPath} replace />;
  }

  const isSignUp = mode === "signup";
  const safeRedirectUrl = () => {
    const base = (import.meta.env.BASE_URL || "/").replace(/\/?$/, "/");
    return new URL(base + "profile", window.location.origin).href;
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy("email");
    setFeedback(null);

    try {
      if (supabase) {
        const creds = { email: email.trim(), password };
        const res = isSignUp
          ? await supabase.auth.signUp({
              ...creds,
              options: {
                emailRedirectTo: safeRedirectUrl(),
                data: nickname.trim() ? { nickname: nickname.trim().slice(0, 40) } : undefined,
              },
            })
          : await supabase.auth.signInWithPassword(creds);

        if (res.error) {
          if (isServerUnreachableError(res.error)) {
            setFeedback({
              type: "error",
              text: getServerUnreachableText(isThai),
            });
          } else if (res.error.code === "email_not_confirmed") {
            setFeedback({
              type: "error",
              text: isThai
                ? "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ"
                : "Please confirm your email address before signing in.",
            });
          } else {
            setFeedback({
              type: "error",
              text: isSignUp
                ? isThai
                  ? "สมัครบัญชีไม่สำเร็จ ตรวจสอบอีเมลและรหัสผ่านแล้วลองอีกครั้ง"
                  : "Could not create account. Check your details and try again."
                : isThai
                  ? "เข้าสู่ระบบไม่สำเร็จ อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากเคยเข้าด้วย Google มาก่อน ให้เข้าด้วย Google แล้วตั้งรหัสผ่านที่หน้าโปรไฟล์ หรือกดตั้งรหัสผ่านด้านล่าง)"
                  : "Could not sign in. If you previously signed in with Google, continue with Google and set a password in Profile, or reset your password below.",
            });
          }
        } else if (isSignUp && !res.data.session) {
          setPassword("");
          setFeedback({
            type: "info",
            text: isThai
              ? "ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กรุณาเปิดลิงก์แล้วย้อนกลับมาเข้าสู่ระบบ"
              : "Confirmation email sent. Open the link in your inbox, then sign in.",
          });
        } else {
          if (rememberMe) {
            saveRememberedAccount({
              email: creds.email,
              nickname: res.data?.user?.user_metadata?.nickname || nickname.trim(),
              provider: "email",
            });
            await storeBrowserPasswordCredential(creds.email, creds.password, nickname.trim());
          }
          navigate(nextPath, { replace: true });
        }
      } else {
        // Local Per-Email Account Mode (works instantly with zero backend config!)
        if (isSignUp) {
          await signUpLocal({ email, password, nickname });
        } else {
          await signInLocal({ email, password });
        }
        if (rememberMe) {
          saveRememberedAccount({ email: email.trim(), nickname: nickname.trim(), provider: "email" });
          await storeBrowserPasswordCredential(email.trim(), password, nickname.trim());
        }
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      if (isServerUnreachableError(err)) {
        setFeedback({
          type: "error",
          text: getServerUnreachableText(isThai),
        });
      } else {
        const code = err?.code;
        const msgMap = {
          invalid_email: isThai ? "รูปแบบอีเมลไม่ถูกต้อง" : "Please enter a valid email address.",
          weak_password: isThai
            ? "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"
            : "Password must be at least 6 characters.",
          email_exists: isThai
            ? "อีเมลนี้สมัครไว้แล้ว ลองสลับไปแท็บเข้าสู่ระบบ"
            : "This email is already registered. Switch to Sign in.",
          account_not_found: isThai
            ? "ยังไม่พบบัญชีอีเมลนี้ กดแท็บ 'สมัครสมาชิก' เพื่อสร้างบัญชีใหม่ได้เลย"
            : "No account found for this email yet. Switch to Create account.",
          wrong_password: isThai ? "รหัสผ่านไม่ถูกต้อง ลองใหม่อีกครั้ง" : "Incorrect password. Please try again.",
        };
        setFeedback({
          type: "error",
          text:
            msgMap[code] ||
            (isThai
              ? "ดำเนินการไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน"
              : "Could not complete sign-in. Please check your email and password."),
        });
      }
    } finally {
      setBusy("");
    }
  }

  async function handleResetPassword() {
    if (!supabase || busy) return;
    const target = email.trim();
    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setFeedback({
        type: "error",
        text: isThai
          ? "กรุณากรอกอีเมลด้านบนก่อน แล้วกดตั้ง/รีเซ็ตรหัสผ่านอีกครั้ง"
          : "Enter your email above first, then click reset/set password.",
      });
      return;
    }
    setBusy("reset");
    setFeedback(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${safeRedirectUrl()}#account-security`,
      });
      if (error) throw error;
      setFeedback({
        type: "info",
        text: isThai
          ? `ส่งลิงก์ตั้ง/รีเซ็ตรหัสผ่านไปที่ ${target} แล้ว เปิดลิงก์ในอีเมลเพื่อตั้งรหัสผ่านให้บัญชีเดียวกันได้ทันที`
          : `Password link sent to ${target}. Open it to set a password for your synced account.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: isServerUnreachableError(err)
          ? getServerUnreachableText(isThai)
          : isThai
            ? "ส่งอีเมลตั้งรหัสผ่านไม่สำเร็จ กรุณารอสักครู่แล้วลองใหม่ หรือเข้าสู่ระบบด้วย Google แล้วตั้งรหัสผ่านในหน้าโปรไฟล์"
            : "Could not send password email right now. You can also sign in with Google and set a password in Profile.",
      });
    } finally {
      setBusy("");
    }
  }

  async function handleGoogle() {
    if (!supabase || busy) return;
    setBusy("google");
    setFeedback(null);
    try {
      if (nextPath && nextPath.startsWith("/") && nextPath !== "/profile" && nextPath !== "/login") {
        try {
          window.localStorage.setItem("nuvyu.auth.next", nextPath);
        } catch {}
      }
      await verifySupabaseReachable(supabase);
      await onGoogleSignIn();
    } catch (err) {
      setFeedback({
        type: "error",
        text: isServerUnreachableError(err)
          ? getServerUnreachableText(isThai)
          : isThai
            ? "เปิดเข้าสู่ระบบด้วย Google ไม่สำเร็จ"
            : "Could not start Google sign-in.",
      });
      setBusy("");
    }
  }

  async function handleLine() {
    if (!supabase || busy) return;
    setBusy("line");
    setFeedback(null);
    try {
      if (nextPath && nextPath.startsWith("/") && nextPath !== "/profile" && nextPath !== "/login") {
        try {
          window.localStorage.setItem("nuvyu.auth.next", nextPath);
        } catch {}
      }
      let cfg = lineConfig;
      if (!cfg.loaded || !cfg.channelId || cfg.networkError) {
        cfg = { loaded: true, ...(await getLineLoginConfig()) };
        setLineConfig(cfg);
      }
      if (cfg.networkError) {
        setFeedback({
          type: "error",
          text: getServerUnreachableText(isThai),
        });
        setBusy("");
        return;
      }
      if (!cfg.configured || !cfg.channelId) {
        setFeedback({
          type: "info",
          text: isThai
            ? "ระบบเข้าสู่ระบบด้วย LINE พร้อมแล้ว กรุณาตั้งค่า LINE Login Channel ID และ Channel Secret บน Supabase ก่อนใช้งาน"
            : "LINE Login is ready. Please configure LINE_LOGIN_CHANNEL_ID and LINE_LOGIN_CHANNEL_SECRET on Supabase to enable it.",
        });
        setBusy("");
        return;
      }
      startLineLogin({ channelId: cfg.channelId, nextPath });
    } catch (err) {
      setFeedback({
        type: "error",
        text: isServerUnreachableError(err)
          ? getServerUnreachableText(isThai)
          : isThai
            ? "เปิดเข้าสู่ระบบด้วย LINE ไม่สำเร็จ"
            : "Could not start LINE sign-in.",
      });
      setBusy("");
    }
  }

  return (
    <main className="nva-login-shell">
      <div className="nva-login-card">
        <div className="nva-login-hero">
          <div className="nva-login-top">
            <Link to="/" className="nva-back-link">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{isThai ? "กลับหน้าหลัก" : "Back to Home"}</span>
            </Link>

            <span className={`nva-mode-pill ${supabase ? "is-cloud" : ""}`}>
              {supabase ? <Cloud size={13} aria-hidden="true" /> : <HardDrive size={13} aria-hidden="true" />}
              {supabase
                ? isThai
                  ? "ซิงก์บนคลาวด์"
                  : "Cloud Sync"
                : isThai
                  ? "แยกแผนตามอีเมล"
                  : "Per-Email Space"}
            </span>
          </div>

          <div className="nva-login-kicker">
            <i aria-hidden="true" />
            <span>NUVYU · TRAVEL CLUB</span>
          </div>

          <div className="nva-login-brand">
            <div>
              <h1>
                {isSignUp
                  ? isThai
                    ? "สร้างบัญชี Nuvyu"
                    : "Create Nuvyu account"
                  : isThai
                    ? "เข้าสู่ระบบ Nuvyu"
                    : "Sign in to Nuvyu"}
                <span className="nv-coral-dot">.</span>
              </h1>
              <p>
                {isThai
                  ? "จำแผนการเดินทาง โปรไฟล์ และทริปที่แชร์ร่วมกันแยกตามอีเมลของคุณ"
                  : "Keep your trip plans, traveler profile, and shared trips organized by email."}
              </p>
            </div>
          </div>
        </div>

        <div className="nva-login-body">
          {nextPath.startsWith("/shared") && nextPath.includes("live=") && (
            <div
              className="nva-feedback is-info"
              role="status"
              style={{ marginBottom: 14 }}
            >
              {isThai
                ? "กำลังเชื่อมบัญชีเข้าทริปจากกลุ่ม LINE — เมื่อเข้าสู่ระบบด้วย LINE, Google หรืออีเมล ระบบจะเพิ่มคุณเป็นสมาชิกทริปนี้และซิงก์แผนเที่ยวร่วมกันทันที"
                : "Joining a LINE group trip — once signed in with LINE, Google, or email, you will automatically become a live synced member of this trip."}
            </div>
          )}

          <div className="nva-auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            id="auth-tab-signin"
            aria-selected={!isSignUp}
            className={`nva-auth-tab ${!isSignUp ? "is-active" : ""}`}
            onClick={() => {
              setMode("signin");
              setFeedback(null);
            }}
          >
            {isThai ? "เข้าสู่ระบบ" : "Sign in"}
          </button>
          <button
            type="button"
            role="tab"
            id="auth-tab-signup"
            aria-selected={isSignUp}
            className={`nva-auth-tab ${isSignUp ? "is-active" : ""}`}
            onClick={() => {
              setMode("signup");
              setFeedback(null);
            }}
          >
            {isThai ? "สมัครสมาชิก" : "Create account"}
          </button>
        </div>

        <form className="nva-login-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <div className="nva-field">
              <label htmlFor="login-nickname">
                {isThai ? "ชื่อเล่น (ไม่บังคับ)" : "Nickname (optional)"}
              </label>
              <input
                id="login-nickname"
                className="nva-input"
                type="text"
                maxLength={40}
                autoComplete="nickname"
                placeholder={isThai ? "เช่น Sarut, มิ้นท์" : "e.g. Alex, Mint"}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                disabled={!!busy}
              />
            </div>
          )}

          <div className="nva-field">
            <label htmlFor="login-email">{isThai ? "อีเมล" : "Email address"}</label>
            <input
              id="login-email"
              name="email"
              className="nva-input"
              type="email"
              autoComplete={isSignUp ? "email" : "username"}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!!busy}
              required
            />
          </div>

          <div className="nva-field">
            <label htmlFor="login-password">{isThai ? "รหัสผ่าน" : "Password"}</label>
            <div className="nva-input-wrap">
              <input
                ref={passwordInputRef}
                id="login-password"
                name="password"
                className="nva-input has-toggle"
                type={showPassword ? "text" : "password"}
                minLength={isSignUp ? 6 : undefined}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                placeholder={isSignUp ? (isThai ? "อย่างน้อย 6 ตัวอักษร" : "At least 6 characters") : "••••••••"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!!busy}
                required
              />
              <button
                type="button"
                className="nva-eye-btn"
                aria-label={
                  showPassword
                    ? isThai
                      ? "ซ่อนรหัสผ่าน"
                      : "Hide password"
                    : isThai
                      ? "แสดงรหัสผ่าน"
                      : "Show password"
                }
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 6,
              }}
            >
              <label
                htmlFor="login-remember-me"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12.5,
                  color: "#435652",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <input
                  id="login-remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setRememberMe(next);
                    setRememberMePref(next);
                  }}
                  style={{ width: 15, height: 15, accentColor: "#f37549", cursor: "pointer" }}
                />
                <span>
                  {isThai
                    ? "จำบัญชีและช่วยกรอกรหัสผ่านในเบราว์เซอร์นี้"
                    : "Remember account & autofill in this browser"}
                </span>
              </label>

              {supabase && !isSignUp && (
                <button
                  type="button"
                  id="login-reset-pw-btn"
                  disabled={!!busy}
                  onClick={handleResetPassword}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#2b5264",
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  {busy === "reset"
                    ? isThai
                      ? "กำลังส่งลิงก์…"
                      : "Sending link…"
                    : isThai
                      ? "ลืมรหัสผ่าน / ตั้งรหัสผ่านให้บัญชี Google"
                      : "Forgot or set password"}
                </button>
              )}
            </div>
          </div>

          {feedback && (
            <div
              className={`nva-feedback ${feedback.type === "error" ? "is-error" : "is-info"}`}
              role={feedback.type === "error" ? "alert" : "status"}
            >
              {feedback.text}
            </div>
          )}

          <button type="submit" id="login-submit-btn" className="nva-submit-btn" disabled={!!busy}>
            {isSignUp ? <UserPlus size={17} aria-hidden="true" /> : <LogIn size={17} aria-hidden="true" />}
            <span>
              {busy === "email"
                ? isThai
                  ? "กำลังดำเนินการ…"
                  : "Working…"
                : isSignUp
                  ? isThai
                    ? "สมัครและเข้าใช้งาน"
                    : "Create account & continue"
                  : isThai
                    ? "เข้าสู่ระบบด้วยอีเมล"
                    : "Sign in with email"}
            </span>
          </button>
        </form>

        {supabase && (
          <>
            <div className="nva-divider">{isThai ? "หรือ" : "or"}</div>
            <div className="nva-oauth-stack">
              {isEmbedded ? (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nva-line-btn"
                >
                  <LineLogoIcon />
                  <span>
                    {isThai ? "เปิดแท็บใหม่เพื่อเข้าสู่ระบบด้วย LINE" : "Open in new tab for LINE Sign-in"}
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  id="login-line-btn"
                  className="nva-line-btn"
                  disabled={!!busy}
                  onClick={handleLine}
                >
                  <LineLogoIcon />
                  <span>
                    {busy === "line"
                      ? isThai
                        ? "กำลังเชื่อมต่อ LINE…"
                        : "Connecting LINE…"
                      : isThai
                        ? "ดำเนินการต่อด้วย LINE"
                        : "Continue with LINE"}
                  </span>
                </button>
              )}

              {isEmbedded ? (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nva-google-btn"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}
                >
                  <GoogleLogoIcon />
                  <span>
                    {isThai ? "เปิดแท็บใหม่เพื่อเข้าสู่ระบบด้วย Google" : "Open in new tab for Google Sign-in"}
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  id="login-google-btn"
                  className="nva-google-btn"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 }}
                  disabled={!!busy}
                  onClick={handleGoogle}
                >
                  <GoogleLogoIcon />
                  <span>
                    {busy === "google"
                      ? "…"
                      : isThai
                        ? "ดำเนินการต่อด้วย Google"
                        : "Continue with Google"}
                  </span>
                </button>
              )}
            </div>
          </>
        )}

        {recentAccounts.length > 0 && !isSignUp && (
          <div className="nva-recent-box" id="login-remembered-accounts">
            <span className="nva-recent-label">
              {isThai ? "บัญชีที่เคยเข้าสู่ระบบบนเบราว์เซอร์นี้" : "Recent accounts in this browser"}
            </span>
            <div className="nva-recent-list">
              {recentAccounts.map((acc) => (
                <div
                  key={acc.email}
                  style={{ display: "inline-flex", alignItems: "center", gap: 2 }}
                >
                  <button
                    type="button"
                    className="nva-recent-chip"
                    onClick={() => {
                      setFeedback(null);
                      if (acc.provider === "google" && supabase) {
                        handleGoogle();
                        return;
                      }
                      if (acc.provider === "line" && supabase) {
                        handleLine();
                        return;
                      }
                      setEmail(acc.email);
                      setTimeout(() => passwordInputRef.current?.focus(), 40);
                    }}
                  >
                    <Mail size={13} aria-hidden="true" />
                    <span>
                      {acc.nickname ? `${acc.nickname} (${acc.email})` : acc.email}
                      {acc.provider === "google" ? " · Google" : acc.provider === "line" ? " · LINE" : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={isThai ? `ลบบัญชี ${acc.email} ออกจากรายการจำ` : `Forget ${acc.email}`}
                    onClick={() => {
                      removeRememberedAccount(acc.email);
                      setRecentAccounts(listRememberedAccounts());
                    }}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "#7a8984",
                      cursor: "pointer",
                      padding: 4,
                      display: "inline-flex",
                      alignItems: "center",
                    }}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

          <p className="nva-footnote">
            {supabase
              ? isThai
                ? "ข้อมูลแผนการเดินทางของคุณจะซิงก์กับบัญชีคลาวด์โดยอัตโนมัติ"
                : "Your trip plans sync automatically across devices with your cloud account."
              : isThai
                ? "ข้อมูลทริป โปรไฟล์ และรายการแชร์จะถูกบันทึกแยกตามอีเมลบนเบราว์เซอร์นี้ และแชร์ลิงก์ข้ามเครื่องให้เพื่อนได้ทันที"
                : "Trips, profile, and collaborator settings are saved per email in this browser, and share links work across any device."}
          </p>
        </div>
      </div>
    </main>
  );
}
