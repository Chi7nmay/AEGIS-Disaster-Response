import test from "node:test";
import assert from "node:assert/strict";
import { generate, sign } from "./src/sign.mjs";
import {
  create,
  acknowledge,
  accept,
  readMessage,
  csv,
  status,
  limits,
} from "./src/handoff.mjs";

const pair = await generate();
const fields = {
  site: "नगर भवन",
  qty: 24,
  item: "Drinking water",
  unit: "litres",
};
const q = await create(pair, fields);
const origin = await accept([], q, "origin");
const desk = await accept([], await readMessage(q.text), "desk");
const reply = await acknowledge(await generate(), desk[0], "Depot A");

test("acknowledgement does not imply delivery", async () => {
  assert.equal(desk[0].request.site, fields.site);
  assert.equal(status(origin[0]), "Awaiting receipt");
  const updated = await accept(origin, reply);
  assert.equal(status(updated[0]), "Receipt returned");
  assert.equal(status(updated[0], q.time + limits), "Expired");
  await assert.rejects(accept(updated, reply), /already logged/);
  await assert.rejects(accept(desk, q, "desk"), /Already logged/);
  await assert.rejects(acknowledge(pair, origin[0], "Desk"), /pending desk/);
});
test("rejects modified, invalid, future and stale packets", async () => {
  for (const text of [
    q.text.replace("litres", "bags"),
    "NASHIK-1",
    "[]",
    "x".repeat(1251),
  ])
    await assert.rejects(readMessage(text), /Invalid/);
  await assert.rejects(readMessage(q.text, q.time + limits), /expired/);
  await assert.rejects(readMessage(q.text, q.time - 300001), /Future/);
  await assert.rejects(accept(origin, reply, null, q.time + limits), /expired/);
  for (const qty of [0, 1.5, 10000, "1"])
    await assert.rejects(create(pair, { ...fields, qty }), /Invalid/);
});
test("binds receipt to exact request and checks local log", async () => {
  await assert.rejects(accept([], reply), /No matching/);
  const fake = await sign(
    pair,
    JSON.stringify([
      "SUPPLY-1",
      "receipt",
      q.id,
      Date.now(),
      "0".repeat(64),
      "Depot",
    ]),
  );
  await assert.rejects(
    accept(origin, await readMessage(fake)),
    /does not match/,
  );
});
test("CSV quotes text and guards spreadsheet formula prefixes", async () => {
  const r = await create(pair, { ...fields, site: '=A1,"example"' });
  assert.ok(
    csv(await accept([], r, "origin")).includes("'=A1," + '""example""'),
  );
});
