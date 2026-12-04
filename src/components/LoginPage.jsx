import React, { useState } from "react";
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
} from "lucide-react";
import {
  listRecentLocalAccounts,
  signInLocal,
  signUpLocal,
} from "../data/accountAuth.js";
import "../styles/auth-collab.css";

export default function LoginPage({
  user,
  locale,
  supabase,
  onGoogleSignIn,
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/profile";
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState(null);

  const recentAccounts = !supabase ? listRecentLocalAccounts() : [];
  const isEmbedded = window.self !== window.top;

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
          if (res.error.code === "email_not_confirmed") {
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
                  ? "เข้าสู่ระบบไม่สำเร็จ อีเมลหรือรหัสผ่านไม่ถูกต้อง"
                  : "Could not sign in. Check your email and password.",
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
          navigate(nextPath, { replace: true });
        }
      } else {
        // Local Per-Email Account Mode (works instantly with zero backend config!)
        if (isSignUp) {
          await signUpLocal({ email, password, nickname });
        } else {
          await signInLocal({ email, password });
        }
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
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
    } finally {
      setBusy("");
    }
  }

  async function handleGoogle() {
    if (!supabase || busy) return;
    setBusy("google");
    setFeedback(null);
    try {
      await onGoogleSignIn();
    } catch {
      setFeedback({
        type: "error",
        text: isThai ? "เปิดเข้าสู่ระบบด้วย Google ไม่สำเร็จ" : "Could not start Google sign-in.",
      });
      setBusy("");
    }
  }

  return (
    <main className="nva-login-shell">
      <div className="nva-login-card">
        <div className="nva-login-top">
          <Link to="/profile" className="nva-back-link">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{isThai ? "กลับหน้าโปรไฟล์" : "Back to Profile"}</span>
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

        <div className="nva-login-brand">
          <span className="nva-login-logo" aria-hidden="true">
            <Plane size={20} />
          </span>
          <div>
            <h1>{isSignUp ? (isThai ? "สร้างบัญชี Nuvyu" : "Create Nuvyu account") : isThai ? "เข้าสู่ระบบ Nuvyu" : "Sign in to Nuvyu"}</h1>
            <p>
              {isThai
                ? "จำแผนการเดินทาง โปรไฟล์ และทริปที่แชร์ร่วมกันแยกตามอีเมลของคุณ"
                : "Keep your trip plans, traveler profile, and shared trips organized by email."}
            </p>
          </div>
        </div>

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
                id="login-password"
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
            {isEmbedded ? (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="nva-google-btn"
              >
                {isThai ? "เปิดแท็บใหม่เพื่อเข้าสู่ระบบด้วย Google" : "Open in new tab for Google Sign-in"}
              </a>
            ) : (
              <button
                type="button"
                className="nva-google-btn"
                disabled={!!busy}
                onClick={handleGoogle}
              >
                {busy === "google"
                  ? "…"
                  : isThai
                    ? "ดำเนินการต่อด้วย Google"
                    : "Continue with Google"}
              </button>
            )}
          </>
        )}

        {recentAccounts.length > 0 && !isSignUp && (
          <div className="nva-recent-box">
            <span className="nva-recent-label">
              {isThai ? "บัญชีที่เคยใช้งานบนเครื่องนี้" : "Recent accounts on this device"}
            </span>
            <div className="nva-recent-list">
              {recentAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="nva-recent-chip"
                  onClick={() => {
                    setEmail(acc.email);
                    setFeedback(null);
                  }}
                >
                  <Mail size={13} aria-hidden="true" />
                  <span>{acc.nickname ? `${acc.nickname} (${acc.email})` : acc.email}</span>
                </button>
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
    </main>
  );
}
