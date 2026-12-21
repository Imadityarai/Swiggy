import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto(new URL("./case.html", import.meta.url).href);
await p.evaluate(() => document.fonts.ready);
await p.pdf({
  path: "submission/MessMate.pdf",
  preferCSSPageSize: true,
  printBackground: true,
});
console.log(
  await p
    .locator("section")
    .evaluateAll((ss) =>
      ss.map(
        (s) =>
          s.querySelector("footer").getBoundingClientRect().top -
          s
            .querySelector("footer")
            .previousElementSibling.getBoundingClientRect().bottom,
      ),
    ),
);
await p.addStyleTag({
  content: "body{background:#172b25}section{margin:60px 0}",
});
await p.setViewportSize({ width: 1280, height: 840 });
for (const i of [0, 3, 4]) {
  await p
    .locator("section")
    .nth(i)
    .evaluate((s) => s.scrollIntoView({ block: "center" }));
  await p.screenshot({ path: ".tools/slide" + i + ".png" });
}
await browser.close();
