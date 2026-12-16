// The computer, 1464 x 818: a desktop with one folder per UX project, and a folder window with tabs.
import { C, MEDIA, SANS, SERIF, box, clamp, dot, picture, poly, text } from "./draw.js";

const FOLDER_COLORS = ["#b54a30", "#6b4a86", "#2f6b7c", "#d99a36", "#b3c08a"];
const darkTextOn = (i) => i === 3 || i === 4; // honey and sage are too light for cream text

export function drawMonitor(g, w, h, t, state) {
  const { mode, text: ui, projects } = state;
  drawWallpaper(g, w, h);
  if (mode === "idle") {
    FOLDER_COLORS.forEach((color, i) => folder(g, 240 + i * 246, 420, 170, color));
    cursor(g, 1010, 560);
    return [];
  }
  if (mode === "title") {
    text(g, ui.uxP, w / 2, 370, 178, SERIF, C.cream, w - 120, 0.95, "center", 1);
    FOLDER_COLORS.forEach((color, i) => folder(g, 292 + i * 220, 590, 142, color, i === 3 ? 0.8 : 0));
    cursor(g, 986, 610);
    return [];
  }
  if (state.compact) return mode === "desk" ? drawDesktopOnPhone(g, w, t, ui, projects) : drawWindowOnPhone(g, w, h, t, state);
  return mode === "desk" ? drawDesktop(g, w, t, ui, projects, state.hover) : drawWindow(g, w, h, t, state);
}

function drawWallpaper(g, w, h) {
  g.fillStyle = C.tealDark;
  g.fillRect(0, 0, w, h);
  dot(g, 180, 760, 330, "#2a5c6a");
  dot(g, 1250, 120, 260, "#2a5c6a");
  dot(g, 1330, 800, 210, "#34707d");
}

function cursor(g, x, y) {
  poly(
    g,
    [
      [x, y],
      [x, y + 80],
      [x + 20, y + 62],
      [x + 34, y + 94],
      [x + 50, y + 86],
      [x + 36, y + 56],
      [x + 62, y + 54],
    ],
    C.cream,
  );
}

function drawDesktop(g, w, t, ui, projects, hover) {
  text(g, ui.uxP, w / 2, 210, 120, SERIF, C.cream, w, 1, "center", 1);
  return projects.map((project, i) => {
    const x = 180 + i * 276;
    const y = 470 + Math.sin(t * 1.6 + i) * 6;
    const over = hover?.[i + 1] || 0;
    g.save();
    g.translate(x, y - over * 16);
    g.rotate(Math.sin(t * 8) * 0.022 * over);
    g.scale(1 + 0.16 * over, 1 + 0.16 * over);
    folder(g, 0, 0, 190, FOLDER_COLORS[i], over);
    g.restore();
    if (over > 0.02) {
      g.globalAlpha = over;
      box(g, x - 46 * over, y + 160, 92 * over, 7, 3.5, C.honey);
      g.globalAlpha = 1;
    }
    text(g, project.name, x, y + 142, 31, SANS, over > 0.5 ? "#ffdf9a" : C.cream, 250, 1.1, "center", 2);
    return { x: x - 120, y: y - 110, w: 240, h: 300, go: i + 1 };
  });
}

// ---------- on a phone the computer is small, so it shows less, bigger ----------
function drawDesktopOnPhone(g, w, t, ui, projects) {
  text(g, ui.uxP, w / 2, 150, 130, SERIF, C.cream, w, 1, "center", 1);
  return projects.map((project, i) => {
    const firstRow = i < 3;
    const x = firstRow ? 280 + i * 452 : 506 + (i - 3) * 452;
    const y = (firstRow ? 320 : 590) + Math.sin(t * 1.6 + i) * 5;
    folder(g, x, y, 180, FOLDER_COLORS[i]);
    text(g, project.name, x, y + 142, 50, SANS, C.cream, 420, 1, "center", 1);
    return { x: x - 210, y: y - 100, w: 420, h: 262, go: i + 1 };
  });
}

function drawWindowOnPhone(g, w, h, t, { project: open, projects, act, slides, now }) {
  const left = 30;
  const right = w - 30;
  const top = 138;
  const bottom = h - 28;
  const tappable = [];
  let x = left + 24;
  let openTab;
  projects.forEach((project, i) => {
    const width = i === open ? 676 : 148;
    if (i === open) openTab = [x, width];
    else box(g, x, top - 70, width, 110, 24, FOLDER_COLORS[i]);
    tappable.push({ x, y: 0, w: width, h: 150, go: i + 1 });
    x += width + 14;
  });
  box(g, openTab[0], top - 96, openTab[1], 140, 28, FOLDER_COLORS[open]);
  text(g, projects[open].name, openTab[0] + openTab[1] / 2, top - 30, 58, `600 ${SANS}`, darkTextOn(open) ? C.ink : C.cream, 620, 1, "center", 1);
  box(g, left, top - 4, right - left, bottom - top + 8, 28, FOLDER_COLORS[open]);

  const y = top + 20 + (1 - clamp(act * 2.4)) * 260;
  g.save();
  g.beginPath();
  g.roundRect(left + 20, top + 16, right - left - 40, bottom - top - 32, 18);
  g.clip();
  box(g, left + 20, y, right - left - 40, bottom - top, 18, C.paper);
  const room = [right - left - 40, bottom - top - 32];
  const width = Math.min(room[0], (room[1] * 1920) / 1056); // the pictures are 1920 x 1056: show them whole
  if (slides?.ready) slides.draw(g, (w - width) / 2, y - 4, width, room[1], now);
  else if (projects[open].slug === "thesis") {
    g.translate(left + 60, y + 4);
    g.scale(1.22, 1.22);
    drawSurvey(g, 0, 0, (right - left - 120) / 1.22, t);
  }
  g.restore();
  return tappable;
}

function drawWindow(g, w, h, t, { project: open, projects, act, hover, slides, now }) {
  const left = 50;
  const right = w - 50;
  const top = 130;
  const bottom = h - 34;
  const tappable = [];

  const tab = (i, lift) => {
    const x = left + 24 + i * 262;
    if (i !== open) lift += 12 * (hover?.[i + 1] || 0);
    box(g, x, top - 74 - lift, 250, 110, 22, FOLDER_COLORS[i]);
    text(g, projects[i].name, x + 125, top - 28 - lift, 29, SANS, darkTextOn(i) ? C.ink : C.cream, 216, 1, "center", 1);
    tappable.push({ x, y: 30, w: 250, h: 100, go: i + 1 });
  };

  // Closed tabs first, then the folder, then the open tab in front.
  projects.forEach((_, i) => i !== open && tab(i, 0));
  box(g, left, top + 4, right - left, bottom - top, 26, "#b59c6b");
  tab(open, 12);
  box(g, left, top - 4, right - left, bottom - top + 8, 26, FOLDER_COLORS[open]);

  // The sheet slides up into the folder when the project opens.
  const project = projects[open];
  const y = top + 22 + (1 - clamp(act * 2.4)) * 260;
  g.save();
  g.beginPath();
  g.roundRect(left + 20, top + 18, right - left - 40, bottom - top - 34, 16);
  g.clip();
  box(g, left + 26, y, right - left - 52, bottom - top, 16, C.paper);
  const { headline } = project;
  if (project.subtitle) {
    // The thesis: say what it is, then its full title.
    text(g, project.name, left + 72, y + 92, 40, `600 ${SANS}`, FOLDER_COLORS[open], 490, 1, "left", 1);
    text(g, headline, left + 72, y + 152, 54, SERIF, C.ink, 500, 1.06, "left", 7);
  } else text(g, headline, left + 72, y + 108, headline.length > 30 ? 68 : 84, SERIF, C.ink, 490, 0.98, "left", 5);
  box(g, left + 72, y + 452, 400, 108, 24, FOLDER_COLORS[open]);
  text(g, project.result.value, left + 100, y + 526, 66, SERIF, open > 2 ? C.ink : C.cream, 350, 1, "left", 1);

  if (slides?.ready) drawBrowser(g, left + 600, y, right - left - 664, slides, now);
  else if (project.slug === "thesis") drawSurvey(g, left + 620, y + 24, right - left - 700, t);
  g.restore();
  return tappable;
}

// A small browser window with the screenshots, and the first three as thumbnails below.
function drawBrowser(g, x, y, w, slides, now) {
  const h = w * 0.55;
  box(g, x - 10, y + 18, w + 20, h + 58, 18, C.ink);
  [C.rust, C.honey, C.sage].forEach((color, i) => dot(g, x + 14 + i * 26, y + 38, 7, color));
  slides.draw(g, x, y + 58, w, h, now, 8);
  const names = slides.names.slice(0, 3);
  if (names.length < 2) return;
  const tw = (w - 16 * (names.length - 1)) / names.length;
  names.forEach((name, i) => picture(g, name, x + i * (tw + 16), y + h + 92, tw, Math.min(tw * 0.55, 128), 0, 10));
}

// The thesis: one dot per player in the study. All 96 of them.
function drawSurvey(g, x, y, w, t) {
  const colors = [C.teal, C.rust, C.sage, C.honey, C.plum];
  for (let i = 0; i < 96; i++) {
    const row = Math.floor(i / 16);
    dot(g, x + 26 + ((i % 16) * (w - 52)) / 15, y + 44 + row * 50 + Math.sin(t * 2 + i * 0.4) * 3, 13, colors[row % 5]);
  }
  colors.forEach((color, i) => {
    const length = 0.45 + 0.4 * Math.abs(Math.sin(i * 1.7 + 1)); // decorative, these bars are not data
    box(g, x + 14, y + 356 + i * 26, w - 28, 14, 7, "#d8d3bb");
    box(g, x + 14, y + 356 + i * 26, (w - 28) * length * Math.min(1, 0.7 + 0.05 * Math.sin(t + i)), 14, 7, color);
  });
}

// A folder. open goes from 0 to 1 and makes the papers peek out.
function folder(g, x, y, s, color, open = 0) {
  box(g, x - s / 2, y - s * 0.42, s * 0.45, s * 0.3, 14, color);
  box(g, x - s / 2, y - s * 0.3, s, s * 0.72, 18, color);
  if (open > 0.01) {
    g.save();
    g.translate(x + s * 0.1, y);
    g.rotate(0.1 * open);
    box(g, -s * 0.38, -s * (0.22 + 0.26 * open), s * 0.76, s * 0.5, 8, "#e4d8ba");
    g.restore();
  }
  box(g, x - s * 0.42, y - s * (0.22 + 0.16 * open), s * 0.84, s * 0.5, 8, C.paper);
  if (open > 0.3) {
    for (let line = 0; line < 2; line++)
      box(g, x - s * 0.32, y - s * (0.15 + 0.16 * open) + line * 17, s * (line ? 0.34 : 0.5), 7, 3.5, "#cdbfa2");
  }
  box(g, x - s / 2, y - s * 0.12, s, s * 0.56, 18, color);
  box(g, x - s * 0.18, y + s * 0.2, s * 0.36, 10, 5, "rgba(246,234,214,.6)");
}
