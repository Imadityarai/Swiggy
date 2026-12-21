export const menus = [
  "Aloo jeera, rice & roti",
  "Dal, rice & paneer",
  "Rajma & jeera rice",
];
export const bowls = [
  { name: "Paneer bhurji", portion: "180 g", veg: true, price: 80 },
  { name: "Dal makhani & raita", portion: "200 g", veg: true, price: 100 },
  { name: "Egg curry", portion: "2 eggs", veg: false, price: 80 },
  { name: "Kadai mushroom", portion: "200 g", veg: true, price: 120 },
];
export const DELIVERY = 8;
export const bill = (sku: number) => {
  const food = bowls[sku].price,
    tax = food / 20;
  return { food, tax, delivery: DELIVERY, total: food + tax + DELIVERY };
};
export const MIN = 5,
  MAX = 6,
  QUEUE = 2;
export type Stage =
  "open" | "confirm" | "review" | "prep" | "ready" | "closed" | "done";
type Person = {
  user: string;
  sku: number;
  ok: boolean;
  bag?: number;
  code?: string;
  collected?: boolean;
};
export type Batch = {
  day: string;
  start: number;
  cutoff: number;
  end: number;
  pickup: number;
  stage: Stage;
  seats: Person[];
  queue: Person[];
  logs: string[];
  reason: string;
  version: number;
  released?: Record<string, string>;
};
export function create(now: number, demo = false): Batch {
  const day = new Date(now + 19800000).toISOString().slice(0, 10);
  const start = demo ? now : Date.parse(day + "T18:35:00+05:30");
  return {
    day,
    start,
    cutoff: start + 1200000,
    end: start + 1500000,
    pickup: start + 3300000,
    stage: "open",
    seats: [],
    queue: [],
    logs: [],
    reason: "",
    version: 0,
  };
}
export class Rule extends Error {}
function check(condition: unknown, msg: string): asserts condition {
  if (!condition) throw new Rule(msg);
}
function log(b: Batch, line: string) {
  b.logs = [line, ...b.logs].slice(0, 12);
  b.version++;
}
function close(b: Batch, why: string) {
  b.stage = "closed";
  b.reason = why;
  for (const p of b.queue)
    release(b, p, "The batch closed before a seat opened. No charge.");
  b.queue = [];
  for (const p of b.seats) delete p.code;
  log(b, why);
}
function release(b: Batch, p: Person, reason: string) {
  (b.released ??= {})[p.user] = reason;
}
function lock(b: Batch) {
  for (const p of b.queue)
    release(b, p, "The batch locked before a seat opened. No charge.");
  b.stage = "review";
  b.queue = [];
  b.seats.forEach((p, i) => (p.bag = i + 1));
  log(b, "All shares confirmed · awaiting kitchen");
}
export function advance(b: Batch, now: number) {
  if (b.stage === "open" && now >= b.cutoff) {
    if (b.seats.length < MIN) return close(b, "Too few students joined");
    b.stage = "confirm";
    log(b, "Confirmation window opened");
  }
  if (b.stage === "confirm" && now >= b.end) {
    const confirmed = b.seats.filter((p) => p.ok);
    if (confirmed.length < MIN) return close(b, "Too few confirmations");
    for (const p of b.seats)
      if (!p.ok) release(b, p, "Your confirmation expired. No charge.");
    b.seats = confirmed;
    lock(b);
  }
  if (b.stage === "review" && now >= b.end + 300000)
    close(b, "Kitchen acceptance timed out");
  if (b.stage === "prep" && now >= b.pickup + 600000)
    close(b, "Handoff delayed beyond cutoff");
  if (b.stage === "ready" && now >= b.pickup + 900000)
    close(b, "Collection window ended");
}
export type Command =
  | { action: "join" | "change"; sku: number; cap: number }
  | { action: "leave" | "confirm" | "accept" | "ready" | "reject" }
  | { action: "collect"; bag: number; code: string };
function pin() {
  const x = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(100000 + (x % 900000));
}
export function act(
  b: Batch,
  user: string,
  c: Command,
  now: number,
  operator = false,
) {
  advance(b, now);
  const me = b.seats.find((p) => p.user === user),
    waiting = b.queue.find((p) => p.user === user);
  const active = b.stage === "open" || b.stage === "confirm";
  if (c.action === "join" || c.action === "change") {
    check(active && now >= b.start, "Outside the dinner window");

    check(
      Number.isInteger(c.sku) &&
        bowls[c.sku] &&
        Number.isInteger(c.cap) &&
        c.cap <= 140 &&
        bill(c.sku).total <= c.cap,
      "Check your budget and side",
    );
    if (c.action === "change") {
      const current = me ?? waiting;
      check(current && b.stage === "open", "Changes close at 6:55 pm");
      current.sku = c.sku;
      log(b, "Side updated · place kept");
      return;
    }
    check(!me && !waiting, "Already joined");
    check(b.stage === "open", "Reservations closed at 6:55 pm");
    const p = { user, sku: c.sku, ok: false };
    if (b.seats.length < MAX) {
      b.seats.push(p);
      log(b, "Student joined");
    } else {
      check(b.queue.length < QUEUE, "Waitlist full");
      b.queue.push(p);
      log(b, "Student joined waitlist");
    }
  } else if (c.action === "leave") {
    check(active && (me || waiting), "Reservation already locked");
    b.queue = b.queue.filter((p) => p.user !== user);
    b.seats = b.seats.filter((p) => p.user !== user);
    log(b, "Reservation released");
    if (me && b.queue.length) {
      b.seats.push(b.queue.shift()!);
      log(b, "Next student invited to confirm");
    }
    if (
      b.stage === "confirm" &&
      b.seats.length >= MIN &&
      b.seats.every((p) => p.ok)
    )
      lock(b);
  } else if (c.action === "confirm") {
    check(
      b.stage === "confirm" && me && !me.ok,
      "No share awaiting confirmation",
    );
    me.ok = true;
    log(b, "One share confirmed");
    if (b.seats.length >= MIN && b.seats.every((p) => p.ok)) lock(b);
  } else {
    check(operator, "Staff access required");
    if (c.action === "reject") {
      check(
        ["review", "prep", "ready"].includes(b.stage) &&
          !b.seats.some((p) => p.collected),
        "Cannot cancel this batch",
      );
      close(b, "Staff cancelled service");
    } else if (c.action === "accept") {
      check(b.stage === "review", "Batch is not awaiting approval");
      b.stage = "prep";
      log(b, "Kitchen accepted the batch");
    } else if (c.action === "ready") {
      check(b.stage === "prep", "Kitchen has not accepted");
      b.stage = "ready";
      const issued = new Set<string>();
      for (const p of b.seats) {
        do {
          p.code = pin();
        } while (issued.has(p.code));
        issued.add(p.code);
      }
      log(b, "Staff marked bags ready");
    } else if (c.action === "collect") {
      const person = b.seats.find((p) => p.bag === c.bag);
      check(
        b.stage === "ready" &&
          person &&
          !person.collected &&
          person.code &&
          person.code === c.code,
        "Invalid or used pickup code",
      );
      person.collected = true;
      delete person.code;
      log(b, "Bag collected");
      if (b.seats.every((p) => p.collected)) b.stage = "done";
    } else throw new Rule("Unknown action");
  }
}
export function view(b: Batch, user: string, now: number, staff = false) {
  const p =
    b.seats.find((p) => p.user === user) ??
    b.queue.find((p) => p.user === user);
  const { seats, queue, released, ...summary } = b;
  return {
    ...summary,
    outcome: released?.[user],
    foodValue: staff
      ? seats.reduce((v, p) => v + bill(p.sku).food, 0)
      : undefined,
    now,
    staff,
    joined: seats.length,
    waiting: queue.length,
    position: queue.findIndex((p) => p.user === user) + 1,
    confirmed: seats.filter((p) => p.ok).length,
    mine: p
      ? {
          sku: p.sku,
          ok: p.ok,
          bag: p.bag,
          code: p.code,
          collected: p.collected,
        }
      : null,
    bags: staff
      ? seats.map((p) => ({ bag: p.bag, sku: p.sku, collected: p.collected }))
      : [],
  };
}
export type Snapshot = ReturnType<typeof view>;
