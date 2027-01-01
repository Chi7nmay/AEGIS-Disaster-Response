// Per-hop signatures. Enrollment pins a public key independently of the QR carrying the request.
const encode = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const algo = { name: "ECDSA", namedCurve: "P-256" };
const sig = { name: "ECDSA", hash: "SHA-256" };
const data = (a) => new TextEncoder().encode(JSON.stringify(a));
export const generate = () =>
  crypto.subtle.generateKey(algo, false, ["sign", "verify"]);
export const share = async (pair) =>
  encode(await crypto.subtle.exportKey("raw", pair.publicKey));
export const parseKey = (key) =>
  crypto.subtle.importKey("raw", bytes(key), algo, false, ["verify"]);
export async function sign(pair, packet) {
  const body = ["AEGIS-S1", crypto.randomUUID(), await share(pair), packet];
  return JSON.stringify([
    ...body,
    encode(await crypto.subtle.sign(sig, pair.privateKey, data(body))),
  ]);
}
export async function check(text, pins, seen, strict) {
  if (text.length > 1800) throw Error("Envelope too long");
  if (!text.startsWith("[")) {
    if (strict) throw Error("Signed handoff required");
    return { payload: text };
  }
  const a = JSON.parse(text);
  if (
    !Array.isArray(a) ||
    a.length !== 5 ||
    a[0] !== "AEGIS-S1" ||
    typeof a[1] !== "string" ||
    typeof a[3] !== "string" ||
    !pins.includes(a[2])
  )
    throw Error("Unknown envelope or unpaired key");
  if (
    !(await crypto.subtle.verify(
      sig,
      await parseKey(a[2]),
      bytes(a[4]),
      data(a.slice(0, 4)),
    ))
  )
    throw Error("Bad signature");
  if (seen.includes(a[1])) throw Error("Duplicate signed handoff");
  return { payload: a[3], id: a[1], sender: a[2] };
}
let pending;
export function device() {
  return (pending ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("aegis-identity", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("keys");
    req.onerror = () => reject(req.error);
    req.onsuccess = async () => {
      try {
        const key = await generate(),
          tx = req.result.transaction("keys", "readwrite"),
          store = tx.objectStore("keys"),
          get = store.get("device");
        get.onsuccess = () => {
          if (!get.result) store.add(key, "device");
        };
        tx.oncomplete = () => resolve(get.result || key);
        tx.onabort = () => reject(tx.error);
      } catch (e) {
        reject(e);
      }
    };
  }));
}
