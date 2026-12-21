import { act, advance, create, view, type Command, MAX, QUEUE } from "./model";
export function simulator() {
  let now = Date.now(),
    b = create(now, true);
  const join = (n: number) =>
    act(b, "peer" + n, { action: "join", sku: n % 3, cap: 140 }, now);
  join(1);
  join(2);
  let last = performance.now();
  return (
    cmd: Command | "refresh" | "fill" | "skip" | "drop" | "others" | "late",
  ) => {
    const next = performance.now();
    now += next - last;
    last = next;
    advance(b, now);
    if (cmd === "fill") {
      for (
        let i = 3;
        i <= 9 && b.seats.length + b.queue.length < MAX + QUEUE;
        i++
      )
        if (![...b.seats, ...b.queue].some((p) => p.user === "peer" + i))
          join(i);
      now = b.cutoff;
    } else if (cmd === "skip") now = b.stage === "open" ? b.cutoff : b.end;
    else if (cmd === "late") now = b.pickup + 900000;
    else if (cmd === "drop") {
      const other = b.seats.find((p) => p.user !== "me");
      if (other) act(b, other.user, { action: "leave" }, now);
    } else if (cmd === "others") {
      for (const p of b.seats)
        if (p.user !== "me" && !p.ok && b.stage === "confirm")
          act(b, p.user, { action: "confirm" }, now);
    } else if (cmd !== "refresh") act(b, "me", cmd, now, true);
    advance(b, now);
    return { ...view(b, "me", now, true), staff: false };
  };
}
