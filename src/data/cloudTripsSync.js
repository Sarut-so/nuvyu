import { fetchCloudTripMembers, removeCloudCollaborator } from "./tripSharing.js";

const SELECT_COLS = "owner_id, id, payload, revision, updated_at";

/**
 * Validate and deduplicate cloud trip rows safely so a single malformed row
 * or a duplicate trip ID across (owner_id, id) never breaks the entire account.
 */
export function normalizeCloudTripRows(rows, currentOwnerId, parseSingleTrip) {
  const list = Array.isArray(rows) ? rows : [];
  const byId = new Map();

  for (const row of list) {
    if (!row || !row.payload || typeof row.payload !== "object") continue;
    let parsedTrip = null;
    try {
      const res = parseSingleTrip(row.payload);
      parsedTrip = res || null;
    } catch (err) {
      console.warn("[Nuvyu Sync] Skipping invalid cloud trip row:", row.id, err?.message || err);
      continue;
    }
    if (!parsedTrip || !parsedTrip.id) continue;

    const candidate = {
      owner_id: row.owner_id || currentOwnerId || "",
      id: String(row.id || parsedTrip.id),
      payload: parsedTrip,
      revision: Number.isInteger(row.revision) && row.revision > 0 ? row.revision : 1,
      updated_at: row.updated_at || parsedTrip.created || "",
    };

    const existing = byId.get(candidate.id);
    if (!existing) {
      byId.set(candidate.id, candidate);
    } else {
      // Prefer the row with higher revision; if tied, prefer current user's owned row
      const candHigherRev = candidate.revision > existing.revision;
      const tiedPreferOwner =
        candidate.revision === existing.revision &&
        candidate.owner_id === currentOwnerId &&
        existing.owner_id !== currentOwnerId;
      if (candHigherRev || tiedPreferOwner) {
        byId.set(candidate.id, candidate);
      }
    }
  }

  return Array.from(byId.values());
}

/**
 * Create a resilient Supabase trips API client with automatic revision conflict recovery.
 */
export function createCloudTripStore(supabase, ownerId) {
  const table = () => {
    if (!supabase) throw new Error("Account service unavailable");
    return supabase.from("trips");
  };

  async function list() {
    const all = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await table()
        .select(SELECT_COLS)
        .order("id", { ascending: true })
        .range(offset, offset + 99);
      if (error) throw error;
      if (Array.isArray(data)) {
        all.push(...data);
      }
      if (!data || data.length < 100) {
        return all;
      }
    }
  }

  async function getOne(tripId, targetOwnerId) {
    const { data, error } = await table()
      .select(SELECT_COLS)
      .eq("owner_id", targetOwnerId || ownerId)
      .eq("id", tripId)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function save(trip, expectedRevision, targetOwnerId) {
    const effectiveOwner = targetOwnerId || ownerId;

    // 1. Insert new trip (with duplicate-key fallback to update)
    if (expectedRevision === undefined || expectedRevision === null) {
      const ins = await table()
        .insert({ id: trip.id, owner_id: ownerId, payload: trip })
        .select(SELECT_COLS)
        .single();
      if (!ins.error && ins.data) {
        return ins.data;
      }
      // If another device already created this trip ID, fetch latest revision and update
      const code = String(ins.error?.code || "");
      if (code !== "23505") {
        throw ins.error;
      }
      const existing = await getOne(trip.id, ownerId);
      if (!existing) throw ins.error;
      expectedRevision = existing.revision;
    }

    // 2. Optimistic-concurrency update with automatic conflict recovery (up to 3 attempts)
    let rev = expectedRevision;
    for (let attempt = 0; attempt < 3; attempt++) {
      const upd = await table()
        .update({ payload: trip, revision: rev + 1 })
        .eq("owner_id", effectiveOwner)
        .eq("id", trip.id)
        .eq("revision", rev)
        .select(SELECT_COLS)
        .maybeSingle();

      if (upd.error) {
        throw upd.error;
      }
      if (upd.data) {
        return upd.data;
      }

      // 0 rows matched -> another device updated revision first; fetch latest revision and retry
      const latest = await getOne(trip.id, effectiveOwner);
      if (!latest) {
        if (effectiveOwner === ownerId) {
          const reins = await table()
            .insert({ id: trip.id, owner_id: ownerId, payload: trip })
            .select(SELECT_COLS)
            .single();
          if (reins.error) throw reins.error;
          return reins.data;
        }
        throw new Error("Shared trip no longer available");
      }
      rev = latest.revision;
    }

    throw new Error("Cloud sync conflict: could not save trip after retries");
  }

  async function remove(tripId, expectedRevision, targetOwnerId, userEmail) {
    if (targetOwnerId && targetOwnerId !== ownerId) {
      await removeCloudCollaborator({
        supabase,
        tripId,
        ownerId: targetOwnerId,
        memberEmail: userEmail,
      });
      return;
    }

    const first = await table()
      .delete()
      .eq("owner_id", ownerId)
      .eq("id", tripId)
      .eq("revision", expectedRevision)
      .select("id")
      .maybeSingle();

    if (first.error) throw first.error;
    if (first.data) return;

    // Revision moved on another device: owner can still delete their own trip
    const fallback = await table()
      .delete()
      .eq("owner_id", ownerId)
      .eq("id", tripId)
      .select("id")
      .maybeSingle();

    if (fallback.error) throw fallback.error;
  }

  async function importTrips(tripsList) {
    const rows = tripsList.map((u) => ({
      id: u.id,
      owner_id: ownerId,
      payload: u,
    }));
    const { data, error } = await table()
      .upsert(rows, { onConflict: "owner_id,id" })
      .select(SELECT_COLS);
    if (error) throw error;
    return data || [];
  }

  return {
    list,
    getOne,
    save,
    remove,
    import: importTrips,
  };
}

/**
 * Create a serialized async FIFO queue so rapid edits never collide or get dropped.
 */
export function createSerializedQueue() {
  let chain = Promise.resolve();
  return function enqueue(task) {
    const next = chain.then(task, task);
    chain = next.catch(() => {});
    return next;
  };
}

/**
 * Subscribe to live cross-device updates for trips and trip_members via:
 * - Supabase Realtime postgres_changes
 * - Window focus / tab visibility / browser online events
 * - Supabase auth TOKEN_REFRESHED / SIGNED_IN events
 * - Gentle 45s safety-net polling while tab is visible & online
 */
export function startCloudTripsRealtime({
  supabase,
  ownerId,
  onRefreshNeeded,
}) {
  if (!supabase || !ownerId) return () => {};

  let active = true;
  let debounceTimer = null;
  let lastTriggerMs = 0;

  const triggerRefresh = (immediate = false) => {
    if (!active) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (immediate) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      lastTriggerMs = Date.now();
      onRefreshNeeded();
      return;
    }
    const now = Date.now();
    if (now - lastTriggerMs < 800 && debounceTimer) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      if (!active) return;
      lastTriggerMs = Date.now();
      onRefreshNeeded();
    }, 300);
  };

  let channel = null;
  if (typeof supabase.channel === "function") {
    channel = supabase
      .channel(`nuvyu-trips-sync:${ownerId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trips" },
        () => triggerRefresh(false)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trip_members" },
        () => {
          fetchCloudTripMembers(supabase).catch(() => {});
          triggerRefresh(false);
        }
      )
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          // Ensure fresh state right after channel reconnects
          triggerRefresh(false);
        }
      });
  }

  const onVisible = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      triggerRefresh(false);
    }
  };
  const onFocus = () => triggerRefresh(false);
  const onOnline = () => triggerRefresh(true);

  if (typeof window !== "undefined") {
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisible);
  }

  // Periodic background safety-net sync while visible & online (recovers from silent mobile WS sleep)
  const pollInterval = setInterval(() => {
    if (!active) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    triggerRefresh(false);
  }, 45000);

  let authSub = null;
  if (supabase.auth?.onAuthStateChange) {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "TOKEN_REFRESHED" || event === "SIGNED_IN") {
        triggerRefresh(true);
      }
    });
    authSub = data?.subscription || null;
  }

  return () => {
    active = false;
    if (debounceTimer) clearTimeout(debounceTimer);
    clearInterval(pollInterval);
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisible);
    }
    try {
      authSub?.unsubscribe?.();
    } catch {}
    if (channel) {
      try {
        supabase.removeChannel?.(channel);
      } catch {}
    }
  };
}

/**
 * Create a collaborator-aware Supabase Storage document client.
 * Reads from the trip owner's folder when viewing a shared trip.
 */
export function createCloudDocumentsStore(supabase, currentOwnerId, findDocOwnerId, validateDocBlob) {
  const bucket = () => {
    if (!supabase) throw new Error("Account service unavailable");
    return supabase.storage.from("trip-documents");
  };

  function docPath(ownerId, docId) {
    if (!/^[a-zA-Z0-9_-]{1,200}$/.test(docId)) {
      throw new Error("Invalid document ID");
    }
    return `${ownerId}/${docId}`;
  }

  return {
    async readDocument(docId) {
      const resolvedOwner =
        (typeof findDocOwnerId === "function" && findDocOwnerId(docId)) || currentOwnerId;
      const first = await bucket().download(docPath(resolvedOwner, docId));
      if (!first.error && first.data) return first.data;
      if (resolvedOwner !== currentOwnerId) {
        const second = await bucket().download(docPath(currentOwnerId, docId));
        if (!second.error && second.data) return second.data;
      }
      throw first.error;
    },
    async writeDocuments(items) {
      for (const { blob } of items) {
        if (!(await validateDocBlob(blob))) throw new Error("Invalid document");
      }
      for (const { id, blob } of items) {
        const path = docPath(currentOwnerId, id);
        const { error } = await bucket().upload(path, blob, {
          contentType: blob.type,
          upsert: false,
        });
        if (!error) continue;
        const existing = await bucket().download(path);
        if (existing.error || existing.data.type !== blob.type || existing.data.size !== blob.size) {
          throw error;
        }
        const a = new Uint8Array(await existing.data.arrayBuffer());
        const b = new Uint8Array(await blob.arrayBuffer());
        if (a.some((v, idx) => v !== b[idx])) throw error;
      }
    },
    async deleteDocuments(ids) {
      if (!ids.length) return;
      const { error } = await bucket().remove(ids.map((id) => docPath(currentOwnerId, id)));
      if (error) throw error;
    },
  };
}
