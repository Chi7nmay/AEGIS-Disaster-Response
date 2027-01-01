import { readMessage, accept, limits } from "./handoff.mjs";
const legacy = "aegis.supply.v1";
const stale = "Log changed in another tab. Reload before continuing.";

// Compare and write within one IndexedDB transaction so two tabs cannot
// silently overwrite each other while encryption is pending.
function snapshot(db, next, revision) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("log", next ? "readwrite" : "readonly");
    const store = tx.objectStore("log");
    const get = store.get("current");
    let conflict = false;
    get.onsuccess = () => {
      if (!next) return;
      if (get.result?.revision !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put(next, "current");
    };
    tx.oncomplete = () => resolve(get.result);
    tx.onabort = () =>
      reject(
        Error(conflict ? stale : "Storage failed. Check space and retry."),
      );
  });
}

// Reconstruct display fields from verified packets, never from legacy HTML data.
async function migrate(raw) {
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw Error("Invalid log");
  const seen = new Set();
  return Promise.all(
    rows.map(async (r) => {
      const q = await readMessage(
        r.request.text,
        Math.min(Date.now(), r.request.time),
      );
      if (q.kind !== "request" || seen.has(q.id))
        throw Error("Invalid request");
      seen.add(q.id);
      let result = await accept([], q, r.role, r.logged);
      if (r.receipt) {
        const m = await readMessage(
          r.receipt.text,
          Math.min(Date.now(), r.receipt.time),
        );
        if (m.kind !== "receipt" || m.time >= q.time + limits)
          throw Error("Invalid receipt");
        result = await accept(result, m, null, m.time);
      }
      const out = result[0];
      if (!Number.isSafeInteger(r.logged)) throw Error("Invalid timestamp");
      if (r.receipt && Number.isSafeInteger(r.received))
        out.received = r.received;
      if (r.receipt && Number.isSafeInteger(r.filled)) out.filled = r.filled;
      return out;
    }),
  );
}
export async function openVault() {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open("aegis-supply", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("log");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const raw = localStorage.getItem(legacy);
  let current = await snapshot(db);

  const key = current
    ? current.key
    : await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
        "encrypt",
        "decrypt",
      ]);
  let state = current
    ? JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: current.iv },
            key,
            current.data,
          ),
        ),
      )
    : { rows: raw === null ? [] : await migrate(raw), removed: [] };
  async function save(rows) {
    const revision = current?.revision;
    const ids = new Set(rows.map((r) => r.request.id));
    const removed = [
      ...state.removed,
      ...state.rows
        .filter((r) => !ids.has(r.request.id))
        .map((r) => [r.request.id, r.request.time + limits]),
    ].filter(([, until]) => until > Date.now());
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      new TextEncoder().encode(JSON.stringify({ rows, removed })),
    );
    const next = { iv, data, key, revision: crypto.randomUUID() };
    await snapshot(db, next, revision);
    current = next;
    state = { rows, removed };
  }
  if (raw !== null) {
    // A browser can close between the IndexedDB commit and legacy cleanup.
    // Only finish an interrupted migration if both copies still agree.
    if (current) {
      if (JSON.stringify(await migrate(raw)) !== JSON.stringify(state.rows))
        throw Error("Conflicting logs");
    } else await save(state.rows);
    if (localStorage.getItem(legacy) !== raw) throw Error(stale);
    localStorage.removeItem(legacy);
  }
  return {
    rows: state.rows,
    save,
    check(m) {
      if (
        state.removed.some(([id, until]) => id === m.id && until > Date.now())
      )
        throw Error(
          "Already logged and removed. Duplicate blocked until expiry.",
        );
    },
  };
}
