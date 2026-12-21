import { useState } from "react";
import { Action, Status } from "./useBatch";
import { bowls } from "./model";
export function Service({
  s,
  send,
  demo,
}: {
  s: Status;
  send: (a: Action) => void;
  demo: boolean;
}) {
  const [bag, choose] = useState(1),
    [code, enter] = useState("");
  return (
    <div className="service">
      <label>{demo ? "Demo controls" : "Staff console"}</label>
      {s.staff && (
        <>
          <p>
            {s.results?.map((x) => x.choice + " · " + x.n).join(" / ") ||
              "No poll responses"}
          </p>
          {s.bags.map((p, i) => (
            <small key={i}>
              #{p.bag ?? "–"} {bowls[p.sku].name}{" "}
              {p.collected ? "· Collected" : ""}
            </small>
          ))}
        </>
      )}
      {demo && s.stage === "open" && (
        <>
          <button onClick={() => send("fill")}>Fill seats & waitlist</button>
          <button onClick={() => send("skip")}>End join window</button>
        </>
      )}
      {demo && s.stage === "confirm" && (
        <>
          <button onClick={() => send("drop")}>Simulate dropout</button>
          <button onClick={() => send("others")}>Confirm other students</button>
          <button onClick={() => send("skip")}>End confirmations</button>
        </>
      )}
      {s.stage === "review" && (
        <button onClick={() => send({ action: "accept" })}>
          Accept as kitchen
        </button>
      )}
      {s.stage === "prep" && (
        <button onClick={() => send({ action: "ready" })}>
          Mark ready at gate
        </button>
      )}
      {["review", "prep"].includes(s.stage) && (
        <button onClick={() => send({ action: "reject" })}>
          Cancel service
        </button>
      )}
      {s.stage === "ready" && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send({
                action: "collect",
                bag: demo ? s.mine?.bag || 1 : bag,
                code,
              });
              enter("");
            }}
          >
            {!demo && (
              <input
                type="number"
                min={1}
                max={6}
                aria-label="Bag number"
                value={bag}
                onChange={(e) => choose(Number(e.target.value))}
              />
            )}
            <input
              required
              aria-label="Pickup code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              placeholder="6-digit pickup code"
              value={code}
              onChange={(e) => enter(e.target.value)}
            />
            <button>Verify collection</button>
          </form>
          {demo && <button onClick={() => send("late")}>Expire pickup</button>}
        </>
      )}
    </div>
  );
}
export function Discovery() {
  const [msg, show] = useState(""),
    [loading, wait] = useState(false);
  return (
    <div className="discovery">
      <button
        className="secondary"
        disabled={loading}
        onClick={async () => {
          wait(true);
          try {
            const res = await fetch("/api/food", {
              signal: AbortSignal.timeout(11000),
            });
            const data = await res.json();
            show(
              data.error ||
                data.restaurants
                  .map(
                    (r: { name: string; rating: string }) =>
                      r.name + " · " + r.rating,
                  )
                  .join(" / ") ||
                "No open kitchens returned.",
            );
          } catch {
            show("Discovery unavailable. Try Demo mode.");
          } finally {
            wait(false);
          }
        }}
      >
        {loading ? "Checking Swiggy…" : "Check nearby kitchens on Swiggy"}
      </button>
      <small>
        Read-only availability near NIT Patna. Pilot participation is
        unverified.
      </small>
      <p role="status">{msg}</p>
    </div>
  );
}
