import type { Status } from "./useBatch";
export function Journey({ s }: { s: Status }) {
  if (!s.mine || s.stage === "closed" || s.position) return null;
  const steps = ["Reserve", "Confirm", "Kitchen", "Pickup"];
  const active = s.mine.collected
    ? 4
    : s.stage === "open"
      ? 0
      : s.stage === "confirm" && !s.mine.ok
        ? 1
        : s.stage === "ready"
          ? 3
          : 2;
  return (
    <ol className="journey" aria-label="Your dinner progress">
      {steps.map((text, i) => (
        <li
          key={text}
          aria-current={i === active ? "step" : undefined}
          className={i <= active ? "past" : ""}
        >
          {i < active ? "✓ " : ""}
          {text}
        </li>
      ))}
    </ol>
  );
}
