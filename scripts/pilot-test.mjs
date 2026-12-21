import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { create } from "../app/model.ts";
const dir = mkdtempSync(join(tmpdir(), "messmate-integration-"));
const env = {
  ...process.env,
  MESSMATE_DIR: dir,
  SWIGGY_MCP_TOKEN: "",
  NEXT_TELEMETRY_DISABLED: "1",
};
execFileSync(process.execPath, ["scripts/invites.mjs"], { env });
const codes = readFileSync(join(dir, "private.txt"), "utf8")
  .trim()
  .split(/\r?\n/)
  .map((x) => x.split(" ")[1]);
const day = create(Date.now());
const at = (n) => writeFileSync(join(dir, "now"), String(n));
at(day.start + 1000);
const clock = join(dir, "clock.cjs");
writeFileSync(
  clock,
  `const read=require('node:fs').readFileSync;Date.now=()=>Number(read(${JSON.stringify(join(dir, "now"))},'utf8'))`,
);
const port = 3679,
  url = "http://127.0.0.1:" + port;
const child = spawn(
  process.execPath,
  [
    "--require",
    clock,
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { env, windowsHide: true, stdio: "inherit" },
);
const json = async (payload, cookie = "", expected = 200) => {
  const r = await fetch(url + "/api/batch", {
    method: "POST",
    headers: {
      Origin: url,
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify(payload),
  });
  const body = await r.json();
  assert.equal(r.status, expected, JSON.stringify(body.error));
  return { body, cookie: r.headers.get("set-cookie")?.split(";")[0] };
};
const status = async (cookie) =>
  (await json({ cmd: { action: "refresh" } }, cookie)).body;
const input = (s, cmd) => ({
  day: s.day,
  version: s.version,
  stage: s.stage,
  sku: s.mine?.sku,
  waitlist: s.joined === 6,
  cmd,
  nonce: crypto.randomUUID(),
});
const send = async (cookie, cmd, expected = 200) =>
  json(input(await status(cookie), cmd), cookie, expected);
try {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw Error("Test service stopped");
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await wait(200);
  }
  const [staff, ...users] = await Promise.all(
    codes
      .slice(0, 10)
      .map(
        async (code) => (await json({ cmd: { action: "login", code } })).cookie,
      ),
  );
  const start = await status(users[0]);
  assert.equal(start.stage, "open");
  const joinSide = { action: "join", sku: 0, cap: 100 };
  const first = input(start, joinSide);
  await Promise.all(
    users
      .slice(0, 6)
      .map((c, i) => json(i ? input(start, joinSide) : first, c)),
  );
  await json(first, users[0]);
  await json({ ...first, cmd: { ...joinSide, sku: 2 } }, users[0], 409);
  assert.equal((await status(staff)).joined, 6);
  await send(users[0], { action: "change", sku: 2, cap: 100 });
  await send(users[6], joinSide);
  await send(users[7], joinSide);
  await send(users[8], joinSide, 409);
  at(day.cutoff);
  await send(users[1], { action: "leave" });
  assert.equal((await status(users[6])).position, 0);
  assert.equal((await status(users[7])).position, 1);
  const participants = [users[0], ...users.slice(2, 7)];
  const before = await Promise.all(participants.map(status));
  await Promise.all(
    participants.map((c, i) =>
      json(input(before[i], { action: "confirm" }), c),
    ),
  );
  assert.match((await status(users[7])).outcome, /before a seat opened/);
  assert.equal((await status(staff)).stage, "review");
  await send(users[0], { action: "accept" }, 409);
  await send(staff, { action: "accept" });
  at(day.pickup);
  await send(staff, { action: "ready" });
  assert.equal(
    (await status(staff)).bags.some((x) => x.code),
    false,
  );
  const { bag, code } = (await status(users[0])).mine;
  await send(staff, { action: "collect", bag, code });
  await send(staff, { action: "collect", bag, code }, 409);
  at(day.pickup + 900000);
  assert.equal((await status(users[2])).mine.code, undefined);
  assert.equal((await status(users[0])).mine.collected, true);
  console.log(
    "PASS: nine student sessions + staff, simultaneous reservations, retries, capacity, FIFO, parallel confirmations, collection, expiry",
  );
} finally {
  child.kill();
}
