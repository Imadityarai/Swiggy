import { Economics } from "./Economics";
import { Users } from "lucide-react";
import { MAX, MIN, QUEUE } from "./model";
import { Discovery, Service } from "./Service";
import type { Status, Action } from "./useBatch";
export function BatchPanel({
  s,
  now,
  busy,
  demo,
  error,
  send,
}: {
  s?: Status;
  now: number;
  busy: boolean;
  demo: boolean;
  error: string;
  send: (a: Action) => void;
}) {
  const mine = s?.mine,
    staff = s?.staff,
    stage = s?.stage,
    early = s && now < s.start;
  const deadline =
    s &&
    (stage === "open"
      ? s.cutoff
      : stage === "confirm"
        ? s.end
        : stage === "review"
          ? s.end + 300000
          : stage === "ready"
            ? s.pickup + 900000
            : 0);
  const secs = Math.max(0, Math.ceil(((deadline || 0) - now) / 1000));
  const timer = [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");

  return (
    <aside>
      <div className="row">
        <h3>
          <Users />
          Dinner batch
        </h3>
        <span className="live">
          {demo
            ? "Demo"
            : !s || error.startsWith("Connection")
              ? "Offline"
              : "Shared"}
        </span>
      </div>
      <p>NIT Patna · Main Gate · 7:30 pm IST</p>
      {s && (
        <>
          <div className="row">
            <strong>
              {s.joined} of {MAX} joined
            </strong>
            <small>
              {s.waiting} of {QUEUE} waiting
            </small>
          </div>
          <div className="people" aria-hidden="true">
            {Array.from({ length: MAX }, (_, i) => (
              <span className={i < s.joined ? "taken" : "empty"} key={i}>
                {i < s.confirmed ? "✓" : i < s.joined ? i + 1 : "+"}
              </span>
            ))}
          </div>
          <div aria-live="polite" className="row">
            <strong>{s.confirmed} confirmed</strong>
            <small>{MIN} minimum</small>
          </div>
          {!!deadline && (
            <div className="row countdown">
              {early
                ? "Opens at 6:35 pm"
                : stage === "open"
                  ? "Join window"
                  : stage === "confirm"
                    ? "Confirm within"
                    : stage === "review"
                      ? "Kitchen review"
                      : "Collect within"}
              {!early && <b>{secs ? timer : "Updating…"}</b>}
            </div>
          )}
          {stage === "open" && !early && s.joined < MIN && (
            <small>
              {MIN - s.joined} more needed before reservations close
            </small>
          )}
          <small>
            {demo
              ? "Separate browser simulation. No pilot changes."
              : "Private concept test. No restaurant order, UPI payment or dispatch."}
          </small>
          <fieldset disabled={busy}>
            {(staff || (demo && mine)) &&
              !mine?.collected &&
              (staff || (stage !== "closed" && stage !== "done")) && (
                <Service s={s} send={send} demo={demo} />
              )}
            {!demo && s.signed && !staff && (
              <details>
                <summary>Campus poll</summary>
                <p>What would you actually choose tonight?</p>
                {["side", "snack", "mess"].map((choice, i) => (
                  <button
                    className="secondary"
                    key={choice}
                    onClick={() => send({ action: "vote", choice })}
                  >
                    {s.vote === choice ? "✓ " : ""}
                    {["₹92 side at the gate", "₹20 snack", "Mess meal only"][i]}
                  </button>
                ))}
                <small>
                  Optional. One response per invite, stored locally for up to 30
                  days.
                </small>
              </details>
            )}
          </fieldset>
          {(demo || staff) && <Economics s={s} />}
          <details open={demo}>
            <summary>Batch activity</summary>
            {s.logs.slice(0, 4).map((l, i) => (
              <small key={i}>{l}</small>
            ))}
          </details>
          {!demo && s.signed && <Discovery />}
        </>
      )}
      {!demo && (
        <footer>
          For a guided walkthrough, select Demo mode at the top left.
        </footer>
      )}
    </aside>
  );
}
