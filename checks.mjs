import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { create, act, advance, view } from "./app/model.ts";
process.env.MESSMATE_DIR = mkdtempSync(join(tmpdir(), "messmate-test-"));
execFileSync(process.execPath, ["scripts/invites.mjs"]);
const { login, logout, perform } = await import("./app/api/store.ts");
const [staff, ...students] = readFileSync(
  join(process.env.MESSMATE_DIR, "private.txt"),
  "utf8",
)
  .trim()
  .split(/\r?\n/)
  .map((line) => login(line.split(" ")[1]));
const start = create(Date.now()).start;
const reserve = { action: "join", sku: 0, cap: 100 };
const status = (id, now = start) =>
  perform(id, { cmd: { action: "refresh" } }, now);
function run(id, cmd, at = start) {
  const { version, day } = status(id, at);
  const payload = { version, day, nonce: crypto.randomUUID(), cmd };
  const result = perform(id, payload, at);
  assert.deepEqual(perform(id, payload, at), result);
  return result;
}
assert.throws(() => login("wrong"));
assert.throws(() => run(staff, reserve));
assert.throws(() => run("", reserve));
assert.throws(() => run(students[0], reserve, start - 1));
assert.throws(() => run(students[0], { ...reserve, cap: 90 }));
const stale = status(students[1]);
run(students[0], reserve);
assert.throws(() =>
  perform(
    students[1],
    { ...stale, cmd: reserve, nonce: crypto.randomUUID() },
    start,
  ),
);
for (const s of students.slice(1, 8)) run(s, reserve);
assert.throws(() => run(students[8], reserve));
assert.equal(status(students[0]).joined, 6);
assert.equal(status(students[7]).position, 2);
const t = start + 1200000;
for (const s of students.slice(0, 2)) run(s, { action: "leave" }, t);
assert.equal(status(students[7], t).position, 0);
run(students[2], { action: "confirm" }, t);
assert.equal(status(students[3], t).stage, "confirm");
for (const s of students.slice(3, 8)) run(s, { action: "confirm" }, t);
assert.equal(status(staff, t).stage, "review");
assert.throws(() => run(students[3], { action: "accept" }, t));
run(staff, { action: "accept" }, t);
run(staff, { action: "ready" }, t);
assert.equal(status(staff, t).bags.length, 6);
for (const s of students.slice(2, 8)) {
  const { bag, code } = status(s, t).mine;
  assert.match(code, /^\d{6}$/);
  assert.throws(() =>
    run(staff, { action: "collect", bag, code: "000000" }, t),
  );
  run(staff, { action: "collect", bag, code }, t);
  assert.throws(() => run(staff, { action: "collect", bag, code }, t));
}
assert.equal(status(staff, t).stage, "done");
run(students[3], { action: "vote", choice: "side" }, t);
run(students[3], { action: "vote", choice: "mess" }, t);
assert.equal(status(staff, t).results[0].n, 1);
assert.equal(status(staff, t).results[0].choice, "mess");
assert.equal(status(students[3], t).results.length, 0);
const reopened = await import("./app/api/store.ts?reopen");
assert.equal(
  reopened.perform(staff, { cmd: { action: "refresh" } }, t).stage,
  "done",
);
logout(students[2]);
assert.equal(status(students[2], t).signed, false);
for (const count of [3, 5, 6]) {
  const b = create(start);
  for (let i = 0; i < count; i++) act(b, "" + i, reserve, start);
  advance(b, t);
  if (count === 3) {
    assert.equal(b.stage, "closed");
    continue;
  }
  for (let i = 0; i < count - 1; i++) act(b, "" + i, { action: "confirm" }, t);
  advance(b, b.end);
  assert.equal(b.stage, count === 5 ? "closed" : "review");
  if (count === 6) {
    assert.equal(b.seats.length, 5);
    advance(b, b.end + 300000);
    assert.equal(b.stage, "closed");
  }
}
console.log(
  "Passed: multi-user reservations, concurrent versions, idempotency, limits, waitlist, partial confirmations, expiry, staff roles and one-use collection",
);
import { estimate } from "./app/estimate.ts";
assert.equal(estimate(5, 400, 65).margin, 20);
assert.equal(estimate(6, 480, 65).margin, 37);
assert.equal(estimate(5, 400, 85).margin, 0);
assert.equal(estimate(6, 520, 70).margin, 38);
const roster = create(start);
for (let i = 0; i < 6; i++) act(roster, String(i), reserve, start);
act(roster, "0", { action: "change", sku: 1, cap: 120 }, start);
assert.equal(view(roster, "0", start).mine.sku, 1);
assert.equal(view(roster, "0", start).joined, 6);
assert.throws(() =>
  act(roster, "0", { action: "change", sku: 2, cap: 100 }, t),
);
assert.throws(() => act(roster, "7", reserve, t));
for (let i = 0; i < 5; i++) act(roster, String(i), { action: "confirm" }, t);
advance(roster, roster.end);
assert.match(view(roster, "5", roster.end).outcome, /expired/);
assert.equal(Object.hasOwn(view(roster, "0", roster.end), "released"), false);
console.log(
  "Passed: pricing sensitivity, reservation edits, cutoff, private expiry notices",
);
