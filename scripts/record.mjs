import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
mkdirSync(".tools/movie", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({ viewport: { width: 1280, height: 940 } });
p.setDefaultTimeout(6000);
const url = process.env.BASE_URL || "http://127.0.0.1:3622";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(url))
  throw Error("Recording is local only");
let running = true,
  record;
try {
  await p.request.post(url + "/api/batch", {
    headers: { Origin: url },
    data: {
      cmd: {
        action: "login",
        code: readFileSync(".pilot/private.txt", "utf8")
          .split(/\r?\n/)[1]
          .split(" ")[1],
      },
    },
  });
  await p.goto(url);
  await p.getByText("of 6 joined", { exact: false }).first().waitFor();
  await p.evaluate(() => {
    const dot = document.createElement("div");
    dot.style.cssText =
      "position:fixed;pointer-events:none;z-index:1000;width:26px;height:26px;background:#ff8e3470;border:3px solid white;box-shadow:0 0 0 2px #ba4300;border-radius:50%;transform:translate(-50%,-50%);top:-50px;transition:left .32s,top .32s";
    document.body.append(dot);
    document.addEventListener("mousemove", (e) => {
      dot.style.left = e.clientX + "px";
      dot.style.top = e.clientY + "px";
    });
    document.addEventListener("mousedown", () =>
      dot.animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], {
        duration: 420,
      }),
    );
  });
  const click = async (name) => {
    const btn = p.getByRole("button", { name }).first();
    await btn.hover();
    await wait(570);
    await btn.click();
    await wait(470);
  };
  const cues = [
    [],
    [[0.36, "Demo mode"]],
    [
      [0.27, "Lower budget"],
      [0.47, "Find sides"],
    ],
    [
      [0.03, "Raise budget"],
      [0.32, "Veg only"],
      [0.67, "Paneer bhurji"],
    ],
    [[0.78, "Fill seats"]],
    [
      [0.04, "Simulate dropout"],
      [0.48, "Confirm ₹92"],
    ],
    [
      [0.03, "Confirm other students"],
      [
        0.3,
        async () => {
          const slider = p.getByRole("slider");
          await slider.scrollIntoViewIfNeeded();
          await slider.focus();
          for (let i = 0; i < 4; i++) {
            await slider.press("ArrowRight");
            await wait(260);
          }
        },
      ],
      [0.7, "Accept as kitchen"],
      [0.85, "Mark ready"],
    ],
    [
      [
        0.28,
        async () => {
          const code = await p.locator(".ticket span").textContent();
          await p
            .getByLabel("Pickup code")
            .pressSequentially(code, { delay: 250 });
        },
      ],
      [0.65, "Verify collection"],
    ],
    [
      [0.04, "Reset"],
      [0.21, "Find sides"],
      [0.38, "Paneer bhurji"],
      [0.61, "End join window"],
    ],
    [
      [0.02, "Exit demo"],
      [0.26, async () => p.getByText("Campus poll").click()],
    ],
  ];
  const start = Date.now();
  record = (async () => {
    const frames = [];
    while (running) {
      const t = Date.now() - start;
      const file = "movie/f" + frames.length + ".jpg";
      await p.screenshot({ type: "jpeg", quality: 90, path: ".tools/" + file });
      frames.push({ file, t });
      await wait(85);
    }
    writeFileSync(
      ".tools/capture.txt",
      frames
        .map(
          ({ file, t }, i) =>
            "file '" +
            file +
            "'\nduration " +
            ((frames[i + 1]?.t ?? Date.now() - start) - t) / 1000,
        )
        .join("\n") +
        "\nfile '" +
        frames.at(-1).file +
        "'\n",
    );
  })();
  let at = start;
  for (const [i, list] of cues.entries()) {
    const wave = readFileSync(".tools/voice" + i + ".wav");
    const duration =
      (1000 * wave.readUInt32LE(wave.indexOf("data") + 4)) /
        wave.readUInt32LE(28) +
      500;
    console.log(i, duration);
    for (const [offset, task] of list) {
      await wait(Math.max(0, at + duration * offset - Date.now()));
      if (typeof task === "string") await click(task);
      else await task();
    }
    at += duration;
    await wait(Math.max(0, at - Date.now()));
  }
} finally {
  running = false;
  await record;
  await browser.close();
}
