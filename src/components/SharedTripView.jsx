import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Edit3,
  Eye,
  LogIn,
  Plus,
  Users,
} from "lucide-react";
import {
  decodeTripShareToken,
  getTripShareRecord,
  upsertTripCollaborator,
} from "../data/tripSharing.js";

export default function SharedTripView({
  user,
  locale,
  trips,
  saveTrip,
  TripReadOnlyProvider,
  TripDetailComponent,
}) {
  const isThai = locale === "th";
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const hashParams = new URLSearchParams(
    location.hash && location.hash.startsWith("#") ? location.hash.slice(1) : ""
  );
  const rawToken = searchParams.get("t") || hashParams.get("t") || "";
  const token = rawToken.trim().replace(/\s+/g, "");
  const liveId = (searchParams.get("live") || hashParams.get("live") || "").trim();
  const liveSig = (searchParams.get("sig") || hashParams.get("sig") || "").trim();

  const [state, setState] = useState({ status: "loading", data: null, error: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const returnPath = `${location.pathname}${location.search}${location.hash}`;

  // Ensure signing in from ANY button (banner, top navbar, or profile) returns to this shared trip
  useEffect(() => {
    if (!user && state.status === "ready" && returnPath.startsWith("/shared")) {
      try {
        window.localStorage.setItem("nuvyu.auth.next", returnPath);
      } catch {}
    }
  }, [user, state.status, returnPath]);

  useEffect(() => {
    let active = true;

    if (liveId && liveSig) {
      const supaUrl = (import.meta.env.VITE_SUPABASE_URL || "https://xaelhvyxoawbibfloiue.supabase.co")
        .trim()
        .replace(/\/+$/, "");
      const endpoint = `${supaUrl}/functions/v1/line-webhook?action=live-trip&id=${encodeURIComponent(liveId)}&sig=${encodeURIComponent(liveSig)}`;
      setState({ status: "loading", data: null, error: "" });
      fetch(endpoint, { headers: { Accept: "application/json" } })
        .then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (!res.ok || !json?.ok || !json?.trip) {
            throw new Error(json?.error || "Live trip unavailable");
          }
          return {
            trip: json.trip,
            permission: json.permission === "editor" ? "editor" : "viewer",
            sharedByEmail: json.sharedByEmail || "",
            sharedByName: json.sharedByName || "Nuvyu LINE Group",
            sharedAt: json.sharedAt || "",
          };
        })
        .then((data) => {
          if (active) setState({ status: "ready", data, error: "" });
        })
        .catch(() => {
          if (active) {
            setState({
              status: "error",
              data: null,
              error: isThai
                ? "ไม่สามารถเปิดแผนทริปจากลิงก์ LINE นี้ได้ กรุณากดพิมพ์ 'แผนทริป' ในกลุ่ม LINE เพื่อขอลิงก์ล่าสุด"
                : "Could not load this live LINE trip link. Type 'แผนทริป' in the LINE group for a fresh link.",
            });
          }
        });
      return () => {
        active = false;
      };
    }

    if (!token) {
      setState({
        status: "error",
        data: null,
        error: isThai ? "ไม่พบข้อมูลทริปในลิงก์นี้" : "No shared trip data found in this link.",
      });
      return;
    }
    decodeTripShareToken(token)
      .then((data) => {
        if (active) setState({ status: "ready", data, error: "" });
      })
      .catch(() => {
        if (active) {
          setState({
            status: "error",
            data: null,
            error: isThai
              ? "ลิงก์แชร์ทริปนี้ไม่สมบูรณ์หรือหมดอายุ กรุณาขอให้เพื่อนคัดลอกลิงก์ใหม่อีกครั้ง"
              : "This shared trip link is invalid or incomplete. Please ask for a fresh link.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [token, liveId, liveSig, isThai]);

  if (state.status === "loading") {
    return (
      <main className="page" role="status">
        {isThai ? "กำลังเปิดทริปที่แชร์ร่วมกัน…" : "Opening shared trip…"}
      </main>
    );
  }

  if (state.status === "error" || !state.data) {
    return (
      <main className="page coming">
        <span className="overline">NUVYU · TRAVEL CLUB</span>
        <h1>{isThai ? "เปิดลิงก์ทริปไม่สำเร็จ" : "Could not open shared trip"}</h1>
        <p>{state.error}</p>
        <Link to="/trips" className="primary">
          {isThai ? "ไปที่ทริปของฉัน" : "Go to My Trips"}
        </Link>
      </main>
    );
  }

  const { trip, permission, sharedByEmail, sharedByName, sharedAt } = state.data;
  const alreadyInMyTrips = trips.some((t) => t.id === trip.id);

  async function handleJoinOrSave() {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      try {
        window.localStorage.removeItem("nuvyu.auth.next");
      } catch {}

      // If trip already exists in local shared registry and user is signed in, add them as collaborator
      const existingShare = getTripShareRecord(trip.id);
      if (user?.email && existingShare && existingShare.ownerEmail !== user.email) {
        upsertTripCollaborator({
          trip: existingShare.payload || trip,
          ownerEmail: existingShare.ownerEmail,
          ownerName: existingShare.ownerName,
          memberEmail: user.email,
          role: permission === "viewer" ? "viewer" : "editor",
        });
        navigate(`/trips/${encodeURIComponent(trip.id)}?tab=itinerary`);
        return;
      }

      // Otherwise save a clean copy (WebView-safe clone, keeping same ID if not already in user's trips)
      const VALID_CATS = new Set([
        "flights", "hotel", "train", "tickets", "rentalCar",
        "rentalGear", "rentalClothes", "insurance", "sim", "documents", "other",
      ]);
      const cloned = JSON.parse(JSON.stringify(trip));
      if (Array.isArray(cloned.checklist)) {
        cloned.checklist = cloned.checklist.map((item) => ({
          ...item,
          category: VALID_CATS.has(item.category) ? item.category : "other",
          serviceDate: item.serviceDate || "",
          endDate: item.endDate || "",
          bookingDate: item.bookingDate || "",
          dueDate: item.dueDate || "",
          provider: item.provider || "",
          reference: item.reference || "",
          url: item.url || "",
          notes: item.notes || "",
          priceType: item.priceType === "confirmed" ? "confirmed" : "estimate",
        }));
      }
      const nextTrip = {
        ...cloned,
        id: `${trip.id}-${Date.now().toString(36)}`,
        name: alreadyInMyTrips
          ? `${trip.name} (${isThai ? "สำเนา" : "Copy"})`
          : trip.name,
        created: new Date().toISOString(),
      };

      const ok = await saveTrip(nextTrip);
      if (!ok) throw new Error("Save failed");
      navigate(`/trips/${encodeURIComponent(nextTrip.id)}?tab=itinerary`);
    } catch {
      setSaveError(
        isThai
          ? "บันทึกทริปเข้าบัญชีไม่สำเร็จ กรุณาลองอีกครั้ง"
          : "Could not save this shared trip. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="nvc-shared-banner-wrap">
        <section className="nvc-shared-banner" aria-label={isThai ? "ทริปที่แชร์ร่วมกัน" : "Shared trip"}>
          <div className="nvc-shared-banner-copy">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className={`nvc-shared-badge ${permission === "viewer" ? "is-viewer" : ""}`}>
                <Users size={12} aria-hidden="true" />
                {isThai ? "ทริปที่แชร์ร่วมกัน" : "Shared Trip"}
              </span>
              <span className={`nvc-shared-badge ${permission === "viewer" ? "is-viewer" : ""}`}>
                {permission === "viewer" ? (
                  <>
                    <Eye size={12} aria-hidden="true" />
                    {isThai ? "ดูอย่างเดียว" : "View only"}
                  </>
                ) : (
                  <>
                    <Edit3 size={12} aria-hidden="true" />
                    {isThai ? "ร่วมวางแผนและแก้ไขได้" : "Can co-plan & edit"}
                  </>
                )}
              </span>
            </div>

            <h2>{trip.name}</h2>
            <p>
              {isThai
                ? `แชร์โดย ${sharedByName}${sharedByEmail && sharedByEmail !== sharedByName ? ` (${sharedByEmail})` : ""}${sharedAt ? ` · ${sharedAt}` : ""}`
                : `Shared by ${sharedByName}${sharedByEmail && sharedByEmail !== sharedByName ? ` (${sharedByEmail})` : ""}${sharedAt ? ` · ${sharedAt}` : ""}`}
            </p>
            {saveError && (
              <p className="trip-alert" role="alert">
                {saveError}
              </p>
            )}
          </div>

          <div className="nvc-shared-banner-actions">
            {!user && (
              <Link
                to={`/login?next=${encodeURIComponent(returnPath)}`}
                className="nvc-btn-outline"
              >
                <LogIn size={15} aria-hidden="true" />
                <span>{isThai ? "เข้าสู่ระบบ" : "Sign in"}</span>
              </Link>
            )}

            {alreadyInMyTrips && (
              <Link
                to={`/trips/${encodeURIComponent(trip.id)}?tab=itinerary`}
                className="nvc-btn-dark"
              >
                <Check size={15} aria-hidden="true" />
                <span>{isThai ? "เปิดทริปในบัญชีของฉัน" : "Open in My Trips"}</span>
              </Link>
            )}

            <button
              type="button"
              id="shared-trip-save-btn"
              className={alreadyInMyTrips ? "nvc-btn-outline" : "nvc-btn-dark"}
              disabled={saving}
              onClick={handleJoinOrSave}
            >
              {alreadyInMyTrips ? <Plus size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
              <span>
                {saving
                  ? "…"
                  : alreadyInMyTrips
                    ? isThai
                      ? "บันทึกเป็นสำเนาใหม่"
                      : "Save a new copy"
                    : user
                      ? isThai
                        ? `เพิ่มเข้าทริปของ ${user.email}`
                        : "Add to My Trips"
                      : isThai
                        ? "เพิ่มเข้าทริปของฉัน"
                        : "Save to My Trips"}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Interactive read-only preview of the full shared trip */}
      <TripReadOnlyProvider trip={trip}>
        <TripDetailComponent tripId={trip.id} example={false} readOnlyOverride={true} />
      </TripReadOnlyProvider>
    </div>
  );
}
