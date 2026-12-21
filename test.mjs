import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
await mkdir(".tools", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const url = process.env.BASE_URL || "http://127.0.0.1:3622";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(url))
  throw Error("Local test server required");
const errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.setDefaultTimeout(6000);
const click = async (name) => p.getByRole("button", { name }).first().click();
const see = async (t) => p.getByText(t, { exact: false }).first().waitFor();
try {
  await p.goto(url);
  await see("of 6 joined");
  await p.screenshot({ path: ".tools/pilot.png" });
  const codes = (await readFile(".pilot/private.txt", "utf8")).split(/\r?\n/);
  await p.getByText("Student or staff sign in").click();
  await p
    .getByLabel("Private access code")
    .first()
    .fill(codes[1].split(" ")[1]);
  await click("Sign in");
  await see("My pilot access");
  await p.reload();
  await see("My pilot access");
  await click("Demo mode");
  await see("2 of 6");
  await click("Lower budget");
  await click("Find sides");
  await see("No sides fit");
  await click("Raise budget");
  await click("Veg only");
  assert.equal(await p.getByText("Egg curry").count(), 0);
  await click("Paneer bhurji");
  await see("3 of 6");
  await click("Change side");
  await click("Raise budget");
  await click("Raise budget");
  await click("Dal makhani");
  await see("Dal makhani & raita · ₹113");
  await see("3 of 6");
  await click("Change side");
  await click("Paneer bhurji");
  await click("Fill seats");
  await see("6 of 6");
  await click("Simulate dropout");
  await click("Simulate dropout");
  await see("0 of 2 waiting");
  await click("Confirm ₹92");
  await see("Waiting for the group");
  await click("Confirm other students");
  await p.getByRole("slider").press("ArrowRight");
  await see("Rider payout · ₹70");
  await p.screenshot({ path: ".tools/review.png", fullPage: true });
  await click("Accept as kitchen");
  await click("Mark ready");
  const code = await p.locator(".ticket span").textContent();
  await p.getByLabel("Pickup code").fill("000000");
  await click("Verify collection");
  await see("Invalid or used");
  await p.getByLabel("Pickup code").fill(code);
  await click("Verify collection");
  await see("Handoff verified");
  await click("Exit demo");
  await see("My pilot access");
  const staff = await browser.newPage();
  await staff.goto(url);
  await staff.getByText("Student or staff sign in").click();
  await staff.getByLabel("Private access code").fill(codes[0].split(" ")[1]);
  await staff.getByRole("button", { name: "Sign in" }).click();
  await staff.getByText("Staff console").waitFor();
  await staff.close();
  await p.route("**/api/batch", (r) => r.abort());
  await p.reload();
  await see("Connection interrupted");
  await p.setViewportSize({ width: 375, height: 812 });
  await click("Demo mode");
  await see("2 of 6");
  await p.screenshot({ path: ".tools/phone.png" });
  await click("Find sides");
  await click("Paneer bhurji");
  await click("End join window");
  await see("Too few students joined");
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log(
    "Passed: pilot login and recovery, demo isolation, budget, filter, waitlist, handoff, network failure, mobile expiry",
  );
} finally {
  await p.screenshot({ path: ".tools/end.png" });
  await browser.close();
}
