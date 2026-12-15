// Everything printed or written by hand: the name plate, the diploma, the book spine, the envelope,
// the LinkedIn polaroid and the sticky notes.
import { C, ENGRAVED, HANDWRITTEN, MEDIA, SANS, SERIF, star, text } from "./draw.js";

// [mesh name in the 3D model, what to draw, canvas width, canvas height]
export const PAPERS = [
  ["SCR_tag", "plate", 1120, 392],
  ["SCR_picture", "diploma", 768, 512],
  ["SCR_plate", "diploma-plate", 470, 76],
  ["SCR_spine", "spine", 170, 512],
  ["SCR_start", "start", 230, 76],
  ["SCR_env", "envelope", 720, 178],
  ["SCR_invite", "polaroid", 384, 384],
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
  // Engraved letters: a dark edge above, a light edge below, then the letter itself.
  plate(g, w, h, ui) {
    const engrave = (words, y, size, spacing) => {
      g.letterSpacing = `${spacing}px`;
      const x = w / 2 + spacing / 2;
      centered(g, words, x - 2, y - 3, size, ENGRAVED, "#3a2002", w - 60);
      centered(g, words, x + 2, y + 4, size, ENGRAVED, "#fffbd8", w - 60);
      centered(g, words, x, y, size, ENGRAVED, "#5d3503", w - 60);
      g.letterSpacing = "0px";
    };
    engrave("INES RABIEY", h * 0.6, 262, 8);
    engrave(ui.tag.toUpperCase(), h * 0.88, 86, 5);
  },

  diploma(g, w, h, ui) {
    g.fillStyle = C.cream;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = C.honey;
    g.lineWidth = 14;
    g.strokeRect(24, 24, w - 48, h - 48);
    centered(g, ui.dipA, w / 2, 262, 250, SERIF, C.rust, w - 130);
    centered(g, ui.dipB, w / 2, 372, 92, SERIF, C.ink, w - 110);
    star(g, w / 2, 438, 42, C.honey);
  },

  "diploma-plate"(g, w, h, ui) {
    g.fillStyle = C.honey;
    g.fillRect(0, 0, w, h);
    centered(g, ui.plate, w / 2, 60, 66, SERIF, C.ink, w - 20);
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

  envelope(g, w, h, ui) {
    centered(g, ui.env, w / 2, h * 0.82, 186, SERIF, C.ink, w - 120);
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
