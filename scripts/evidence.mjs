import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import { create, advance, MIN } from "../app/model.ts";

// This report never prints invite identifiers, dish choices by user or pickup codes.
const db = new DatabaseSync(
  resolve(process.env.MESSMATE_DIR || ".pilot", "pilot.sqlite"),
  { readOnly: true },
);
const now = Date.now();
const today = create(now).day;
const choices = { side: 0, snack: 0, mess: 0 };
const visits = new Map();
let locked = 0,
  confirmed = 0,
  collected = 0,
  noShows = 0,
  recorded = 0;
db.exec("BEGIN");
for (const row of db
  .prepare(
    "SELECT choice, count(*) n FROM responses WHERE day>date(?,'-30 days') AND day<=? GROUP BY choice",
  )
  .all(today, today)) {
  if (Object.hasOwn(choices, row.choice)) choices[row.choice] = row.n;
}
const days = db
  .prepare(
    "SELECT body FROM batches WHERE day>date(?,'-30 days') AND day<=? ORDER BY day",
  )
  .all(today, today);
db.exec("COMMIT");
db.close();
for (const row of days) {
  const b = JSON.parse(row.body);
  advance(b, now);
  if (
    now < b.pickup + 900000 ||
    (!b.logs.some((e) => e === "Student joined") && !b.seats.length)
  )
    continue;
  recorded++;
  const roster = b.seats.filter((p) => p.ok && p.bag);
  if (roster.length >= MIN) locked++;
  for (const p of roster) {
    confirmed++;
    if (p.collected) {
      collected++;
      const history = visits.get(p.user) ?? [];
      history.push(b.pickup);
      visits.set(p.user, history);
    } else if (b.reason === "Collection window ended") noShows++;
  }
}
const week = 7 * 86400000;
const eligible = Array.from(visits.values()).filter(
  (v) => v[0] + week + 900000 <= now,
);
const repeats = eligible.filter((v) => v.length > 1 && v[1] - v[0] <= week);
console.log(
  JSON.stringify(
    {
      windowEndingIST: today,
      days: 30,
      poll: {
        responses: Object.values(choices).reduce((a, b) => a + b, 0),
        ...choices,
      },
      completedWindowsWithActivity: recorded,
      lockedBatches: locked,
      confirmedSeatsInLockedBatches: confirmed,
      verifiedCollections: collected,
      unclaimedAtGate: noShows,
      repeatCollection: {
        firstCollectorsWithFullWeek: eligible.length,
        returnedWithinSevenDays: repeats.length,
      },
      caution:
        "Include separately logged zero-interest nights in the pilot denominator. No paid orders or verified student identities. Exclude staff rehearsals before reporting.",
    },
    null,
    2,
  ),
);
