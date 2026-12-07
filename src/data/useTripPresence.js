import { useEffect, useMemo, useState } from "react";

function normalizeKey(v) {
  return String(v || "").trim().toLowerCase();
}

/**
 * Tracks real browser network status (navigator.onLine + online/offline events)
 * and subscribes to Supabase Realtime Presence channel `nuvyu-presence:<tripId>`.
 *
 * Returns:
 * - selfOnline: boolean (real browser online state)
 * - onlineKeys: Set<string> (lowercased user_id / email / name of currently present peers)
 * - onlineCount: number (total unique present users in the trip channel)
 */
export function useTripPresence({ supabase, tripId, user, displayName = "" } = {}) {
  const [selfOnline, setSelfOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine !== false : true
  );
  const [presentEntries, setPresentEntries] = useState([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => setSelfOnline(true);
    const handleOffline = () => {
      setSelfOnline(false);
      setPresentEntries([]);
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const userId = user?.id || "";
  const userEmail = user?.email || "";
  const safeTripId = String(tripId || "").trim();

  useEffect(() => {
    if (!supabase || typeof supabase.channel !== "function" || !safeTripId || !selfOnline) {
      setPresentEntries([]);
      return;
    }

    const presenceKey = userId || userEmail || `guest-${Math.random().toString(36).slice(2, 8)}`;
    const channelName = `nuvyu-presence:${safeTripId}`;
    let active = true;

    const channel = supabase.channel(channelName, {
      config: {
        presence: { key: presenceKey },
      },
    });

    const syncPresence = () => {
      if (!active) return;
      try {
        const state = channel.presenceState() || {};
        const list = [];
        for (const [key, metas] of Object.entries(state)) {
          const arr = Array.isArray(metas) ? metas : [];
          for (const meta of arr) {
            list.push({
              key,
              user_id: meta?.user_id || key,
              email: meta?.email || "",
              name: meta?.name || "",
            });
          }
        }
        setPresentEntries(list);
      } catch {
        setPresentEntries([]);
      }
    };

    channel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .subscribe(async (status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          try {
            await channel.track({
              user_id: userId || presenceKey,
              email: userEmail,
              name: String(displayName || "").trim(),
              online_at: new Date().toISOString(),
            });
          } catch {
            // Presence track failure should never break UI
          }
        }
      });

    return () => {
      active = false;
      try {
        channel.untrack?.();
      } catch {}
      try {
        supabase.removeChannel?.(channel);
      } catch {}
    };
  }, [supabase, safeTripId, selfOnline, userId, userEmail, displayName]);

  const onlineKeys = useMemo(() => {
    const keys = new Set();
    if (!selfOnline) return keys;
    for (const entry of presentEntries) {
      if (entry.key) keys.add(normalizeKey(entry.key));
      if (entry.user_id) keys.add(normalizeKey(entry.user_id));
      if (entry.email) keys.add(normalizeKey(entry.email));
      if (entry.name) keys.add(normalizeKey(entry.name));
    }
    return keys;
  }, [presentEntries, selfOnline]);

  return {
    selfOnline,
    onlineKeys,
    onlineCount: selfOnline ? Math.max(1, presentEntries.length) : 0,
  };
}
