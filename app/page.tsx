"use client";
import { Journey } from "./Journey";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Clock3,
  RotateCcw,
  Soup,
  MapPin,
  FlaskConical,
} from "lucide-react";
import { bill, bowls, menus, MAX, QUEUE } from "./model";
import { useBatch } from "./useBatch";
import { BatchPanel } from "./BatchPanel";
import { Budget } from "./Budget";

export default function Home() {
  const [demo, switchMode] = useState(false),
    [run, restart] = useState(0);
  return (
    <>
      <header>
        <nav>
          <button
            aria-pressed={demo}
            className="mode"
            onClick={() => switchMode(!demo)}
          >
            <FlaskConical size={17} />
            {demo ? "Exit demo" : "Demo mode"}
          </button>
          <div className="logo">
            <i>
              <Soup />
            </i>
            MessMate
          </div>
          <span className="location">
            <MapPin size={17} />
            NIT Patna
          </span>
          {demo ? (
            <button className="reset" onClick={() => restart(run + 1)}>
              <RotateCcw size={16} />
              Reset
            </button>
          ) : (
            <b className="pilot">Campus pilot</b>
          )}
        </nav>
      </header>
      <Dinner key={String(demo) + run} demo={demo} />
    </>
  );
}
const titles = {
  open: "Finding your group",
  confirm: "Confirm your share",
  review: "Awaiting kitchen",
  prep: "In preparation",
  ready: "Ready at Main Gate",
  closed: "Batch closed",
  done: "All bags collected",
};
function Dinner({ demo }: { demo: boolean }) {
  const { data: s, busy, error, send, now } = useBatch(demo);
  const [menu, pick] = useState(0),
    [browse, open] = useState(false),
    [cap, budget] = useState(100),
    [veg, filter] = useState(false);
  const [edit, editing] = useState(false);
  const [key, enter] = useState("");
  const options = [
    [0, 1, 2, 3],
    [2, 3, 1],
    [1, 0, 3, 2],
  ][menu].filter((i) => (!veg || bowls[i].veg) && bill(i).total <= cap);
  const mine = s?.mine,
    stage = s?.stage ?? "open",
    staff = s?.staff,
    active =
      !!s &&
      ((stage === "open" && now < s.cutoff) ||
        (stage === "confirm" && now < s.end));
  const full = !!s && s.joined >= MAX,
    early = !!s && now < s.start;
  const changing = !!mine && edit && stage === "open" && active;
  const adjust = <Budget cap={cap} change={budget} />;
  const login = (
    <form
      className="login"
      onSubmit={(e) => {
        e.preventDefault();
        send({ action: "login", code: key });
        enter("");
      }}
    >
      <input
        type="password"
        autoComplete="off"
        required
        placeholder="Private access code"
        aria-label="Private access code"
        value={key}
        onChange={(e) => enter(e.target.value)}
      />
      <button>Sign in</button>
    </form>
  );
  return (
    <main>
      <section>
        <div className="hero">
          <label>
            <Clock3 size={15} />
            7:30 PM · MAIN GATE
          </label>
          <h1>
            Keep dinner.
            <br />
            <em>Add a side.</em>
          </h1>
          <p>Share delivery with hostel mates.</p>
        </div>
        <article>
          <div className="row">
            <label>
              {demo ? "DEMO · SIMULATED" : "PILOT · RESERVATIONS ONLY"}
            </label>
            <small>₹0 charged</small>
          </div>
          {error && (
            <div role="alert" className="notice">
              {error}
              <button className="link" onClick={() => send("refresh")}>
                Refresh status
              </button>
            </div>
          )}
          <fieldset disabled={busy}>
            {!s && !error && <p>Connecting to the campus pilot…</p>}
            {s?.outcome && (
              <p role="status" className="notice">
                {s.outcome}
              </p>
            )}
            {s && !s.outcome && stage !== "open" && !mine && !staff && (
              <p className="notice">
                Reservations closed for today. Preview the menu or use Demo mode
                to try the full flow.
              </p>
            )}
            {s &&
              (!mine || changing) &&
              !staff &&
              (!browse ? (
                <>
                  <h2>What’s on the mess menu?</h2>
                  {menus.map((m, i) => (
                    <button
                      key={m}
                      aria-pressed={menu === i}
                      className={"option " + (menu === i ? "active" : "")}
                      onClick={() => pick(i)}
                    >
                      <span className="radio">
                        {menu === i && <Check size={14} />}
                      </span>
                      {m}
                    </button>
                  ))}
                  {adjust}
                  <button className="cta" onClick={() => open(true)}>
                    Find sides within my budget <ArrowRight />
                  </button>
                </>
              ) : (
                <>
                  <div className="row">
                    <h2>{changing ? "Change your side" : "Pick a side"}</h2>
                    <button
                      className={"chip " + (veg ? "active" : "")}
                      aria-pressed={veg}
                      onClick={() => filter(!veg)}
                    >
                      Veg only
                    </button>
                  </div>
                  <small>
                    One sample kitchen ·{" "}
                    {changing
                      ? "Keep your place"
                      : stage !== "open" || !active || early
                        ? "Preview"
                        : full
                          ? "Join the waitlist"
                          : "Reserve one side"}{" "}
                    · ₹8 delivery
                  </small>
                  {!changing && full && s.waiting === QUEUE && (
                    <p role="status">
                      All seats and waitlist places are taken.
                    </p>
                  )}
                  {!options.length && (
                    <p className="notice">
                      No sides fit this selection. Adjust your budget or filter.
                    </p>
                  )}
                  {options.map((i) => (
                    <button
                      key={i}
                      disabled={
                        stage !== "open" ||
                        !active ||
                        early ||
                        (!demo && !s.signed) ||
                        (!changing && full && s.waiting >= QUEUE)
                      }
                      className="option"
                      onClick={() => {
                        send({
                          action: changing ? "change" : "join",
                          sku: i,
                          cap,
                        });
                        editing(false);
                      }}
                    >
                      <span>
                        {bowls[i].name}
                        <small>
                          {bowls[i].portion} ·{" "}
                          {bowls[i].veg ? "Veg" : "Non-veg"} · ₹{bill(i).food} +
                          ₹{bill(i).tax} tax + ₹8
                        </small>
                      </span>
                      <b className="price">
                        ₹{bill(i).total}
                        <ArrowRight size={16} />
                      </b>
                    </button>
                  ))}
                  {early && (
                    <p>
                      Reservations open at 6:35 pm IST. Try Demo mode anytime.
                    </p>
                  )}
                  {!demo && !s.signed && active && !early && login}
                  {adjust}
                  <button
                    className="link"
                    onClick={() => {
                      editing(false);
                      open(false);
                    }}
                  >
                    <ArrowLeft size={16} />
                    {changing ? "Keep my current side" : "Change dinner"}
                  </button>
                </>
              ))}
            {s && !changing && (mine || staff) && (
              <>
                <Journey s={s} />
                <h2 aria-live="polite">
                  {mine?.collected
                    ? "Collected"
                    : s.position
                      ? "Waitlist #" + s.position
                      : titles[stage]}
                </h2>
                {stage === "closed" && (
                  <p>
                    {s.reason}. No money was taken. The next slot opens tomorrow
                    at 6:35 pm IST.
                  </p>
                )}

                {mine && (
                  <>
                    <p>
                      {bowls[mine.sku].name} · ₹{bill(mine.sku).total} including
                      tax and delivery
                    </p>
                    {stage === "open" && (
                      <p>
                        At least five students must join. Confirm your own share
                        between 6:55 and 7:00 pm IST.
                      </p>
                    )}
                    {s.position > 0 && (
                      <p>
                        Stay on this page. If a seat opens, you’ll need to
                        confirm before the cutoff.
                      </p>
                    )}
                    {stage === "confirm" && active && !s.position && (
                      <>
                        <div className="receipt">
                          {Object.entries(bill(mine.sku)).map(([k, v]) => (
                            <div className="row" key={k}>
                              {k}
                              <b>₹{v}</b>
                            </div>
                          ))}
                        </div>
                        {mine.ok ? (
                          <p className="green">
                            Your share is confirmed. Waiting for the group.
                          </p>
                        ) : (
                          <button
                            className="cta"
                            onClick={() => send({ action: "confirm" })}
                          >
                            Confirm ₹{bill(mine.sku).total} · No charge
                          </button>
                        )}
                      </>
                    )}
                    {stage === "open" && active && (
                      <button
                        className="secondary"
                        onClick={() => {
                          open(true);
                          editing(true);
                        }}
                      >
                        Change side
                      </button>
                    )}
                    {stage === "review" && (
                      <p>
                        All remaining students confirmed. The kitchen must
                        accept by 7:05 pm IST.
                      </p>
                    )}
                    {stage === "prep" && (
                      <p>
                        Bag #{mine.bag} is being prepared. Your pickup code will
                        appear when staff mark it ready.
                      </p>
                    )}
                    {active && (
                      <button
                        className="secondary"
                        onClick={() => send({ action: "leave" })}
                      >
                        Leave batch
                      </button>
                    )}
                    {mine.code && now < s.pickup + 900000 && (
                      <>
                        <div className="ticket row">
                          Bag #{mine.bag}
                          <span>{mine.code}</span>
                        </div>
                        <p>
                          Show the code to pickup staff. Valid until 7:45 pm IST
                          in the pilot.
                        </p>
                      </>
                    )}
                    {mine.collected && (
                      <p className="green">
                        Handoff verified. Your code has been retired.
                      </p>
                    )}
                  </>
                )}
              </>
            )}
            {busy && <small role="status">Updating…</small>}
            {s && !demo && (s.signed || !browse || early || !active) && (
              <details className="account">
                <summary>
                  {s.signed ? "My pilot access" : "Student or staff sign in"}
                </summary>
                {s.signed ? (
                  <>
                    <p>
                      {staff ? "Staff" : "Student"} · {s.day}
                    </p>
                    {s.history?.map((h) => (
                      <p key={h}>{h}</p>
                    ))}
                    <button
                      className="secondary"
                      onClick={() => {
                        open(false);
                        send({ action: "logout" });
                      }}
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  login
                )}
              </details>
            )}
          </fieldset>
        </article>
      </section>
      <BatchPanel
        s={s}
        now={now}
        busy={busy}
        demo={demo}
        error={error}
        send={send}
      />
    </main>
  );
}
