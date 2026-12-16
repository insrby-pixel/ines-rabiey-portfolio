// The loading screen: one small scene and one fact about me, a different one on every visit.
// It is plain HTML and CSS, so it shows up before any script or font has arrived.

// The globe is real map data (Natural Earth, public domain), seen from above the Atlantic.
const LAND =
  "M67 149l2 1 1 2 2 2-2 0-2-1-2-1-2-1 3 0-2-2zM59 140l1 1 1 3 2 2 2 2-2-1-3-1-1-2-1-3-2-2-2-1-2-1 3 0 2 1zM183 108l1 2-3 1 2-2zM54 70l0-2 2-2 0-2 0 2-1 3zM100 106l0 2 3 1 0 2-1 3 0-2-2 1-2-2-2 0 1-3 2-2 2-1zM152 100l-1 1-2-2 0-3 2-1 1 3zM150 88l0 2 2 1 3 3 2 1 2 1 0 3-2 2-2 1 0-3-2 0 0-2 0-2-2-2-2-1-1-3zM90 74l0 2 0 2-1-1-2 0 1-2zM136 80l1 1-2 3-3 1-1-2 2-2 2-1zM195 75l2 2 1 1 2-1 0-2-2-2-2-1-2-2 1 2-2-1-2 0-1-2-2-2 1 2 1 2 1 3 2 1zM208 72l1 2-1 2 1 3 1 3-1 3-1 2-2-1 1 2 1 1 2 1 1-1 0-2-1-3 2 0 1 2 0 3 1 2 1 2 0 1 1 2 0 3 1 3 0 3 0 2 0 2 0 2 0 2-2-2-1-1-2-1-2-2-2-1-2-1-2 0-1-2 1 2-2-1 2 2 1 2 3 1 1 1 2 2 2 2 3 1 1 1 1-2 0-3 0-2 0-1 1 2 0 2 0 3 0 2 1 3-1 3 0 2 0 3 0 2 0 3-1 3 0 2-1 2 0 3 0 2-1 2-1 5-1 3-2 3-1 3-1 4-2 3-2 3-2 3-1 3-2 2-3 3-2 3-2 2-3 3 2-2 0-2 1-3 0-2 1-2 2-2 0-2 0-2-1-2-2-1-1-1 1-3 0-3-2-1-1 1-2 2-2-2-2 2-2 1-2 2-2 2-2 1-2 0-2 1-2 2-3 1-2-1-3-1-2-2-1-1-3-1-1-1-1-3 0-2 0-3 0-3-1-2-1-2 1-2 1-2 1-3 1-2 0-1 2-2 2-2 0-2-1-2 1-2 1-3 1-3 2-1 2-1 2-2 1-2 3-2 1-1 3-2 2-2 2 1 1 3 2 1 2-2 3 1 2-1 2-2-1-2 0-2 3-1 2-2 2-1 0-2 1-2 2-2-2-3 0-2-2-2-1-2 0 3-2 1 0 3-2 1-2-1-1-1-1-2 0-3 1-3 1-3 2-2 1-3-2-1-2 0-3-1-1-2 0 2 0 2 2 1 0 2-2-1-2 1 1 3 1 2 1 2 2 1 0 2-2 2 1 2 0 2 2 1 1 2-3 0-2-1-2-1-1-2-3 0-3 0-2-1 1 3 2 1 2-1 2 1 1 2 1 3-2-2-2-1-2 1-2-1-2-1-2 1-3 3-1 2 0 3-1 2 1 3 0 2-1 2-3 1-1 2-2-1-2 1-1-2-1-1 0-3-1-2-1-1 1-2 3-1 2-1 2-2-1-3-2-1-3-1 0-2 1-2 3-2 0-2 0-4 1-1 1-2-2-2-1-2 0-2 1 1 1 2 2 1 2-1 1-2 2-2 0-2-2-2-1-2-1-2 0-2 1-2-2 3-2 1-2-2-2-2 0-3-2 0 0 2 2 2 0 2 1 2 3 1 1 2 1 3 0 2 0 2-3-2-2-2-1 2-2 1-1-2-3-3 0-3 0-2 0-2-2-4-1-3 0-4 2-2 3 0 3-1 2 0 1 2-2 1 3 2 1-2-3-3-2-2 2 0-1-2-2-3 0-2-2-1 2-3-2 0-2 0-2 0-2-1 2-1 4 0 4 1-2-1-3-1-2 0-3 0-1-1-2 0-2-2-2 0-2-1-3-1-2 0-1-1-2-2 3 0-1-1-4-2-2 0 0-2-2 0-2 0-2 1-5 0-2-1-2 0-2 0-3 0-2 1-2 0-2 2-2 0-3 1-2 0-2 1-2 0 0-1 2-1 2-1 1-1-2 0 2-2 1-2 3-1 3-1-2-1 2-1 2-1 3 0-2 2-2 1 3 0 2 0 2-2 3 0 4 0 3 0 3-1 4-1-2 0-3 0 2-1 5 0 3 1 4 0 3 1 3 1 4 0 3 1 4 1 3 2 3 1 3 1 3 2 3 2 3 1 3 2 3 2 3 2 3 2 3 3 2 2 3 2 2 3 2 2 3 3 2 3 2 3 2 3 2 2 1 3zM75 210l-1-1-2-2-1-3 0-3-2-3-1-1-4-2-2-3-2-2-2-2-1-3-2-3-1-2-2-2 0-2 1-2-1-2 1-1 2 0 2-2 0-3-1-2 0-2-1-2-2 2-1-2-2-2-1-2-1-2-1-2 0-2-1-2-1-2-2-2-1-2-1-3-1-2-2-1-1-3-1-2-1-2 0-2-1-2-1-3 0-2 1-2 1-4 0-2 0-3 0-2 1-2 0-2 0-3 1-2 0-2-1 2-1 2 0 3-1 2 0 3-1 2 0 2 0-3 0-2 1-2 0-2 0-3 1-1 1-3 1-2 1-2 0-2 0-3 2-3 1-3 1-2 2-2 2-2 2-1 2-2 2-1 1-2-1 3 3-2 1-3 1-2 2-2 2-2 1-2 3-2 1-1 2-2 1-1 1-2 2-2 1-2 0-2 2-1-2-1-1-2 1-2 0 2 2-1 2-1 2-1 2-1 2 0 0 2 2-1 2-1 2-1-1 2 2 0 2 1 0 2-2 2-2 1-1 3-2 2 1 2-1 3 0 2 0 2-2 2 1 2 2 0 0 2 1 2 2 1 2-1 2-2 0 2-2 3 0 2 2-1 2-1 0 2-2 2-2 0-3 1-2 1-2 0-2 0-2 1-3 2 0 2 1 4 0 2 0 2 2 1-2 3 0 2 0 2 2-1 2-3 1-1 3-1 1-3 1-2 2-4 2 1 2 2 0 3-1 2 3 1 1-1 1 3 0 2 1 3 1 2 1 2 0 3-1 1-2 0-2 1-4-1-2-1-3 1-3 1-1 1 3-1 3 0 2 1-2 3 1 2 2 1 2-2 0 2-4 1-3 1-1-2 3 0-3-1-3 1-2 1-1 2-2 0-3 0-2 2-2 2 0-2 0 2-1 3-2 1-3 0-2 1-2 1 0 2 0 3-1 3-1 2-1-2 0-3 0-3 0-2-2-1 0-2-2-1-2 1-2-3-1-1-3-1-2 0-1 2-2 2-1 2 0 3 0 3 0 2 1 2 2 1 2 1 1-2 2 1 2 1-2 2-1 2-1 2 1 2 2 1 1 2 2 2-1 1-1 3 0 2 1 2 1 2 2 0 2 1 1 2 3 0 1-1 2 1 3-1 0 2-1 3 1-3 2 0 2 1 2 2 2 2 2 0 2 1 3 1 1 3 2 1 1 2 2 2 2 1 4 0 1 1 2 2 1 1 1 2 0 3 4 1 3 1 3 1 3 1 3 1 3 0 2 1 2 1 3 1 1 1 0 3-3 2-3 2 0 2-1 2-2 3-2 1-5 0-2 0-3 1-1 2-3 0-2 1-2 0-3-1-2-1 2 1-4 0-2-1-3-1-3-1-3-1zM92 56l0 2-1 2-1 2-2 2-1-2-2-2 0-2 2 0 1-2 2-1 2 1zM98 65l3 0-2 2 2 0 1 2 1 3 0 2 0 3 1 2-2 2-1-2-1 1 0 4-3-2 1 3-3-2 0-3-3-1 2-1 2-1 2-2-1-3 1-2-3-1-1-2 2-2 2-1zM95 60l-1 2-2 1 1-3zM88 55l1-3 2 0 2 0 0 2-3 1zM98 56l-2 1-2-1 1-2 2 0-1 2 2-1zM153 50l-1 2-2-1-4-2-2-1-2-2 2 1 3 2 3 1zM101 58l0 3 2 1-2 2-2-1 0-2 1-2zM135 56l2 1 2 2-3 0-3-1zM106 57l-2 1 1-1 1-2 1 2zM114 56l-1 2-1 1-2 0-2 2-2 0-2 1-2-1 2-2 2-1 1-1 1-2 3 0 2 0zM122 56l2 2-3 0 2 1 2-1 1 2 0 2 2 3 0 2 0 2 0 2 1 3-2-1 0 2 2 0-1 2-1 1-3 1-1 2-2 2-2 0-1 3-2 2 0 3-2 1-3-1-1-3 0-2 0-3 0-3 1-2 1-2-1 0 0-2 0-3 0-3 0-2-3-1 1-2 0-2 2 0 2-2 3-1 2 0 1-1z";
// France to Canada, on the 240 x 240 globe. The plane follows the same line (see loader.css).
const ROUTE = "M164 103Q126 18 80 106";

const scene = (body, box = 240) => `<svg viewBox="0 0 ${box} ${box}" width="240" height="240">${body}</svg>`;

const SCENES = {
  globe: () =>
    `${scene(`<circle cx="120" cy="120" r="112" fill="#fff3d0" opacity=".08"/><circle cx="120" cy="120" r="100" fill="#3f8594"/>
<path d="${LAND}" fill="#a9b673" stroke="#a9b673" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M120 20a100 100 0 1 1-71 171A100 100 0 0 0 120 20z" fill="#17343c" opacity=".22"/><ellipse cx="86" cy="62" rx="30" ry="16" transform="rotate(-35 86 62)" fill="#fff" opacity=".13"/>
<path d="${ROUTE}" fill="none" stroke="#ffe2a0" stroke-width="3.5" stroke-linecap="round" stroke-dasharray=".1 9"/>
<g stroke="#fbf5e6" stroke-width="3"><circle cx="164" cy="103" r="6.5" fill="#b54a30"/><circle cx="80" cy="106" r="6.5" fill="#b54a30"/></g>`)}
<svg class="plane" viewBox="-20 -20 40 40" width="46" height="46"><path d="M19 0C19-2.6 15-3.6 11-3.6H5L-3-17h-5l4 13.4h-7L-15-9h-3.5l2 9-2 9H-15l4-5.4h7L-8 17h5L5 3.6h6C15 3.6 19 2.6 19 0z" fill="#fbf5e6" stroke="#2e2a1e" stroke-width="1.6" stroke-linejoin="round"/></svg>`,

  // Three of the emotes I drew for the server.
  bees: (assets) =>
    `<div class="bees">${[0, 2, 4].map((n) => `<i style="background-image:url(${assets}images/bee-emotes.webp);--n:${n}"></i>`).join("")}</div>`,

  campfire: () =>
    scene(`<circle class="glow" cx="120" cy="136" r="96" fill="#f2b33d" opacity=".16"/>
<g class="flame"><path d="M120 44c10 30 44 46 44 88a44 46 0 0 1-88 0c0-20 10-30 18-44 4 10 8 14 14 16-2-24 2-42 12-60z" fill="#d9662f"/></g>
<g class="flame small"><path d="M122 92c6 20 24 28 24 50a25 27 0 0 1-50 0c0-12 6-18 10-26 3 6 6 9 10 10-1-14 1-24 6-34z" fill="#f7c552"/></g>
<g stroke-linecap="round" stroke-width="20"><path d="M66 194l108-24" stroke="#6d4020"/><path d="M66 170l108 24" stroke="#8c5730"/></g><g fill="#e2b27a"><circle cx="66" cy="170" r="7"/><circle cx="174" cy="170" r="7"/></g>`),

  cards: () =>
    `<div class="cards">${["#6b4a86", "#b54a30", "#2f6b7c", "#8b9a5c"].map((color, i) => `<i style="--i:${i};--c:${color}">?</i>`).join("")}</div>`,

  translation: () =>
    scene(`<g class="say"><path d="M36 40h112a22 22 0 0 1 22 22v34a22 22 0 0 1-22 22H76l-26 24v-24H36a22 22 0 0 1-22-22V62a22 22 0 0 1 22-22z" fill="#fbf5e6"/><text x="92" y="90">Hello!</text></g>
<g class="say two"><path d="M92 124h112a22 22 0 0 1 22 22v34a22 22 0 0 1-22 22h-12v24l-26-24H92a22 22 0 0 1-22-22v-34a22 22 0 0 1 22-22z" fill="#f2b33d"/><text x="148" y="174">Allô!</text></g>`),
};

// Picks the next fact before the first paint. Skipped when someone asks for less motion,
// and when they only came from another page of this site (the language link).
const PICK = `(() => {
  const loader = document.getElementById("loader");
  const figures = loader.querySelectorAll("figure");
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
  const fromHere = document.referrer.startsWith(location.origin + "/");
  if (calm || (fromHere && !reloaded)) return loader.remove();
  let n = 0;
  try {
    n = (Number(localStorage.getItem("fact")) || 0) % figures.length;
    localStorage.setItem("fact", n + 1);
  } catch {}
  figures[n].hidden = false;
  loader.classList.add("on");
})()`;

export function loadingScreen({ label, question, facts }, assets, t) {
  return `<div id="loader" role="status" aria-label="${t(label)}">
${Object.entries(facts)
  .map(([name, fact]) => `<figure hidden><div class="art" aria-hidden="true">${SCENES[name](assets)}</div><figcaption><b>${t(question)}</b>${t(fact)}</figcaption></figure>`)
  .join("\n")}
<div class="bar" aria-hidden="true"><i></i></div>
</div><script>${PICK}</script>`;
}
