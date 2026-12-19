// Everything printed or written by hand: the name plate, the diploma, the book spine, the envelope,
// the LinkedIn polaroid and the sticky notes.
import { C, HANDWRITTEN, MEDIA, SANS, SCRIPT, SERIF, star, text } from "./draw.js";

// [mesh name in the 3D model, what to draw, canvas width, canvas height]
export const PAPERS = [
  ["SCR_tag", "plate", 1120, 392],
  ["SCR_picture", "diploma", 768, 532],
  ["SCR_plate", "diploma-plate", 432, 76],
  ["SCR_spine", "spine", 170, 512],
  ["SCR_start", "start", 378, 76],
  ["SCR_env", "envelope", 720, 140],
  ["SCR_invite", "polaroid", 384, 384],
  ["SCR_mug", "mug", 600, 512],
  ["NOTE1", "note1", 256, 256],
  ["NOTE2", "note2", 256, 256],
  ["NOTE3", "note3", 256, 256],
  ["NOTE4", "note4", 256, 256],
];

// These use fonts that appear nowhere else on the page. Instead of making every visitor download
// them, tools/lettering.mjs draws them once and saves the result as images.
export const PREDRAWN = ["plate", "envelope", "note1", "note2", "note3", "note4"];

export function drawPaper(kind, g, w, h, content) {
  g.clearRect(0, 0, w, h);
  const ready = MEDIA[`lettering-${kind}`];
  if (ready) return g.drawImage(ready, 0, 0, w, h);
  if (kind.startsWith("note")) return drawNote(g, w, h, content.notes, Number(kind[4]) - 1);
  DRAW[kind](g, w, h, content.ui);
}

const centered = (g, words, x, y, size, font, color, max) => text(g, words, x, y, size, font, color, max, 1, "center", 1);

const DRAW = {
  // Printed on the clear acrylic: the name in calligraphy, a thin line, the role in spaced capitals.
  plate(g, w, h, ui) {
    const ink = "#17130f";
    centered(g, "Ines Rabiey", w / 2, h * 0.58, 230, SCRIPT, ink, w - 70);
    g.fillStyle = ink;
    g.fillRect(w * 0.2, h * 0.68, w * 0.6, 3);
    g.letterSpacing = "9px";
    centered(g, ui.tag.toUpperCase(), w / 2 + 4.5, h * 0.84, 44, `500 ${SANS}`, ink, w - 120);
    g.letterSpacing = "0px";
  },

  diploma(g, w, h, ui) {
    g.fillStyle = C.cream;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = C.honey;
    g.lineWidth = 14;
    g.strokeRect(24, 24, w - 48, h - 48);
    // Big and easy to read from the desk: this is the way to the resume.
    centered(g, ui.plate, w / 2, h * 0.6, 150, SERIF, C.rust, w - 110);
    star(g, w / 2, h * 0.8, 42, C.honey);
  },

  "diploma-plate"(g, w, h, ui) {
    g.fillStyle = C.honey;
    g.fillRect(0, 0, w, h);
    centered(g, `${ui.dipA} ${ui.dipB}`, w / 2, 56, 48, SERIF, C.ink, w - 24);
  },

  spine(g, w, h, ui) {
    g.fillStyle = "#7d9455";
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 2);
    let size = 130;
    g.font = `${size}px ${SERIF}`;
    while (g.measureText(ui.spine).width > h - 24) g.font = `${--size}px ${SERIF}`;
    g.fillStyle = C.cream;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(ui.spine, 0, 6);
    g.setTransform(1, 0, 0, 1, 0, 0);
  },

  start(g, w, h) {
    g.fillStyle = C.honey;
    g.fillRect(0, 0, w, h);
    centered(g, "START", w / 2, h * 0.72, h * 0.66, SANS, C.ink, w - 10);
  },

  // Printed on the white mug in black, on a clear background so only the letters show.
  mug(g, w, h) {
    ["BEST", "DESIGNER", "EVER!"].forEach((word, i) =>
      centered(g, word, w / 2, h * (0.3 + i * 0.25), 104, `700 ${SANS}`, "#17130f", w - 30),
    );
  },
  envelope(g, w, h, ui) {
    // a small handwritten line on the flap, in the sticky notes' hand
    centered(g, ui.env, w / 2, h * 0.72, 112, HANDWRITTEN, C.ink, w - 60);
  },

  polaroid(g, w, h) {
    const logo = MEDIA.linkedin;
    g.fillStyle = logo ? "#007ebb" : "#e9e2cf";
    g.fillRect(0, 0, w, h);
    if (logo) g.drawImage(logo, 0, 0, w, h);
    else centered(g, "LinkedIn", w / 2, h / 2 + 26, 96, `600 ${SANS}`, C.ink, w - 40);
  },
};

// All four notes use the same letter size: the biggest one that fits the longest word.
function drawNote(g, w, h, notes, index) {
  const words = notes[index].paper.split(" ");
  const everyWord = notes.flatMap((note) => note.paper.split(" "));
  let size = 120;
  g.font = `${size}px ${HANDWRITTEN}`;
  while (Math.max(...everyWord.map((word) => g.measureText(word).width)) > w - 46) g.font = `${--size}px ${HANDWRITTEN}`;

  const tucked = index % 2 === 1 ? 13 : 0; // notes 2 and 4 sit partly under the one on their left
  g.save();
  g.translate(w / 2 + tucked, h / 2 + 12);
  g.rotate(-0.03);
  g.fillStyle = g.strokeStyle = index > 1 ? "#fff9e6" : "#2e1c0c";
  g.lineWidth = size * 0.02;
  g.lineJoin = "round";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  words.forEach((word, i) => {
    const y = words.length > 1 ? (i ? size * 0.72 : -size * 0.12) : size * 0.28;
    g.strokeText(word, 0, y);
    g.fillText(word, 0, y);
  });
  g.restore();
}
