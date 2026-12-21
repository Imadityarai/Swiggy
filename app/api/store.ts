import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import {
  act,
  advance,
  MAX,
  type Batch,
  type Command,
  create,
  Rule,
  view,
} from "../model.ts";
const root = resolve(process.env.MESSMATE_DIR || ".pilot");
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
let db: DatabaseSync;
function connect() {
  if (db) return db;
  mkdirSync(root, { recursive: true });
  const store = new DatabaseSync(resolve(root, "pilot.sqlite"));
  store.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS batches(day TEXT PRIMARY KEY,body TEXT);
 CREATE TABLE IF NOT EXISTS auth(token TEXT PRIMARY KEY,uid TEXT,role TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS actions(uid TEXT,nonce TEXT,day TEXT,kind TEXT,PRIMARY KEY(uid,nonce));
 CREATE TABLE IF NOT EXISTS responses(uid TEXT PRIMARY KEY,choice TEXT,day TEXT);
 CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY,n INTEGER,expires INTEGER);`);
  db = store;
  return db;
}
export function limit(key: string, max: number) {
  const db = connect(),
    minute = Math.floor(Date.now() / 60000);
  const row = db
    .prepare(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=n+1 RETURNING n",
    )
    .get(key + ":" + minute, minute + 1);
  return Number(row?.n) <= max;
}
export function auth(token: string) {
  const row = connect()
    .prepare("SELECT * FROM auth WHERE token=? AND expires>?")
    .get(digest(token), Date.now());
  return { user: String(row?.uid || ""), staff: row?.role === "staff" };
}
export function login(code: string) {
  const path = resolve(root, "invites.json");
  if (!existsSync(path))
    throw new Rule("Pilot invites have not been configured. Try Demo mode.");
  const invites = JSON.parse(readFileSync(path, "utf8"));
  const user = digest(code),
    role = invites[user];
  if (role !== "staff" && role !== "student")
    throw new Rule("Invalid access code");
  connect().prepare("DELETE FROM auth WHERE expires<=?").run(Date.now());
  const token = randomBytes(32).toString("hex");
  connect()
    .prepare("INSERT INTO auth VALUES(?,?,?,?)")
    .run(digest(token), user, role, Date.now() + 86400000);
  return token;
}
export function logout(token: string) {
  connect().prepare("DELETE FROM auth WHERE token=?").run(digest(token));
}
type Payload = {
  cmd: Command | { action: "refresh" } | { action: "vote"; choice: string };
  day: string;
  version: number;
  nonce: string;
  stage?: Batch["stage"];
  waitlist?: boolean;
  sku?: number;
};
export function perform(token: string, input: Payload, now = Date.now()) {
  const db = connect();
  const { cmd, nonce, version, day } = input;
  db.exec("BEGIN IMMEDIATE");
  try {
    const { user, staff } = auth(token);
    const fresh = create(now);
    const row = db
      .prepare("SELECT body FROM batches WHERE day=?")
      .get(fresh.day);
    const b: Batch = row ? JSON.parse(String(row.body)) : fresh;
    const before = b.version;
    advance(b, now);
    if (cmd.action !== "refresh") {
      if (!user) throw new Rule("Sign in with your access code first");
      if (typeof nonce !== "string" || !/^[\da-f-]{36}$/i.test(nonce))
        throw new Rule("Missing request ID");
      const seen = db
        .prepare("SELECT kind FROM actions WHERE uid=? AND nonce=?")
        .get(user, nonce);
      const fingerprint = digest(JSON.stringify([day, cmd]));
      if (seen && seen.kind !== fingerprint)
        throw new Rule("Request ID already used");
      if (!seen) {
        // Other students can confirm the same roster or reserve available seats concurrently.
        // Keep strict versions for staff decisions, cancellations and side changes.
        const independent =
          cmd.action === "vote" ||
          (input.stage === b.stage &&
            ((cmd.action === "join" &&
              input.waitlist === b.seats.length >= MAX) ||
              (cmd.action === "confirm" &&
                b.seats.some((p) => p.user === user && p.sku === input.sku))));
        if (day !== b.day || (!independent && version !== b.version))
          throw new Rule(
            "Batch changed. Review the latest status and try again.",
          );
        if (cmd.action === "vote") {
          if (staff || !["side", "snack", "mess"].includes(cmd.choice))
            throw new Rule("Invalid choice");
          db.prepare("INSERT OR REPLACE INTO responses VALUES(?,?,?)").run(
            user,
            cmd.choice,
            b.day,
          );
        } else {
          if (
            staff &&
            ["confirm", "leave", "join", "change"].includes(cmd.action)
          )
            throw new Rule("Student access required");
          act(b, user, cmd, now, staff);
        }
        db.prepare("INSERT INTO actions VALUES(?,?,?,?)").run(
          user,
          nonce,
          b.day,
          fingerprint,
        );
      }
    }
    if (!row || before !== b.version) {
      db.prepare("INSERT OR REPLACE INTO batches VALUES(?,?)").run(
        b.day,
        JSON.stringify(b),
      );
      db.prepare("DELETE FROM auth WHERE expires<?").run(now);
      db.prepare("DELETE FROM limits WHERE expires<?").run(
        Math.floor(now / 60000),
      );
      for (const table of ["actions", "batches", "responses"])
        db.prepare(
          "DELETE FROM " + table + " WHERE day<=date(?,'-30 days')",
        ).run(b.day);
    }
    const history =
      user && !staff
        ? db
            .prepare(
              "SELECT body FROM batches WHERE day<? ORDER BY day DESC LIMIT 30",
            )
            .all(b.day)
            .flatMap((r) => {
              const old: Batch = JSON.parse(String(r.body));
              advance(old, now);
              const p = old.seats.find((p) => p.user === user);
              return p
                ? [old.day + " · " + (p.collected ? "collected" : old.stage)]
                : [];
            })
        : [];
    const vote = user
      ? db.prepare("SELECT choice FROM responses WHERE uid=?").get(user)?.choice
      : null;
    const results = staff
      ? db
          .prepare("SELECT choice,count(*) as n FROM responses GROUP BY choice")
          .all()
      : [];
    db.exec("COMMIT");
    return {
      ...view(b, user, now, staff),
      signed: !!user,
      history,
      vote,
      results,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
