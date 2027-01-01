import test from "node:test";
import assert from "node:assert/strict";
import {
  sites,
  edges,
  route,
  fleet,
  plan,
  options,
  decide,
  packet,
  frame,
  request,
  receive,
  decode,
  fresh,
} from "./engine.mjs";
test("directed paths across all closure combinations vs zero heuristic", () => {
  for (let i = 0; i < 8; i++)
    for (const { node } of fleet)
      for (const target of Object.values(sites)) {
        const blocked = [1, 2, 3].filter((x) => i & (1 << (x - 1)));
        const r = route(node, target, blocked);
        assert.equal(r?.meters, route(node, target, blocked, false)?.meters);
        if (!r) continue;
        assert.equal(r.path.at(-1), target);
        for (let j = 1; j < r.path.length; j++) {
          const [u, v] = r.path.slice(j - 1, j + 1);
          assert(
            edges.some(
              ([a, b, c, d]) =>
                !blocked.includes(c) &&
                ((a === u && b === v && d >= 0) ||
                  (b === u && a === v && d <= 0)),
            ),
          );
        }
      }
  assert.equal(route(-1, 1), null);
  assert.equal(route(1355, 660, [1, 2, 3]), null);
  assert(route(1355, 453, [1, 2, 3]));
});
test("expiry, corruption, wrong map, mistyped fields, duplicate, conflict", () => {
  const s = fresh(),
    t = s.items[0],
    p = packet(s, t);
  assert.throws(() => decode(p, s, t.until), /Expired/);
  assert.throws(() => decode(p.replace("Lotus", "Lotux"), s), /Corrupt/);
  assert.throws(() => decode(p, fresh("ABC")), /Wrong/);
  for (const [i, value] of [
    [0, "unknown"],
    [2, []],
    [3, "constructor"],
    [4, "abc"],
    [5, 100],
    [6, 9],
    [7, "a".repeat(141)],
    [8, 0],
    [10, ["x"]],
    [11, 8],
  ]) {
    assert.throws(() =>
      decode(frame(JSON.parse(p.slice(9)).with(i, value)), s),
    );
  }
  for (const invalid of ["", p.slice(0, -1), "水".repeat(301)])
    assert.throws(() => decode(invalid, s));
  assert.throws(() => receive(s, p, "Desk"), /Duplicate/);
  assert.throws(
    () => receive(s, packet(s, { ...t, count: 2 }), "Desk"),
    /Conflicting/,
  );
});
test("capacity, skills, occupied unit and no route", () => {
  const s = fresh(),
    t = s.items[0];
  assert.deepEqual(
    options(t, s).map((u) => u.reason),
    ["", "Skill mismatch", "Capacity exceeded"],
  );
  decide(s, t.id, "M1");
  assert.throws(() => decide(s, t.id, "M1"));
  assert.throws(() => decide(s, s.items[3].id, "M1"));
  decide(s, t.id, null);
  s.closed = [1, 2, 3];
  assert.throws(() => decide(s, t.id, "M1"));
});
test("local reply observations cannot reserve units", () => {
  const desk = fresh(),
    origin = fresh("RIVER", false),
    t = desk.items[0];
  origin.items.push({ ...t, role: "Shelter" });
  decide(desk, t.id, "M1");
  const p = packet(desk, t, true);
  assert.throws(() => receive(fresh(), p, "Desk"), /matching/);
  receive(origin, p);
  assert(!origin.items[0].unit);
  assert.throws(() => receive(origin, p), /Duplicate/);
  decide(desk, t.id, null);
  receive(origin, packet(desk, t, true));
  assert.throws(() => receive(origin, p), /Stale/);
  assert.equal(origin.items[0].reply[1], "Released");
});
test("joint allocation respects exclusivity, never below baseline", () => {
  for (const closed of [[], [1], [2], [1, 2, 3]]) {
    const s = fresh();
    s.closed = closed;
    const a = plan(s);
    assert(a.score >= plan(s, true).score);
    for (const [id, u] of a.set) decide(s, id, u);
  }
});
test("expiry releases locally without emitting an invalid receipt", () => {
  const s = fresh(),
    t = s.items[0];
  decide(s, t.id, "M1");
  decide(s, t.id, null, t.until);
  assert.equal(t.unit, null);
  assert.equal(t.event, null);
});
