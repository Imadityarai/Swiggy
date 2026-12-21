import { useState } from "react";
import { DELIVERY, MIN, MAX } from "./model";
import { estimate } from "./estimate";
import type { Status } from "./useBatch";
export function Economics({ s }: { s: Status }) {
  const [payout, change] = useState(65);
  const actual = s.foodValue ?? 0;
  const count = s.joined;
  const current = estimate(count, actual, payout);
  const rupees = (n: number) => "₹" + Number(n.toFixed(2));
  return (
    <details className="economics" open={s.stage === "review"}>
      <summary>Batch economics</summary>
      <p>Illustrative costs · no revenue collected</p>
      <div className="row">
        <span>{count} sides · food value</span>
        <b>{rupees(actual)}</b>
      </div>
      <div className="row">
        <span>18% commission</span>
        <b>+{rupees(current.commission)}</b>
      </div>
      <div className="row">
        <span>Delivery · ₹{DELIVERY} each</span>
        <b>+{rupees(current.fees)}</b>
      </div>
      <div className="row">
        <span>Support & refund reserve</span>
        <b>−{rupees(current.cost)}</b>
      </div>
      <label htmlFor="payout">Rider payout · ₹{payout}</label>
      <input
        id="payout"
        type="range"
        min={45}
        max={105}
        step={5}
        value={payout}
        onChange={(e) => change(Number(e.target.value))}
      />
      <div className="row" aria-live="polite">
        <b>Projected contribution</b>
        <strong>
          {count < MIN || s.stage === "closed"
            ? "No dispatch"
            : rupees(current.margin)}
        </strong>
      </div>
      <small>
        With ₹80 sides at this payout, {MIN} students yield{" "}
        {rupees(estimate(MIN, 80 * MIN, payout).margin)} and {MAX} yield{" "}
        {rupees(estimate(MAX, 80 * MAX, payout).margin)}. Excludes fixed costs
        and displaced orders.
      </small>
    </details>
  );
}
