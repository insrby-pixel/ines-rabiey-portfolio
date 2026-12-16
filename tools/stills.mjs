// Takes the still pictures of the desk from the live 3D scene, and measures where every object is
// so the page can lay its invisible buttons over them.
//
//   npm run preview && node tools/stills.mjs && npm run build
//
// The phone version is a separate Blender render, because the objects are arranged differently there.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const WIDTH = 2760;
const HEIGHT = 1500;
const SCENE = "public/assets/scene";
const types = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", png: "image/png", webp: "image/webp" };

const server = createServer((request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  try {
    response.writeHead(200, { "Content-Type": types[path.split(".").pop()] || "application/octet-stream" });
    response.end(readFileSync(`dist${path}`));
  } catch {
    response.end();
  }
}).listen(8125);

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
for (const [file, suffix] of [
  ["index", ""],
  ["fr", "-fr"],
]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (process.env.LOCAL_FONTS) await (await import(process.env.LOCAL_FONTS)).default(page);
  await page.goto(`http://localhost:8125/${file}.html`);
  await page.waitForFunction(() => window.desk3d, null, { timeout: 90000 });
  await page.waitForTimeout(2500);

  const url = await page.evaluate(([w, h]) => window.desk3d.tools.picture(w, h), [WIDTH, HEIGHT]);
  writeFileSync("/tmp/desk.png", Buffer.from(url.split(",")[1], "base64"));
  execFileSync("convert", ["/tmp/desk.png", "-quality", "82", `${SCENE}/desk-desktop${suffix}.webp`]);

  // The picture people see when the link is shared, on LinkedIn for example.
  const share = await page.evaluate(() => window.desk3d.tools.share(2400, 1260));
  writeFileSync("/tmp/share.png", Buffer.from(share.split(",")[1], "base64"));
  execFileSync("convert", ["/tmp/share.png", "-resize", "1200x630", "-quality", "88", `${SCENE}/share${suffix}.jpg`]);

  if (!suffix) {
    const positions = JSON.parse(readFileSync("content/positions.json", "utf8"));
    const measured = await page.evaluate(([w, h]) => window.desk3d.tools.positions(w, h), [WIDTH, HEIGHT]);
    if (JSON.stringify(measured) !== JSON.stringify(positions.desktop)) {
      positions.desktop = measured;
      writeFileSync("content/positions.json", `${JSON.stringify(positions, null, 2)}\n`);
    }
  }
  await page.close();
}
await browser.close();
server.close();
