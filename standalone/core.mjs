import city from "./portland.json" with { type: "json" };
export { city };
export const stages = [
  [],
  ["Burnside"],
  ["Burnside", "Steel"],
  ["Burnside", "Steel", "Morrison"],
  ["Burnside", "Steel", "Morrison", "Hawthorne"],
  ["Burnside", "Steel", "Morrison", "Hawthorne", "Broadway"],
];
export const centers = {
  Broadway: [-400, -985],
  Steel: [20, -517],
  Burnside: [100, -8],
  Morrison: [0, 590],
  Hawthorne: [-140, 1110],
};
export const units = [
  { id: "R-01", node: 5214 },
  { id: "R-02", node: 4495 },
  { id: "R-03", node: 3887 },
];
export const seeds = [
  [
    "PDX-104",
    "Old Town",
    "Medical",
    0,
    3,
    1477,
    "Three people on the second floor. One needs medical assistance.",
  ],
  [
    "PDX-103",
    "Lloyd District",
    "Evacuation",
    1,
    8,
    5682,
    "Eight people waiting at a pickup point.",
  ],
  [
    "PDX-102",
    "Salmon Street",
    "Stranded",
    0,
    2,
    980,
    "Two residents stranded above floodwater.",
  ],
  [
    "PDX-101",
    "Pearl District",
    "Supplies",
    2,
    5,
    2672,
    "Drinking water requested by five people.",
  ],
  [
    "PDX-100",
    "Yamhill Street",
    "Evacuation",
    1,
    4,
    832,
    "Group ready for evacuation.",
  ],
].map(([id, name, type, priority, people, node, note], i) => ({
  id,
  name,
  type,
  priority,
  people,
  node,
  note,
  hops: 0,
  age: 2 + i * 3,
  status: "waiting",
}));
export const types = ["Medical", "Evacuation", "Stranded", "Supplies"];
export const levels = ["Critical", "High", "Moderate"];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const nearest = (p) =>
  city.nodes.reduce(
    (best, n, i) => (dist(p, n) < dist(p, city.nodes[best]) ? i : best),
    0,
  );
const adj = city.nodes.map(() => []);
for (const [a, b, bridge] of city.edges) {
  const len = dist(city.nodes[a], city.nodes[b]);
  adj[a].push([b, len, bridge]);
  adj[b].push([a, len, bridge]);
}
// A* with a straight-line admissible heuristic. No remote routing service.
const cache = new Map();
export function route(start, end, stage) {
  const key = [start, end, stage].join("/");
  if (cache.has(key)) return cache.get(key);
  const prev = new Map(),
    g = new Map([[start, 0]]),
    open = new Set([start]),
    f = new Map([[start, 0]]);
  while (open.size) {
    let n,
      best = Infinity;
    for (const v of open)
      if (f.get(v) < best) {
        best = f.get(v);
        n = v;
      }
    if (n === end) {
      const path = [end],
        bridges = new Set();
      while (n !== start) {
        const [v, b] = prev.get(n);
        if (b) bridges.add(b);
        path.unshift(v);
        n = v;
      }
      const r = {
        length: g.get(end),
        path,
        bridges: [...bridges],
        minutes: Math.max(1, Math.ceil(g.get(end) / 400)),
      };
      cache.set(key, r);
      return r;
    }
    open.delete(n);
    for (const [v, len, bridge] of adj[n]) {
      if (stages[stage].includes(bridge)) continue;
      const d = g.get(n) + len;
      if (d >= (g.get(v) ?? Infinity)) continue;
      prev.set(v, [n, bridge]);
      g.set(v, d);
      f.set(v, d + dist(city.nodes[v], city.nodes[end]));
      open.add(v);
    }
  }
  cache.set(key, null);
  return null;
}
export function options(incident, available, stage) {
  return available
    .map((u) => ({ u, r: route(u.node, incident.node, stage) }))
    .filter((c) => c.r)
    .sort((a, b) => a.r.length - b.r.length);
}
export function validate(body) {
  if (
    !body ||
    body.v !== 1 ||
    !/^SOS-[A-F0-9]{12}$/.test(body.id) ||
    !types.includes(body.type) ||
    ![0, 1, 2].includes(body.priority) ||
    !Number.isInteger(body.people) ||
    body.people < 1 ||
    body.people > 99 ||
    !Number.isInteger(body.node) ||
    !city.nodes[body.node] ||
    !Number.isInteger(body.hops) ||
    body.hops < 0 ||
    body.hops >= 8 ||
    typeof body.name !== "string" ||
    !body.name.trim() ||
    body.name.length > 48 ||
    typeof body.note !== "string" ||
    body.note.length > 160
  )
    throw Error("Invalid AEGIS drill message or eight-hop limit reached.");
  const { id, type, priority, people, node, hops, name, note } = body;
  return {
    id,
    type,
    priority,
    people,
    node,
    hops: hops + 1,
    name,
    note,
    status: "waiting",
    age: 0,
  };
}
export function encode({ id, type, priority, people, node, hops, name, note }) {
  if (!id.startsWith("SOS-"))
    throw Error("Only created reports can be relayed.");
  if (hops >= 8) throw Error("Eight-hop limit reached.");
  return (
    "AEGIS1:" +
    JSON.stringify({ v: 1, id, type, priority, people, node, hops, name, note })
  );
}
export function decode(text) {
  if (!text.startsWith("AEGIS1:") || text.length > 1800)
    throw Error("Choose an AEGIS drill QR or message.");
  return validate(JSON.parse(text.slice(7)));
}
export function addReport(items, incoming) {
  if (items.some((x) => x.id === incoming.id))
    throw Error("Already received. Duplicate blocked.");
  return [incoming, ...items];
}
// Receipts are deliberately untrusted. They cannot reserve a local unit or resolve a case.
export function receipt(t) {
  const unit = t.unit || t.ack?.unit;
  const hops = t.unit ? 0 : t.ack?.hops;
  if (
    !t.id.startsWith("SOS-") ||
    !units.some((u) => u.id === unit) ||
    !Number.isInteger(hops) ||
    hops >= 8
  )
    throw Error("No forwardable receipt.");
  return "AEGIS-ACK1:" + JSON.stringify({ id: t.id, unit, hops });
}
export function acceptReceipt(items, code) {
  if (!code.startsWith("AEGIS-ACK1:") || code.length > 200)
    throw Error("Invalid receipt.");
  const { id, unit, hops } = JSON.parse(code.slice(11));
  if (
    !/^SOS-[A-F0-9]{12}$/.test(id) ||
    !units.some((u) => u.id === unit) ||
    !Number.isInteger(hops) ||
    hops < 0 ||
    hops >= 8
  )
    throw Error("Invalid receipt.");
  const t = items.find((t) => t.id === id);
  if (!t) throw Error("This device has no matching SOS.");
  if (t.ack || t.unit) throw Error("Already acknowledged on this device.");
  t.ack = { unit, hops: hops + 1 };
  return t;
}
