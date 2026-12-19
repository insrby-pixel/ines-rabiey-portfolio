// Draws what is needed as image files, with the same code the live site uses:
//   - the lettering on the name plate, the envelope and the sticky notes (so visitors don't download those fonts)
//   - every screen and paper as a PNG in blender/screens, for the Blender render that phones get
//   - the two drawn pictures: the card game (NDA) and the newsletter
//
//   node tools/draw-art.mjs      needs Playwright (npx playwright install chromium) and ImageMagick
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright";

const ASSETS = "public/assets";
const FONTS =
  "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Caveat+Brush&family=Great+Vibes&family=Geist:wght@400;600&family=Marcellus&display=block";

const entry = `
export * from "./src/desk/screens/draw.js";
export { PAPERS, PREDRAWN, drawPaper } from "./src/desk/screens/paper.js";
export { cartridgeLabel } from "./src/desk/screens/emblems.js";
export { drawConsole, drawCards } from "./src/desk/screens/console.js";
export { drawPhone } from "./src/desk/screens/phone.js";
export { drawMonitor } from "./src/desk/screens/monitor.js";`;
const bundle = await build({ stdin: { contents: entry, resolveDir: "." }, bundle: true, write: false, format: "iife", globalName: "ART" });

const asDataUrl = (file) => `data:image/webp;base64,${readFileSync(`${ASSETS}/${file}.webp`, "base64")}`;
const pictures = Object.fromEntries([
  ...["reckless-rivals", "plush-parade", "lucky-me", "fire-keeper"].map((s) => [`label-${s}`, asDataUrl(`images/label-${s}`)]),
  ...["linkedin", "tiktok", "discord", "steam"].map((s) => [s, asDataUrl(`logos/${s}`)]),
]);

const browser = await chromium.launch();
for (const lang of ["en", "fr"]) {
  const content = JSON.parse(readFileSync(`content/${lang}.json`, "utf8"));
  const page = await browser.newPage();
  if (process.env.LOCAL_FONTS) await (await import(process.env.LOCAL_FONTS)).default(page); // offline machines
  await page.route("http://art/", (route) => route.fulfill({ contentType: "text/html", body: `<link rel="stylesheet" href="${FONTS}">` }));
  await page.goto("http://art/");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });

  const drawn = await page.evaluate(
    async ({ content, pictures }) => {
      const { ART } = window;
      await Promise.all(
        ["40px Marcellus", "30px Geist", "600 30px Geist", "30px 'Bebas Neue'", "30px 'Caveat Brush'", "30px 'Great Vibes'"].map((f) => document.fonts.load(f)),
      );
      for (const [name, url] of Object.entries(pictures)) {
        const image = new Image();
        image.src = url;
        await image.decode();
        ART.MEDIA[name] = image;
      }
      const result = {};
      const draw = (name, w, h, paint) => {
        const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
        paint(canvas.getContext("2d"), w, h);
        result[name] = canvas.toDataURL();
      };
      const { ui, projects } = content;
      for (const [mesh, kind, w, h] of ART.PAPERS) draw(mesh, w, h, (g) => ART.drawPaper(kind, g, w, h, content));
      draw("SCR_console", 1280, 720, (g, w, h) => ART.drawConsole(g, w, h, 0, { mode: "title", text: ui }));
      draw("SCR_phone", 512, 1000, (g, w, h) => ART.drawPhone(g, w, h, 0, { mode: "title", text: ui, posts: projects.marketing }));
      draw("SCR_monitor", 1464, 818, (g, w, h) => ART.drawMonitor(g, w, h, 0, { mode: "title", text: ui, projects: projects.ux }));
      for (const game of projects.games) draw(`art-${game.slug}`, 256, 231, (g, w, h) => ART.cartridgeLabel(g, game.slug, 0, 0, w, h));
      draw("card-game", 960, 528, (g, w, h) => ART.drawCards(g, w, h, 2.2));
      draw("newsletter-banner", 1400, 520, newsletterBanner);
      return result;

      // Envelopes in a row, the open one in the middle. Wide, so nothing gets cropped in the case study.
      function newsletterBanner(g, w, h) {
        const { C, box, poly } = ART;
        g.fillStyle = C.sand;
        g.fillRect(0, 0, w, h);
        const envelope = (x, y, s, open, body, flap) => {
          g.save();
          g.translate(x, y);
          g.scale(s, s);
          if (open) {
            box(g, -150, -190, 300, 290, 12, C.cream);
            [1, 0.8, 0.92, 0.7, 0.5].forEach((length, i) => box(g, -122, -156 + i * 32, 244 * length, 13, 6, i ? "#cdbfa2" : C.rust));
            poly(
              g,
              [
                [-180, -20],
                [0, 90],
                [180, -20],
                [180, 180],
                [-180, 180],
              ],
              body,
            );
            poly(
              g,
              [
                [-180, 180],
                [0, 60],
                [180, 180],
              ],
              flap,
            );
          } else {
            box(g, -180, -20, 360, 200, 10, body);
            poly(
              g,
              [
                [-180, -14],
                [0, 100],
                [180, -14],
                [172, -20],
                [-172, -20],
              ],
              flap,
            );
          }
          g.restore();
        };
        // Everything stays in the middle 60%, because short screens crop the top and the bottom.
        for (const x of [190, w - 190]) envelope(x, 262, 0.42, false, "#b9a274", "#c7b184");
        for (const x of [420, w - 420]) envelope(x, 256, 0.58, false, "#d9a084", "#e4b49c");
        envelope(w / 2, 266, 0.82, true, C.rust, "#c8603f");
      }
    },
    { content, pictures },
  );

  const suffix = lang === "fr" ? "-fr" : "";
  const folder = `blender/screens${suffix}`;
  mkdirSync(folder, { recursive: true });
  for (const [name, url] of Object.entries(drawn)) writeFileSync(`${folder}/${name}.png`, Buffer.from(url.split(",")[1], "base64"));

  const lettering = { SCR_tag: "plate", SCR_env: "envelope", NOTE1: "note1", NOTE2: "note2", NOTE3: "note3", NOTE4: "note4" };
  for (const [from, to] of Object.entries(lettering))
    execFileSync("convert", [`${folder}/${from}.png`, "-define", "webp:lossless=true", `${ASSETS}/lettering/${to}${suffix}.webp`]);
  if (lang === "en")
    for (const name of ["card-game", "newsletter-banner"])
      execFileSync("convert", [`${folder}/${name}.png`, "-quality", "86", `${ASSETS}/images/${name}.webp`]);
  await page.close();
}
await browser.close();
