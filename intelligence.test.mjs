import test from "node:test";
import assert from "node:assert/strict";
import { sign, check, generate, share } from "./src/sign.mjs";
import { options, route, edges, sites, fleet, fresh, plan } from "./engine.mjs";
import { forecast } from "./src/inference.mjs";
import card from "./models/forecast.json" with { type: "json" };
test("signed handoff requires pin, rejects tampering, replay and downgrade", async () => {
  const pair = await generate(),
    pin = await share(pair),
    text = await sign(pair, "drill");
  const v = await check(text, [pin], [], true);
  assert.equal(v.payload, "drill");
  await assert.rejects(check(text, [], [], true));
  await assert.rejects(
    check(text.replace("drill", "altered"), [pin], [], true),
  );
  await assert.rejects(check(text, [pin], [v.id], true));
  await assert.rejects(check("plain", [pin], [], true));
});
test("risk penalty matches weighted Dijkstra and closures mask weighted edges", () => {
  const start = fleet[0].node,
    end = sites["Lotus School"];
  const risk = edges.flatMap((e, i) => (e[2] === 1 ? [i] : []));
  const p = { risk };
  const r = route(start, end, [], true, p);
  assert.deepEqual(r.cost, route(start, end, [], false, p).cost);
  assert.equal(
    route(start, end, [], true, { blocked: risk }).meters,
    route(start, end, [1]).meters,
  );
  const s = fresh();
  s.policy = { off: ["M1"], unready: ["R3"], fair: true };
  assert.equal(options(s.items[0], s).filter((u) => u.r).length, 0);
  assert.ok(plan(s).set.every(([, u]) => u === "T2"));
});
test("browser fallback and historical input integrity", () => {
  for (const row of card.replay)
    for (const [h, m] of Object.entries(card.models)) {
      assert.equal(row.features.length, card.features.length);
      const result = forecast(m, row.features);
      assert.equal(result.name, h === "6" ? "RF" : "Persistence");
      assert.ok(Number.isFinite(result.value));
    }
});
import { crossingAlternative } from "./engine.mjs";
test("Lotus School has an alternative when Holkar goes down", () => {
  const s = fresh(),
    start = fleet[0].node,
    end = sites["Lotus School"];
  const alt = crossingAlternative(start, end, s, route(start, end));
  assert.equal(alt.h, 1);
  assert.equal(alt.path.meters, route(start, end, [1]).meters);
});
