import { Minus, Plus } from "lucide-react";
export function Budget({
  cap,
  change: budget,
}: {
  cap: number;
  change: (n: number) => void;
}) {
  const adjust = (
    <div className="row budget">
      <div>
        <strong>My budget</strong>
        <small>Includes tax and delivery</small>
      </div>
      <div className="step">
        <button
          aria-label="Lower budget"
          disabled={cap <= 80}
          onClick={() => budget(cap - 10)}
        >
          <Minus />
        </button>
        ₹{cap}
        <button
          aria-label="Raise budget"
          disabled={cap >= 140}
          onClick={() => budget(cap + 10)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
  return adjust;
}
