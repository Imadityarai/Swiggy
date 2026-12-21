import { mkdirSync, writeFileSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import { resolve } from "node:path";
const dir = resolve(process.env.MESSMATE_DIR || ".pilot");
mkdirSync(dir, { recursive: true });
const codes = Array.from({ length: 17 }, (_, i) => ({
  role: i ? "student" : "staff",
  code: randomBytes(16).toString("base64url"),
}));
const hashes = Object.fromEntries(
  codes.map(({ role, code }) => [
    createHash("sha256").update(code).digest("hex"),
    role,
  ]),
);
writeFileSync(resolve(dir, "invites.json"), JSON.stringify(hashes), {
  flag: "wx",
  mode: 0o600,
});
writeFileSync(
  resolve(dir, "private.txt"),
  codes.map((c) => c.role + " " + c.code).join("\n"),
  { flag: "wx", mode: 0o600 },
);
console.log("Private access codes created in " + dir);
