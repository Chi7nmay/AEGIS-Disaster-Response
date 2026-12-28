import assert from "node:assert/strict";
import {
  units,
  seeds,
  city,
  options,
  route,
  stages,
  validate,
  encode,
  decode,
  addReport,
  receipt,
  acceptReceipt,
  dist,
} from "./core.mjs";
import { allocate } from "./allocation.mjs";
for (let stage = 0; stage < stages.length; stage++) {
  for (const t of seeds)
    for (const u of units) {
      const r = route(u.node, t.node, stage);
      if (!r) {
        assert(stage === 5 && t.node !== 5682);
        continue;
      }
      assert.equal(r.path[0], u.node);
      assert.equal(r.path.at(-1), t.node);
      let sum = 0;
      for (let i = 1; i < r.path.length; i++) {
        const a = r.path[i - 1],
          b = r.path[i];
        assert(
          city.edges.some(
            ([v, w, bridge]) =>
              ((a === v && b === w) || (b === v && a === w)) &&
              !stages[stage].includes(bridge),
          ),
        );
        sum += dist(city.nodes[a], city.nodes[b]);
      }
      assert(Math.abs(sum - r.length) < 0.01);
      assert(!r.bridges.some((b) => stages[stage].includes(b)));
    }
  const { exact, greedy, result } = allocate(seeds, units, stage);
  assert(
    exact.valid &&
      exact.score >= greedy.reduce((s, c) => s + c.reward, 0) - 1e-6,
  );
  assert.equal(new Set(exact.set.map((c) => c.u.id)).size, exact.set.length);
  assert(result.mode.valid && Math.abs(result.total - 1) < 1e-8);
  assert(result.optimal >= 0 && result.optimal <= result.valid + 1e-8);
  console.log(
    stage,
    options(seeds[0], units, stage)
      .map(({ u, r }) => u.id + " " + Math.round(r.length) + " m")
      .join(", ") || "Isolated",
  );
}
const t = { ...seeds[0], name: "West • 🏫", id: "SOS-0123456789AB" };
let incoming = t;
for (let i = 1; i <= 8; i++) {
  incoming = decode(encode(incoming));
  assert.equal(incoming.hops, i);
}
assert.throws(() => encode(incoming));
assert.throws(() => decode("unrelated"));
assert.throws(() => decode(encode({ ...t, node: -1 })));
assert.throws(() => decode(encode({ ...t, people: 0 })));
assert.throws(() => decode(encode({ ...t, priority: 3 })));
assert.throws(() => addReport([t], incoming));
const first = decode(encode(t)),
  second = decode(encode(first));
second.unit = "R-01";
assert.throws(() => acceptReceipt([], receipt(second)));
acceptReceipt([first], receipt(second));
acceptReceipt([t], receipt(first));
assert.equal(t.ack.hops, 2);
assert.throws(() => acceptReceipt([t], receipt(first)));
console.log(
  "90 unit / report / flood combinations, allocation checks and relay checks passed",
);

import { roomKey, openRoom, seal, unseal } from "./transport.mjs";
const key = await openRoom(roomKey()),
  seen = new Map(),
  body = "AEGIS1:example";
const packet = await seal(key, body);
assert.equal(await unseal(key, packet, seen), body);
await assert.rejects(unseal(key, packet, seen));
await assert.rejects(unseal(await openRoom(roomKey()), packet, new Map()));
await assert.rejects(
  unseal(key, packet.slice(0, 32) + "AAAA" + packet.slice(36), new Map()),
);
const now = Date.now;
try {
  Date.now = () => now() + 360000;
  await assert.rejects(unseal(key, packet, new Map()));
} finally {
  Date.now = now;
}
console.log(
  "Encrypted room, duplicate, authentication and expiration checks passed",
);
