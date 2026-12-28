// Shared drill room. Keys are randomly generated and held only in memory.
const bytes = (n) => crypto.getRandomValues(new Uint8Array(n));
const b64 = (a) => btoa(String.fromCharCode(...a));
const unpack = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf8 = new TextEncoder();
export const roomKey = () => b64(bytes(32));
export function openRoom(secret) {
  const raw = unpack(secret.trim());
  if (raw.length !== 32) throw Error("Expected a 32-byte room key.");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
export async function seal(key, text) {
  const iv = bytes(12);
  const body = utf8.encode(JSON.stringify([Date.now(), text]));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body),
  );
  const line = "DRILL1." + b64([...iv, ...encrypted]);
  if (line.length > 2800) throw Error("Shorten the report.");
  return line;
}
export async function unseal(key, line, seen) {
  if (!line.startsWith("DRILL1.") || line.length > 2800)
    throw Error("Invalid header.");
  const raw = unpack(line.slice(7)),
    iv = raw.slice(0, 12);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    raw.slice(12),
  );
  const [time, payload] = JSON.parse(new TextDecoder().decode(plain));
  if (
    !Number.isSafeInteger(time) ||
    Math.abs(Date.now() - time) > 300000 ||
    typeof payload !== "string" ||
    !/^AEGIS(1|-ACK1):/.test(payload)
  )
    throw Error("Invalid or stale packet.");
  const id = b64(iv);
  for (const [k, expiry] of seen) if (expiry < Date.now()) seen.delete(k);
  if (seen.has(id) || seen.size >= 2048)
    throw Error("Duplicate or inbox full.");
  seen.set(id, time + 300000);
  return payload;
}
