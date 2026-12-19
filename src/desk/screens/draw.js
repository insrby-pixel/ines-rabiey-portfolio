// Small drawing helpers shared by every screen on the desk.
// The console, the phone, the computer and the paper are all plain 2D canvases
// that get mapped onto the 3D models.

// Pictures and videos, by file name. The desk fills this in as files finish loading,
// so a screen can simply ask "do I have it yet?" and draw something simpler if not.
export const MEDIA = {};

export const SERIF = "Marcellus, Georgia, serif";
export const SANS = "Geist, system-ui, sans-serif";
export const ENGRAVED = '"Bebas Neue", Impact, sans-serif';
export const SCRIPT = '"Great Vibes", cursive'; // the name on the acrylic plate
export const HANDWRITTEN = '"Caveat Brush", cursive'; // the sticky notes

// The whole site uses these colours. They were picked from one reference photo of a kitchen.
export const C = {
  ink: "#2e2a1e",
  cream: "#f6ead6",
  paper: "#f3ecd6",
  plum: "#6b4a86",
  plumDark: "#4a3260",
  honey: "#d99a36",
  rust: "#b54a30",
  rose: "#e9b79a",
  teal: "#2f6b7c",
  tealDark: "#214d5a",
  mint: "#9cc7bd",
  sage: "#8b9a5c",
  forest: "#2c4634",
  sand: "#cdb78f",
};

export const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));

export function box(g, x, y, w, h, radius, color) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fill();
}

export function dot(g, x, y, radius, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, radius, 0, Math.PI * 2);
  g.fill();
}

export function poly(g, points, color) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
}

export function heart(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r);
  g.fill();
}

export function star(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const reach = i % 2 ? r * 0.48 : r;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(x + reach * Math.cos(angle), y + reach * Math.sin(angle));
  }
  g.fill();
}

// A little bear. He shows up in the TikTok post.
export function bear(g, x, y, r, color) {
  dot(g, x - r * 0.55, y - r * 0.72, r * 0.36, color);
  dot(g, x + r * 0.55, y - r * 0.72, r * 0.36, color);
  dot(g, x, y, r, color);
  dot(g, x, y + r * 0.2, r * 0.42, C.cream);
  dot(g, x - r * 0.34, y - r * 0.16, r * 0.11, C.ink);
  dot(g, x + r * 0.34, y - r * 0.16, r * 0.11, C.ink);
  dot(g, x, y + r * 0.08, r * 0.12, C.ink);
}

// Draws text and returns the y of the next line.
// With lines = 1 the text shrinks until it fits. Otherwise it wraps.
export function text(g, words, x, y, size, font, color, max = 1e4, lineHeight = 1.08, align = "left", lines = 9) {
  // Marcellus is a wide font, so it is drawn a bit smaller to take the same room as the others.
  if (font === SERIF) size = Math.round(size * 0.84);

  let weight = "";
  if (/^\d00 /.test(font)) {
    weight = font.slice(0, 4);
    font = font.slice(4);
  }
  const setFont = (px) => (g.font = `${weight}${px}px ${font}`);
  setFont(size);
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";

  if (lines === 1) {
    while (size > 12 && g.measureText(words).width > max) setFont(--size);
    g.fillText(words, x, y);
    return y + size * lineHeight;
  }

  const rows = [];
  let row = "";
  for (const word of String(words).split(" ")) {
    const longer = row ? `${row} ${word}` : word;
    if (row && g.measureText(longer).width > max) {
      rows.push(row);
      row = word;
    } else row = longer;
  }
  rows.push(row);
  rows.slice(0, lines).forEach((r, i) => g.fillText(r, x, y + i * size * lineHeight));
  return y + Math.min(rows.length, lines) * size * lineHeight;
}

// Videos and images keep their size under different names.
export const sizeOf = (media) => [
  media.videoWidth || media.naturalWidth || media.width,
  media.videoHeight || media.naturalHeight || media.height,
];
export const isTall = (name) => {
  const media = MEDIA[name];
  if (!media) return false;
  const [w, h] = sizeOf(media);
  return h > w;
};

// Fills a box with a picture (or the current frame of a video), cropping what does not fit.
// zoom goes from 0 to 1 and makes still pictures drift closer, so they feel less static.
export function picture(g, name, x, y, w, h, zoom = 0, radius = 0) {
  const media = MEDIA[name];
  if (!media) return false;
  const [mw, mh] = sizeOf(media);
  const scale = Math.max(w / mw, h / mh) * (1 + 0.07 * zoom);
  const cw = w / scale;
  const ch = h / scale;
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.clip();
  g.drawImage(media, (mw - cw) / 2, (mh - ch) / 2, cw, ch, x, y, w, h);
  g.restore();
  return true;
}
