import { sign, check } from "./sign.mjs";
export const limits = 24 * 3600 * 1000;
const encoder = new TextEncoder();
export const supplies = [
  "Drinking water",
  "Meals",
  "Blankets",
  "Hygiene kits",
  "Batteries",
  "Other",
];
const clean = (v, max) =>
  typeof v === "string" &&
  v.trim() === v &&
  v.length > 0 &&
  v.length <= max &&
  !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v);
const invalid = () => {
  throw Error(
    "Invalid supply message. Use an AEGIS supply QR, not a training code.",
  );
};
export async function digest(s) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(s))),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function readMessage(text, now = Date.now()) {
  if (typeof text !== "string" || encoder.encode(text).length > 1250) invalid();
  let env, body;
  try {
    env = JSON.parse(text);
    // The key travels with the packet. Verify integrity only, never infer a trusted identity.
    const { payload } = await check(text, [env[2]], [], true);
    body = JSON.parse(payload);
  } catch {
    invalid();
  }
  if (
    !Array.isArray(body) ||
    body[0] !== "SUPPLY-1" ||
    JSON.stringify(env) !== text
  )
    invalid();
  const [, kind, id, time, site, item, qty, unit] = body;
  if (
    typeof id !== "string" ||
    !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(
      id,
    ) ||
    !Number.isSafeInteger(time)
  )
    invalid();
  if (time > now + 300000)
    throw Error("Future timestamp. Check both device clocks.");
  if (time + limits <= now)
    throw Error("Message expired. Ask for a fresh request.");
  if (kind === "request") {
    if (
      body.length !== 8 ||
      !clean(site, 64) ||
      !clean(item, 40) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 9999 ||
      !clean(unit, 22)
    )
      invalid();
  } else if (
    kind !== "receipt" ||
    body.length !== 6 ||
    typeof site !== "string" ||
    !/^[a-f0-9]{64}$/.test(site) ||
    !clean(item, 48)
  )
    invalid();
  return {
    kind,
    id,
    time,
    site,
    item,
    qty,
    unit,
    signer: (await digest(env[2])).slice(0, 16),
    text,
  };
}
async function encode(pair, values) {
  const text = await sign(pair, JSON.stringify(["SUPPLY-1", ...values]));
  return readMessage(text);
}
export const create = (pair, { site, item, qty, unit }) =>
  encode(pair, [
    "request",
    crypto.randomUUID(),
    Date.now(),
    site,
    item,
    qty,
    unit,
  ]);
export async function acknowledge(pair, entry, desk) {
  if (entry.role !== "desk" || entry.receipt)
    throw Error("Only a pending desk request can be acknowledged.");
  const r = await readMessage(entry.request.text);
  return encode(pair, [
    "receipt",
    r.id,
    Date.now(),
    await digest(r.text),
    desk,
  ]);
}
export async function accept(entries, m, role, now = Date.now()) {
  const old = entries.find((r) => r.request.id === m.id);
  if (m.kind === "request") {
    if (old)
      throw Error(
        old.request.text === m.text
          ? "Already logged. No duplicate added."
          : "Conflicting request. Consult the source.",
      );
    if (!["origin", "desk", "courier"].includes(role)) invalid();
    return [{ request: m, role, logged: now }, ...entries];
  }
  if (!old) throw Error("No matching request on this device.");
  if (old.request.time + limits <= now)
    throw Error("Original request expired.");
  if (old.receipt)
    throw Error(
      old.receipt.text === m.text
        ? "Receipt already logged."
        : "Conflicting receipt. Check directly with the desk.",
    );
  if (
    m.site !== (await digest(old.request.text)) ||
    m.time < old.request.time - 300000
  )
    throw Error("Receipt does not match the original message.");
  return entries.map((r) =>
    r === old ? { ...r, receipt: m, received: now } : r,
  );
}
export function status(r, now = Date.now()) {
  if (r.filled) return "Delivery logged";
  if (r.request.time + limits <= now) return "Expired";
  if (r.receipt) return r.role === "desk" ? "Acknowledged" : "Receipt returned";
  return {
    origin: "Awaiting receipt",
    courier: "In transit",
    desk: "Needs review",
  }[r.role];
}
export function csv(rows) {
  const date = (t) => (t ? new Date(t).toISOString() : "");
  const cell = (v) =>
    '"' +
    String(v)
      .replace(/^([\s]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"';
  return [
    [
      "Request ID",
      "Created UTC",
      "Site",
      "Item",
      "Quantity",
      "Unit",
      "Local role",
      "Status",
      "Receipt desk",
      "Receipt issued UTC",
      "Receipt logged UTC",
      "Delivery logged UTC",
      "Origin key fingerprint",
      "Receipt key fingerprint",
    ],
    ...rows.map((r) => {
      const q = r.request;
      return [
        q.id,
        date(q.time),
        q.site,
        q.item,
        q.qty,
        q.unit,
        r.role,
        status(r),
        r.receipt?.item || "",
        date(r.receipt?.time),
        date(r.received),
        date(r.filled),
        q.signer,
        r.receipt?.signer || "",
      ];
    }),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
