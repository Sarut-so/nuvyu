import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Check,
  Edit3,
  Eye,
  LogIn,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  decodeTripShareToken,
  getTripShareRecord,
  upsertTripCollaborator,
} from "../data/tripSharing.js";

const DEFAULT_SUPA_URL = "https://xaelhvyxoawbibfloiue.supabase.co";

function getWebhookBaseUrl() {
  const supaUrl = (import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPA_URL)
    .trim()
    .replace(/\/+$/, "");
  return `${supaUrl}/functions/v1/line-webhook`;
}

export default function SharedTripView({
  user,
  locale,
  trips,
  saveTrip,
  refreshTrips,
  supabase,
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
  const liveRole = (searchParams.get("role") || hashParams.get("role") || "").trim().toLowerCase();
  const requestedTab = (searchParams.get("tab") || "").trim();
  const requestedDay = (searchParams.get("day") || "").trim();

  const isLiveLink = Boolean(liveId && liveSig);
  const isCloudUser = Boolean(supabase && user?.id && !user?.isLocalAuth);

  const [state, setState] = useState({ status: "loading", data: null, error: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [joiningLive, setJoiningLive] = useState(false);
  const [joinError, setJoinError] = useState("");
  const autoJoinAttemptedRef = useRef("");

  const returnPath = `${location.pathname}${location.search}${location.hash}`;

  const buildLiveDestination = useCallback(
    (tripId) => {
      const nextParams = new URLSearchParams();
      nextParams.set("tab", requestedTab || "itinerary");
      if (requestedDay) nextParams.set("day", requestedDay);
      return `/trips/${encodeURIComponent(tripId)}?${nextParams.toString()}`;
    },
    [requestedTab, requestedDay]
  );

  // Persist return path immediately when unauthenticated so signing in via LINE/Google/Email returns right here
  useEffect(() => {
    if (!user && returnPath.startsWith("/shared") && (isLiveLink || state.status === "ready")) {
      try {
        window.localStorage.setItem("nuvyu.auth.next", returnPath);
      } catch {}
    }
  }, [user, isLiveLink, state.status, returnPath]);

  // Fetch live trip (or decode token share link)
  useEffect(() => {
    let active = true;

    if (isLiveLink) {
      const params = new URLSearchParams({
        action: "live-trip",
        id: liveId,
        sig: liveSig,
      });
      if (liveRole === "viewer") params.set("role", "viewer");
      const endpoint = `${getWebhookBaseUrl()}?${params.toString()}`;
      setState({ status: "loading", data: null, error: "" });
      fetch(endpoint, { headers: { Accept: "application/json" } })
        .then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (!res.ok || !json?.ok || !json?.trip) {
            throw new Error(json?.error || "Live trip unavailable");
          }
          return {
            trip: json.trip,
            isLiveCloud: Boolean(json.isLiveCloud),
            permission: json.permission === "viewer" ? "viewer" : "editor",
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
  }, [token, isLiveLink, liveId, liveSig, liveRole, isThai]);

  // Join the real live cloud trip in `public.trip_members` and open it directly!
  const performLiveJoin = useCallback(async () => {
    if (!isLiveLink || !isCloudUser) return false;
    setJoiningLive(true);
    setJoinError("");
    try {
      try {
        window.localStorage.removeItem("nuvyu.auth.next");
      } catch {}

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        throw new Error("Missing auth session");
      }

      const res = await fetch(`${getWebhookBaseUrl()}?action=join-live-trip`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          id: liveId,
          sig: liveSig,
          role: liveRole === "viewer" ? "viewer" : "editor",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || "Could not join live trip");
      }

      if (typeof refreshTrips === "function") {
        await refreshTrips();
      }
      navigate(buildLiveDestination(json.tripId || liveId), { replace: true });
      return true;
    } catch {
      setJoinError(
        isThai
          ? "ยังเชื่อมต่อเข้าเป็นสมาชิกทริปนี้ไม่สำเร็จ กรุณาลองกดเข้าร่วมอีกครั้ง"
          : "Could not join this trip right now. Please try again."
      );
      return false;
    } finally {
      setJoiningLive(false);
    }
  }, [
    isLiveLink,
    isCloudUser,
    supabase,
    liveId,
    liveSig,
    liveRole,
    refreshTrips,
    navigate,
    buildLiveDestination,
    isThai,
  ]);

  // Auto-join immediately once a cloud user opens or returns from sign-in on a LINE group live link!
  useEffect(() => {
    if (!isLiveLink || !isCloudUser) return;
    const key = `${liveId}:${liveSig}:${user.id}`;
    if (autoJoinAttemptedRef.current === key) return;
    autoJoinAttemptedRef.current = key;
    performLiveJoin();
  }, [isLiveLink, isCloudUser, liveId, liveSig, user?.id, performLiveJoin]);

  const liveDocumentsStore = useMemo(() => {
    if (!isLiveLink) return undefined;
    return {
      async readDocument(docId) {
        const params = new URLSearchParams({
          action: "live-doc",
          id: liveId,
          doc: docId,
          sig: liveSig,
        });
        if (liveRole === "viewer") params.set("role", "viewer");
        const res = await fetch(`${getWebhookBaseUrl()}?${params.toString()}`);
        if (!res.ok) throw new Error("Document unavailable");
        return res.blob();
      },
      async writeDocuments() {
        throw new Error("Read only");
      },
      async deleteDocuments() {
        throw new Error("Read only");
      },
    };
  }, [isLiveLink, liveId, liveSig, liveRole]);

  if (joiningLive) {
    return (
      <main className="page" role="status">
        {isThai
          ? "กำลังเชื่อมบัญชีของคุณเข้าเป็นสมาชิกทริปจากกลุ่ม LINE…"
          : "Connecting your account as a member of this LINE group trip…"}
      </main>
    );
  }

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

    // If this is a signed LINE group live link and user is signed into cloud, join as real member!
    if (isLiveLink && isCloudUser) {
      await performLiveJoin();
      return;
    }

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

      // Otherwise save a clean personal copy with a unique ID so it never collides with cloud membership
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
                {isLiveLink
                  ? isThai
                    ? "ทริปกลุ่ม LINE · ซิงก์สด"
                    : "LINE Group Trip · Live Sync"
                  : isThai
                    ? "ทริปที่แชร์ร่วมกัน"
                    : "Shared Trip"}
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
              {isLiveLink && !user
                ? isThai
                  ? "เข้าสู่ระบบด้วย LINE, Google หรืออีเมล เพื่อเข้าร่วมเป็นสมาชิกทริปนี้ทันที — อัปเดตซิงก์กับเพื่อนในกลุ่มและทุกอุปกรณ์อัตโนมัติ"
                  : "Sign in with LINE, Google, or email to automatically become a member of this live trip across all your devices."
                : isThai
                  ? `แชร์โดย ${sharedByName}${sharedByEmail && sharedByEmail !== sharedByName ? ` (${sharedByEmail})` : ""}${sharedAt ? ` · ${sharedAt}` : ""}`
                  : `Shared by ${sharedByName}${sharedByEmail && sharedByEmail !== sharedByName ? ` (${sharedByEmail})` : ""}${sharedAt ? ` · ${sharedAt}` : ""}`}
            </p>
            {(joinError || saveError) && (
              <p className="trip-alert" role="alert">
                {joinError || saveError}
              </p>
            )}
          </div>

          <div className="nvc-shared-banner-actions">
            {isLiveLink && !user ? (
              <Link
                to={`/login?next=${encodeURIComponent(returnPath)}`}
                id="shared-trip-join-login-btn"
                className="nvc-btn-dark"
              >
                <LogIn size={15} aria-hidden="true" />
                <span>
                  {isThai ? "เข้าสู่ระบบเพื่อเข้าร่วมทริปนี้เลย" : "Sign in to join this trip"}
                </span>
              </Link>
            ) : (
              <>
                {!user && (
                  <Link
                    to={`/login?next=${encodeURIComponent(returnPath)}`}
                    className="nvc-btn-outline"
                  >
                    <LogIn size={15} aria-hidden="true" />
                    <span>{isThai ? "เข้าสู่ระบบ" : "Sign in"}</span>
                  </Link>
                )}

                {isLiveLink && isCloudUser ? (
                  <button
                    type="button"
                    id="shared-trip-retry-join-btn"
                    className="nvc-btn-dark"
                    disabled={joiningLive}
                    onClick={performLiveJoin}
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    <span>
                      {isThai ? "เข้าร่วมเป็นสมาชิกทริปนี้" : "Join as trip member"}
                    </span>
                  </button>
                ) : (
                  <>
                    {alreadyInMyTrips && (
                      <Link
                        to={buildLiveDestination(trip.id)}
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
                      <Plus size={15} aria-hidden="true" />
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
                  </>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Interactive read-only preview of the full shared trip */}
      <TripReadOnlyProvider trip={trip} documents={liveDocumentsStore}>
        <TripDetailComponent tripId={trip.id} example={false} readOnlyOverride={true} />
      </TripReadOnlyProvider>
    </div>
  );
}
