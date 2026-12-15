// What is printed on each cartridge: the game's own art, or a drawn emblem when there is none to show.
import { C, SANS, box, picture } from "./draw.js";

const LABEL_ART = {
  "reckless-rivals": "label-reckless-rivals",
  "plush-parade": "label-plush-parade",
  "lucky-me": "label-lucky-me",
  "fire-keeper": "label-fire-keeper",
};
export const LABEL_FILES = Object.values(LABEL_ART);

export function cartridgeLabel(g, slug, x, y, w, h) {
  const art = LABEL_ART[slug];
  if (art && picture(g, art, x, y, w, h)) return;
  // The card game is under NDA, so its label only shows three face-down cards.
  g.fillStyle = C.sand;
  g.fillRect(x, y, w, h);
  if (art) return; // the real label is still loading
  const s = Math.min(w, h) * 0.92;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  for (const [angle, color] of [
    [-0.28, "#8b7a5c"],
    [0, "#5f4f3b"],
    [0.28, C.ink],
  ]) {
    g.save();
    g.rotate(angle);
    box(g, -s * 0.15, -s * 0.3, s * 0.3, s * 0.46, s * 0.04, color);
    g.restore();
  }
  g.fillStyle = C.cream;
  g.font = `600 ${s * 0.3}px ${SANS}`;
  g.textAlign = "center";
  g.fillText("?", s * 0.1, s * 0.04);
  g.restore();
}
