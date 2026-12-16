// Walks through the whole site like a visitor would, in both languages and three screen sizes:
// every project, every case study, the book, the keyboard, and the version without 3D.
//
//   npm run preview && npm test        (needs Playwright: npx playwright install chromium)
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const types = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webp: "image/webp", svg: "image/svg+xml", png: "image/png", mp4: "video/mp4" };
const server = createServer((request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  try {
    const file = readFileSync(`dist${path}`);
    response.writeHead(200, { "Content-Type": types[path.split(".").pop()] || "application/octet-stream" });
    response.end(file);
  } catch {
    response.writeHead(404);
    response.end();
  }
}).listen(8124);
const URL_OF = (page) => `http://localhost:8124/${page}.html`;

const problems = [];
const check = (fine, message) => fine || problems.push(message);
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const useFonts = process.env.LOCAL_FONTS ? (await import(process.env.LOCAL_FONTS)).default : async () => {}; // offline machines

for (const [width, height, file] of [
  [1440, 900, "index"],
  [1100, 800, "fr"],
  [390, 844, "fr"],
]) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 });
  const big = width > 700;
  const at = `${width} ${file}: `;
  const wait = (ms) => page.waitForTimeout(ms);
  const run = (fn, argument) => page.evaluate(fn, argument);
  const click = (selector) => run((s) => document.querySelector(s).click(), selector);
  const worldClosed = () => run(() => document.getElementById("world").hidden);

  await useFonts(page);
  page.on("pageerror", (error) => problems.push(at + error.message));
  page.on("response", (response) => response.status() > 399 && !response.url().includes("favicon") && problems.push(response.url()));
  await page.goto(URL_OF(file));
  check((await page.locator("#loader figure:visible").count()) === 1, `${at}the loading screen shows one fact`);
  await page.waitForFunction(() => window.desk3d, null, { timeout: 90000 });
  await page.waitForFunction(() => !document.getElementById("loader"), null, { timeout: 12000 }); // it always leaves
  await wait(1200);

  // ---------- the desk ----------
  check(await run(() => document.documentElement.scrollWidth <= innerWidth), `${at}the page is wider than the screen`);
  if (big) {
    const allVisible = await run(() =>
      [...document.querySelectorAll(".spot")].every((spot) => {
        const r = spot.getBoundingClientRect();
        return r.left >= -4 && r.right <= innerWidth + 4 && r.top >= -4 && r.bottom <= innerHeight + 4;
      }),
    );
    check(allVisible, `${at}an object is off screen`);
  }
  check((await page.getAttribute("#spot-resume", "target")) === "_blank", `${at}resume opens in a new tab`);
  check(/linkedin/.test(await page.getAttribute("#spot-invite", "href")), `${at}LinkedIn link`);
  check(/github\.com/.test(await page.getAttribute(".nav .src", "href")), `${at}source link`);
  for (const id of ["#spot-letter", "#spot-note3"])
    check(/^mailto:/.test(await page.getAttribute(id, "href")), `${at}${id} writes an email`);
  const navFits = await run(() =>
    [...document.querySelectorAll(".nav a")].every(
      (a) => a.getBoundingClientRect().right <= innerWidth && a.getBoundingClientRect().left >= 0,
    ),
  );
  check(navFits, `${at}the menu does not fit`);

  await click(".skip");
  await wait(900);
  check((await page.locator("#p-list [data-n]").count()) === 15, `${at}the list shows 15 projects`);
  await click('#p-list [data-open=ux][data-n="3"]');
  await wait(2600);
  check((await run(() => document.querySelector("#w-ux").dataset.at)) === "3", `${at}the list jumps to a project`);
  await click("#wback");
  await wait(1800);
  if (big) {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 300);
    await wait(500);
    check(await run(() => document.getElementById("ask").classList.contains("on")), `${at}scrolling on the desk suggests what to open`);
  }

  // ---------- the three portfolios ----------
  for (const track of ["games", "ux", "marketing"]) {
    await run((k) => document.getElementById(`spot-${k}`).focus(), track);
    await page.keyboard.press("Enter");
    await wait(2000);
    check(!(await worldClosed()), `${at}${track} opens`);
    const invite = await page.locator(`#w-${track} .begin`).boundingBox();
    check(invite && invite.x >= 0 && invite.x + invite.width <= width && invite.y + invite.height <= height, `${at}${track}: no "scroll or pick" message`);

    if (track === "games") {
      await wait(1500);
      const cartridgesFit = await run(() =>
        [...document.querySelectorAll(".ctb")].every((button) => {
          const r = button.getBoundingClientRect();
          const label = button.firstChild.getBoundingClientRect();
          return (
            r.width >= 44 &&
            Math.min(r.left, label.left) >= 0 &&
            Math.max(r.right, label.right) <= innerWidth &&
            label.bottom <= innerHeight
          );
        }),
      );
      check(cartridgesFit, `${at}a cartridge is off screen`);
      await click('.ctb[data-n="2"]');
      await wait(3200);
      check((await run(() => document.querySelector("#w-games").dataset.at)) === "2", `${at}a cartridge opens its game`);
      await run(() => {
        document.getElementById("ws").scrollTop = 0;
        document.getElementById("ws").focus();
      });
      await wait(2200);
    }

    if (!big) {
      // On a phone the 3D covers the whole screen, and swiping sideways changes project.
      const covered = await run(() => {
        const r = document.getElementById("c3").getBoundingClientRect();
        return r.top <= 0 && r.left <= 0 && r.right >= innerWidth && r.bottom >= innerHeight;
      });
      check(covered, `${at}${track}: the device does not fill the screen`);
      const touch = await page.context().newCDPSession(page);
      const swipe = async (from, to) => {
        await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from, y: 350 }] });
        for (let k = 1; k <= 4; k++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from + ((to - from) * k) / 4, y: 352 }] });
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await wait(2200);
      };
      const here = () => run((k) => document.querySelector(`#w-${k}`).dataset.at, track);
      await swipe(300, 110);
      check((await here()) === "1", `${at}${track}: swiping opens the first project`);
      const fits = await run(() => {
        const card = document.querySelector(".wset:not([hidden]) article:not([hidden])").getBoundingClientRect();
        const bar = document.querySelector(".wset:not([hidden]) .wn").getBoundingClientRect();
        return card.bottom <= bar.top && bar.bottom <= innerHeight && card.left >= 0 && card.right <= innerWidth;
      });
      check(fits, `${at}${track}: the card does not fit`);
      await swipe(110, 300);
      check((await here()) === "0", `${at}${track}: swiping back`);
      await run(() => document.getElementById("ws").focus());
    }

    for (let i = 1; i <= 5; i++) {
      await page.keyboard.press("ArrowDown");
      await wait(1500);
      const stop = await run((k) => Number(document.querySelector(`#w-${k}`).dataset.at), track);
      check(stop === i, `${at}${track}: expected project ${i}, got ${stop}`);

      if (big) {
        const overlaps = await run(() => {
          const visible = ".wset:not([hidden]) article:not([hidden])";
          const blocks = [...document.querySelectorAll(`${visible} h3, ${visible} .co, ${visible} .go, .wset:not([hidden]) .wn`)].map((b) =>
            b.getBoundingClientRect(),
          );
          const found = [];
          blocks.forEach((a, n) => {
            if (a.bottom > innerHeight || a.left < 0 || a.right > innerWidth) found.push(`${n} off screen`);
            blocks.slice(n + 1).forEach((b, m) => {
              if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) found.push(`${n} over ${n + 1 + m}`);
            });
          });
          return found;
        });
        check(!overlaps.length, `${at}${track} ${i}: ${overlaps}`);
      }

      await click(`#w-${track} [data-case="${i}"]`);
      await wait(800);
      const study = await run(() => {
        const open = document.querySelector(".case:not([hidden])");
        if (!open) return null;
        const pictures = [...open.querySelectorAll("img")].every((image) => image.naturalWidth);
        return { tooTall: open.scrollHeight - open.clientHeight, tooWide: open.scrollWidth - open.clientWidth, pictures };
      });
      check(study, `${at}${track} ${i}: case study does not open`);
      if (study) {
        if (width === 1440) check(study.tooTall < 3, `${at}${track} ${i}: case study needs ${study.tooTall}px of scrolling`);
        check(study.tooWide < 2, `${at}${track} ${i}: case study is too wide`);
        check(study.pictures, `${at}${track} ${i}: a picture is missing`);
      }
      await page.keyboard.press("Escape");
      await wait(650);
      await run(() => document.getElementById("ws").focus());
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-${track}.png` });

    if (track === "marketing") {
      // The arrow at the top of the phone screen goes back to all the apps.
      await wait(1200);
      const arrow = await run(() => {
        for (let y = 30; y < innerHeight / 2; y += 12)
          for (let x = innerWidth * 0.25; x < innerWidth * 0.7; x += 12)
            if (window.desk3d.tap({ clientX: x, clientY: y }) === "home") return [x + 8, y + 8];
        return null;
      });
      check(arrow, `${at}no back arrow on the phone`);
      if (arrow) await page.mouse.click(...arrow);
      await wait(2800);
      check((await run(() => document.querySelector("#w-marketing").dataset.at)) === "0", `${at}the arrow goes back to the apps`);
      await run(() => {
        const scroll = document.getElementById("ws");
        scroll.scrollTop = scroll.clientHeight * 0.9 * 5;
        scroll.focus();
      });
      await wait(2200);
    }

    // One more step after the last project leads back to the desk, with the focus where it was.
    await page.keyboard.press("ArrowDown");
    await wait(3600);
    check(await worldClosed(), `${at}${track}: the end goes back to the desk`);
    check((await run(() => document.activeElement.id)) === `spot-${track}`, `${at}${track}: focus goes back to the object`);
  }

  // ---------- the book ----------
  await click(big ? "#spot-note4" : "#spot-books");
  await wait(1900);
  check(await page.locator("#ask-form").isVisible(), `${at}the form is visible`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-book.png` });
  if (width > 1000) {
    await run(() => document.getElementById("ws").focus());
    await page.keyboard.press("ArrowDown");
    await wait(1800);
    check(await run(() => document.getElementById("world").classList.contains("shut")), `${at}the book closes before we leave`);
    await page.keyboard.press("ArrowDown");
    await wait(3200);
  } else {
    await click("#wback");
    await wait(2200);
  }
  check(await worldClosed(), `${at}the book goes back to the desk`);

  // ---------- nothing should be drawn while nothing moves ----------
  await page.mouse.move(5, 5);
  await wait(4000);
  const before = await run(() => window.desk3d.framesDrawn());
  await wait(1500);
  const drawn = (await run(() => window.desk3d.framesDrawn())) - before;
  check(drawn < 12, `${at}${drawn} frames drawn while idle`);
  await page.close();
}

// ---------- reduced motion: no 3D, same content ----------
const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto(URL_OF("index"));
check((await page.locator("#loader").count()) === 0, "reduced motion: no loading screen");
await page.click("#spot-games");
check((await page.locator("#p-list [data-n]").count()) === 15, "reduced motion: list");
await page.click('#p-list [data-open=games][data-n="2"]');
check((await page.locator(".case:not([hidden])").count()) === 1, "reduced motion: case study");
await page.click("#wback");
await page.click("#spot-books");
await page.waitForTimeout(400);
check((await page.locator("#world.bk").count()) === 1, "reduced motion: book");

await browser.close();
server.close();
console.log(problems.length ? `Problems:\n- ${problems.join("\n- ")}` : "All good.");
process.exitCode = problems.length ? 1 : 0;
