// Builds the site into dist/.
//
//   npm run build     the site as it goes live: / and /fr/, with everything else in /assets/
//   npm run dev       the same, on http://localhost:8080
//   npm run preview   a version with relative links and no request form, to show before launch
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { build } from "esbuild";
import { renderPage } from "./src/html.mjs";

const SITE = "https://inesrabiey.com";
const preview = process.argv.includes("--preview");
const serve = process.argv.includes("--serve");
const out = "dist";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const content = { en: readJson("content/en.json"), fr: readJson("content/fr.json") };
const positions = readJson("content/positions.json");
const pictures = readJson("content/pictures.json");

rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/fr`, { recursive: true });
cpSync("public", out, { recursive: true });

await build({
  entryPoints: { page: "src/page.js", desk: "src/desk/desk.js" },
  outdir: `${out}/assets/js`,
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  logLevel: "warning",
});
await build({ entryPoints: { site: "src/styles/site.css" }, outdir: `${out}/assets/css`, bundle: true, minify: true, logLevel: "warning" });

// The ?v= part changes when a file changes, so nobody gets an old version from their cache.
const versioned = (file) =>
  `${file}?v=${createHash("sha1")
    .update(readFileSync(`${out}/assets/${file}`))
    .digest("hex")
    .slice(0, 8)}`;
const assets = preview ? "./assets/" : "/assets/";
const paths = {
  assets,
  styles: assets + versioned("css/site.css"),
  page: assets + versioned("js/page.js"),
  desk: `./${versioned("js/desk.js").replace("js/", "")}`, // relative to page.js
  icon: assets + versioned("logos/icon.svg"),
  share: { en: assets + versioned("scene/share.jpg"), fr: assets + versioned("scene/share-fr.jpg") },
  pages: preview ? { en: "index.html", fr: "fr.html" } : { en: "/", fr: "/fr/" },
  resume: preview ? `${SITE}/` : "/",
};
for (const lang of ["en", "fr"]) {
  const html = renderPage({ lang, content: content[lang], positions, pictures, paths, live: !preview, site: SITE });
  writeFileSync(`${out}/${lang === "en" ? "index.html" : preview ? "fr.html" : "fr/index.html"}`, html);
}
if (preview) {
  rmSync(`${out}/fr`, { recursive: true });
  rmSync(`${out}/_redirects`, { force: true });
}
console.log(`Built ${out}/ (${preview ? "preview" : "live site"})`);

if (serve) {
  const types = {
    html: "text/html",
    js: "text/javascript",
    css: "text/css",
    json: "application/json",
    webp: "image/webp",
    png: "image/png",
    svg: "image/svg+xml",
    jpg: "image/jpeg",
    mp4: "video/mp4",
    pdf: "application/pdf",
  };
  createServer((request, response) => {
    let path = decodeURIComponent(new URL(request.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    try {
      const file = readFileSync(out + path.replaceAll("..", ""));
      response.writeHead(200, { "Content-Type": types[path.split(".").pop()] || "application/octet-stream" });
      response.end(file);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  }).listen(8080, () => console.log("http://localhost:8080"));
}
