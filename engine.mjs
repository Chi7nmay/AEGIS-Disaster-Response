import map from "./map.json" with { type: "json" };
export const { points, edges, layers } = map;
export const sites = {
  "Lotus School": 660,
  "River Hall": 453,
  "Cedar Centre": 992,
  "Market Camp": 504,
  "West School": 908,
  "Hill Shelter": 639,
  "South Hall": 99,
};
export const needs = ["Medical", "Transport", "Supplies"];
export const fleet = [
  {
    id: "M1",
    name: "Medic 01",
    node: 1355,
    capacity: 6,
    skills: ["Medical", "Transport"],
  },
  {
    id: "T2",
    name: "Transit 02",
    node: 753,
    capacity: 16,
    skills: ["Transport", "Supplies"],
  },
  {
    id: "R3",
    name: "Relief 03",
    node: 1850,
    capacity: 4,
    skills: ["Medical", "Supplies"],
  },
];
export const crossings = ["Holkar", "Old Agra", "South cluster"];
const dist = (a, b) =>
  Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
const adj = points.map(() => []);
for (const [index, [a, b, h, d]] of edges.entries()) {
  if (d >= 0) adj[a].push([b, h, index]);
  if (d <= 0) adj[b].push([a, h, index]);
}
export function route(start, end, closed = [], heuristic = true, policy = {}) {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    !adj[start] ||
    !adj[end]
  )
    return null;
  const prev = [],
    g = [],
    open = new Map([[start, 0]]);
  g[start] = 0;
  while (open.size) {
    let n,
      f = Infinity;
    for (const [id, c] of open)
      if (c < f) {
        n = id;
        f = c;
      }
    if (n === end) {
      const path = [end];
      while (n !== start) {
        n = prev[n];
        path.push(n);
      }
      path.reverse();
      const meters = Math.round(
        path.slice(1).reduce((sum, id, i) => sum + dist(path[i], id), 0),
      );
      return { path, meters, cost: Math.round(g[end]) };
    }
    open.delete(n);
    for (const [v, h, id] of adj[n]) {
      if (h && closed.includes(h)) continue;
      if (policy.blocked?.includes(id)) continue;
      const penalty = policy.risk?.includes(id) ? 4 : 1;
      const z = g[n] + dist(n, v) * penalty;
      if (z >= (g[v] ?? Infinity)) continue;
      prev[v] = n;
      g[v] = z;
      open.set(v, z + (heuristic ? dist(v, end) : 0));
    }
  }
  return null;
}
export function options(t, s) {
  return fleet
    .map((u) => {
      const reason = s.policy?.off?.includes(u.id)
        ? "Off shift"
        : s.policy?.unready?.includes(u.id)
          ? "Not ready"
          : s.items.some((i) => i.id !== t.id && i.unit === u.id)
            ? "Already assigned"
            : !u.skills.includes(t.need)
              ? "Skill mismatch"
              : u.capacity < t.count
                ? "Capacity exceeded"
                : "";
      const r = reason
        ? null
        : route(u.node, sites[t.site], s.closed, true, s.policy);
      return { ...u, r, reason: reason || (r ? "" : "No open route") };
    })
    .sort((a, b) => (a.r?.cost ?? Infinity) - (b.r?.cost ?? Infinity));
}
export function plan(s, greedy = false, now = Date.now()) {
  const tasks = s.items
    .filter((t) => t.role === "Desk" && !t.unit && t.until > now)
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        a.created - b.created ||
        a.id.localeCompare(b.id),
    );
  let states = new Map([[0, { score: 0, set: [] }]]);
  for (const t of tasks) {
    const choices = options(t, s).filter((x) => x.r);
    const next = greedy ? new Map() : new Map(states);
    for (const [mask, val] of states) {
      let added = false;
      for (const u of choices) {
        const bit = 1 << fleet.findIndex((i) => i.id === u.id);
        if (bit & mask) continue;
        const score =
          val.score +
          [120, 70, 40][t.priority] +
          Math.min(20, Math.floor((now - t.created) / 60000)) -
          Math.min(30, u.r.cost / 100) +
          (s.policy?.fair
            ? Math.min(20, Math.floor((now - t.created) / 60000))
            : 0);
        if (score > (next.get(mask | bit)?.score ?? -Infinity))
          next.set(mask | bit, { score, set: [...val.set, [t.id, u.id]] });
        added = true;
        if (greedy) break;
      }
      if (greedy && !added) next.set(mask, val);
    }
    states = next;
  }
  return [...states.values()].sort((a, b) => b.score - a.score)[0];
}
export const uid = () => crypto.randomUUID();
export function request(
  site,
  need,
  count,
  priority,
  note = "",
  now = Date.now(),
) {
  return {
    id: uid(),
    site,
    need,
    count,
    priority,
    note,
    created: now,
    until: now + 3600000,
  };
}
const fail = (m) => {
  throw Error(m);
};
export function base(t) {
  return [
    t.id,
    t.site,
    t.need,
    t.count,
    t.priority,
    t.note,
    t.created,
    t.until,
  ];
}
// Simple error detector for accidental edits, never identity verification.
export function frame(fields) {
  const text = JSON.stringify(fields);
  let sum = 2166136261;
  for (const octet of new TextEncoder().encode(text))
    sum = Math.imul(sum ^ octet, 16777619);
  return (sum >>> 0).toString(16).padStart(8, "0") + "|" + text;
}
export function packet(s, t, receipt = false) {
  return frame([
    "NASHIK-1",
    s.drill,
    ...base(t),
    receipt ? (t.role === "Desk" ? t.event : t.reply) : null,
    t.role === "Courier" ? (receipt ? t.back : t.hops) : 0,
  ]);
}
export function decode(text, s, now = Date.now()) {
  if (
    typeof text !== "string" ||
    text.length > 900 ||
    new TextEncoder().encode(text).length > 900
  )
    fail("Invalid size");
  let a;
  try {
    a = JSON.parse(text.slice(9));
  } catch {
    fail("Unreadable message");
  }
  if (frame(a) !== text) fail("Corrupt message. Request the original.");
  if (
    !Array.isArray(a) ||
    a.length !== 12 ||
    a[0] !== "NASHIK-1" ||
    a[1] !== s.drill
  )
    fail("Wrong drill, version or map");
  const [
    ,
    ,
    id,
    site,
    need,
    count,
    priority,
    note,
    created,
    until,
    event,
    hops,
  ] = a;
  if (
    typeof id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      id,
    ) ||
    typeof site !== "string" ||
    !Object.hasOwn(sites, site) ||
    !needs.includes(need) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 99 ||
    ![0, 1, 2].includes(priority) ||
    typeof note !== "string" ||
    note.length > 140 ||
    !Number.isSafeInteger(created) ||
    created > now + 60000 ||
    until !== created + 3600000 ||
    !Number.isInteger(hops) ||
    hops < 0 ||
    hops >= 8
  )
    fail("Invalid request or hop limit");
  if (until <= now) fail("Expired request");
  if (
    event !== null &&
    (!Array.isArray(event) ||
      event.length !== 4 ||
      !Number.isSafeInteger(event[0]) ||
      event[0] < 1 ||
      !["Assigned", "Released"].includes(event[1]) ||
      !fleet.some((u) => u.id === event[2]) ||
      !Number.isSafeInteger(event[3]) ||
      event[3] < created - 60000 ||
      event[3] > now + 60000 ||
      event[3] >= until)
  )
    fail("Invalid reply");
  return {
    id,
    site,
    need,
    count,
    priority,
    note,
    created,
    until,
    event,
    hops: hops + 1,
  };
}
export function receive(s, text, role, now = Date.now()) {
  const q = decode(text, s, now),
    t = s.items.find((x) => x.id === q.id);
  if (t && JSON.stringify(base(t)) !== JSON.stringify(base(q)))
    fail("Conflicting request. Check desk ledger.");
  if (q.event) {
    if (!t || !["Shelter", "Courier"].includes(t.role))
      fail("No matching local request");
    if (t.reply) {
      if (q.event[0] === t.reply[0])
        fail(
          JSON.stringify(q.event) === JSON.stringify(t.reply)
            ? "Duplicate reply"
            : "Conflicting reply",
        );
      if (q.event[0] < t.reply[0]) fail("Stale reply");
    }
    t.reply = q.event;
    t.back = q.hops;
  } else {
    if (t) fail("Duplicate request");
    if (!["Courier", "Desk"].includes(role)) fail("Choose destination role");
    if (s.items.length >= 80) fail("Log full. Export and reset.");
    s.items.unshift({ ...q, role });
  }
  return q.id;
}
export function decide(s, id, unit, now = Date.now()) {
  const t = s.items.find((x) => x.id === id);
  if (!t || t.role !== "Desk") fail("Desk only");
  if (
    unit &&
    (t.until <= now ||
      t.unit ||
      !options(t, s).some((u) => u.id === unit && u.r))
  )
    fail("Assignment unavailable");
  if (!unit && !t.unit) fail("No assignment");
  // An expired request cannot carry a new reply. Free the unit locally.
  if (!unit && now >= t.until) {
    t.unit = null;
    t.event = null;
    return;
  }
  t.event = [
    (t.event?.[0] || 0) + 1,
    unit ? "Assigned" : "Released",
    unit || t.unit,
    now,
  ];
  t.unit = unit;
}
export function fresh(drill = "RIVER", demo = true) {
  const now = Date.now();
  const items = demo
    ? [
        [
          "Lotus School",
          "Medical",
          5,
          0,
          "First aid supplies requested at the east entrance.",
        ],
        [
          "River Hall",
          "Transport",
          12,
          1,
          "Group waiting inside the main hall.",
        ],
        [
          "Market Camp",
          "Supplies",
          3,
          1,
          "Drinking water for three volunteers.",
        ],
        ["Cedar Centre", "Medical", 2, 2, "First aid assessment requested."],
      ].map((row, i) => ({
        ...request(...row, now - 60000 * (i + 2)),
        role: "Desk",
        demo: true,
      }))
    : [];
  return {
    items,
    drill,
    closed: [],
    selected: items[0]?.id,
    events: [],
    trials: [],
    rev: uid(),
  };
}

// Search for a distinct crossing plan. This does not enumerate every possible detour.
export function crossingAlternative(start, end, s, chosen) {
  const used = new Set();
  for (let i = 1; i < chosen.path.length; i++) {
    const row = adj[chosen.path[i - 1]].find(([v]) => v === chosen.path[i]);
    if (row?.[1]) used.add(row[1]);
  }
  return [...used]
    .map((h) => ({
      h,
      path: route(start, end, [...s.closed, h], true, s.policy),
    }))
    .filter((a) => a.path)
    .sort((a, b) => a.path.cost - b.path.cost)[0];
}
