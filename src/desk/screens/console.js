// The handheld console, 1280 x 720 (a 16:9 screen, so wide games fit whole and tall ones fill it standing up). My own design: two ears, a direction pad, two buttons and START.
import { C, SANS, SERIF, box, clamp, picture, poly, text } from "./draw.js";
import { cartridgeLabel } from "./emblems.js";

// state.mode says what to show:
//   idle   the console is resting on the desk
//   title  someone points at it, or just picked it up
//   peek   a cartridge is under the pointer: its picture, with genre and year as tags
//   menu   START was pressed: pick a cartridge
//   game   a cartridge is in: loading bar, then the slideshow
// Returns the areas that can be tapped, in canvas pixels.
export function drawConsole(g, w, h, t, state) {
  const { mode, text: ui, games } = state;
  if (mode === "title") return drawTitle(g, w, h, ui, state.here, games);
  if (mode === "peek") return drawPeek(g, w, h, t, games[state.game]);
  if (mode === "menu") return band(g, w, h, C.plumDark, (bh) => drawMenu(g, w, bh, t, ui, games));
  if (mode === "game") {
    if (state.loading >= 1 && state.slides?.ready) return drawGame(g, w, h, t, state, games[state.game]);
    return band(g, w, h, games[state.game]?.slug === "card-game" && state.loading >= 1 ? "#bda57a" : C.plumDark, (bh) =>
      drawGame(g, w, bh, t, state, games[state.game]),
    );
  }

  g.fillStyle = "#4a3f52";
  g.fillRect(0, 0, w, h);
  poly(
    g,
    [
      [w / 2 - 34, h / 2 - 44],
      [w / 2 + 46, h / 2],
      [w / 2 - 34, h / 2 + 44],
    ],
    "rgba(246,234,214,.55)",
  );
  return [];
}

// The menus were laid out for a 544-pixel-tall screen; on the 16:9 screen they sit in a band in the middle.
const BAND = 544;
function band(g, w, h, fill, draw) {
  const dy = Math.max(0, (h - BAND) / 2);
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(0, dy);
  const areas = draw(Math.min(h, BAND)) || [];
  g.restore();
  return areas.map((area) => ({ ...area, y: area.y + dy }));
}

// The title, big, with the five games waiting under it as little cartridges.
function drawTitle(g, w, h, ui, here, games = []) {
  const cx = w / 2;
  g.fillStyle = C.plumDark;
  g.fillRect(0, 0, w, h);
  text(g, ui.gameP, cx, h * 0.36, 214, SERIF, C.cream, w * 0.84, 0.95, "center", 1);
  const size = 156;
  const gap = 34;
  const left = cx - (games.length * size + (games.length - 1) * gap) / 2;
  games.forEach((game, i) => {
    const x = left + i * (size + gap);
    const y = h * 0.47;
    box(g, x, y, size, size * 1.18, 16, C.cream);
    g.save();
    g.beginPath();
    const inset = size * 0.083;
    g.roundRect(x + inset, y + inset, size - 2 * inset, size * 0.74, 12);
    g.clip();
    cartridgeLabel(g, game.slug, x + inset, y + inset, size - 2 * inset, size * 0.74);
    g.restore();
    for (let pin = 0; pin < 3; pin++) box(g, x + size * (0.2 + pin * 0.22), y + size * 0.93, size * 0.15, size * 0.16, 6, C.rust);
  });
  if (here) text(g, ui.pickSub, cx, h * 0.89, 46, SANS, "#f3d9a4", w * 0.7, 1, "center", 1);
  return [];
}

function drawPeek(g, w, h, t, game) {
  if (!picture(g, game.cover, 0, 0, w, h, Math.min(1, t / 6))) drawCards(g, w, h, t);

  // A soft shadow at the bottom keeps the tags readable on any picture.
  const shadow = g.createLinearGradient(0, h * 0.62, 0, h);
  shadow.addColorStop(0, "rgba(38,24,52,0)");
  shadow.addColorStop(1, "rgba(38,24,52,.6)");
  g.fillStyle = shadow;
  g.fillRect(0, h * 0.62, w, h * 0.38);

  g.font = `600 38px ${SANS}`;
  const tags = game.tags.map((label) => ({ label, width: g.measureText(label).width + 60 }));
  const total = tags.reduce((sum, tag) => sum + tag.width, 0) + 18 * (tags.length - 1);
  let x = (w - total) / 2;
  tags.forEach((tag, i) => {
    box(g, x, h - 128, tag.width, 72, 36, "rgba(40,24,10,.35)");
    box(g, x, h - 134, tag.width, 72, 36, i ? C.cream : C.honey);
    text(g, tag.label, x + tag.width / 2, h - 85, 38, `600 ${SANS}`, C.ink, tag.width, 1, "center", 1);
    x += tag.width + 18;
  });
  return [];
}

function drawMenu(g, w, h, t, ui, games) {
  drawConfetti(g, w, h, t);
  text(g, ui.pick, w / 2, 92, 60, SERIF, C.cream, w - 80, 1, "center", 1);
  const left = (w - (games.length * 170 - 12)) / 2; // the row stays in the middle of the wide screen
  return games.map((game, i) => {
    const x = left + i * 170;
    const y = 150 + Math.sin(t * 2 + i) * 5;
    if (Math.floor(t * 1.2) % 5 === i) box(g, x - 8, y - 8, 174, 226, 24, C.honey); // the highlight walks along the row
    box(g, x, y, 158, 210, 18, C.cream);
    g.save();
    g.beginPath();
    g.roundRect(x + 13, y + 13, 132, 120, 10);
    g.clip();
    cartridgeLabel(g, game.slug, x + 13, y + 13, 132, 120);
    g.restore();
    for (let pin = 0; pin < 3; pin++) box(g, x + 31 + pin * 36, y + 166, 24, 28, 6, C.rust);
    text(g, game.name, x + 79, y + 250, 25, SANS, C.cream, 164, 1.02, "center", 3);
    return { x: x - 5, y: 130, w: 168, h: 340, go: i + 1 };
  });
}

function drawGame(g, w, h, t, state, game) {
  if (state.loading < 1) {
    g.fillStyle = C.plumDark;
    g.fillRect(0, 0, w, h);
    box(g, w / 2 - 190, h / 2 - 12, 380, 24, 12, C.plum);
    box(g, w / 2 - 190, h / 2 - 12, Math.max(24, 380 * state.loading), 24, 12, C.honey);
    return [];
  }
  if (state.slides?.ready) {
    state.slides.draw(g, 0, 0, w, h, state.now);
    return [];
  }
  if (game.slug === "card-game") drawCards(g, w, h, t, state.sincePress);
  else drawConfetti(g, w, h, t); // pictures are still on their way
  box(g, w / 2 - 235, 22, 470, 60, 30, "rgba(46,42,30,.82)");
  text(g, game.name, w / 2, 64, 42, SERIF, C.cream, 440, 1, "center", 1);
  return [];
}

function drawConfetti(g, w, h, t) {
  g.fillStyle = C.plumDark;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    const x = ((i * 97 + t * 26) % (w + 120)) - 60;
    const y = 80 + ((i * 71) % 380);
    poly(
      g,
      [
        [x, y],
        [x + 24, y + 16],
        [x, y + 32],
      ],
      i % 3 ? "rgba(183,154,196,.35)" : "rgba(217,154,54,.6)",
    );
  }
}

// The card game is under NDA. Press a button and the cards flip, but they never say what they are.
export function drawCards(g, w, h, t, sincePress = 9) {
  g.fillStyle = "#bda57a";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#b09769";
  g.beginPath();
  g.ellipse(w / 2, h * 0.62, w * 0.42, h * 0.3, 0, 0, Math.PI * 2);
  g.fill();
  const backs = [C.plum, C.rust, C.teal, C.sage, C.ink];
  backs.forEach((back, i) => {
    const flip = sincePress < 1.5 ? clamp((sincePress - i * 0.1) * 1.6) : 0;
    const side = Math.cos(flip * Math.PI * 2);
    const jump = Math.max(0, Math.sin(flip * Math.PI)) * 50;
    g.save();
    g.translate(w / 2 + (i - 2) * 138, 300 + Math.abs(i - 2) * 16 + Math.sin(t * 1.6 + i) * 7 - jump);
    g.rotate((i - 2) * 0.09);
    g.scale(Math.max(0.05, Math.abs(side)), 1);
    box(g, -58, -86, 116, 172, 14, C.cream);
    box(g, -49, -77, 98, 154, 9, side < 0 ? C.honey : back);
    g.fillStyle = C.cream;
    g.font = `600 70px ${SANS}`;
    g.textAlign = "center";
    g.fillText(side < 0 ? "★" : "?", 0, 24);
    g.restore();
  });
}
