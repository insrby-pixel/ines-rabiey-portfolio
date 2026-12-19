// The slideshow on the console and on the computer: pictures and short gameplay videos, one after the other.
import { C, MEDIA, box, dot, isTall, picture, sizeOf } from "./draw.js";

const STILL = 4200; // how long a picture stays, in ms
const OPENING = 1500; // the key art on the console: a quick title screen, then straight to the gameplay
const CHANGE = 600; // how long the move to the next one takes

export class Slideshow {
  constructor(names, now, { opening = false } = {}) {
    this.names = names;
    this.opening = opening && names.length > 1;
    this.index = 0;
    this.previous = -1;
    this.startedAt = now;
  }

  // How long the picture on screen stays. A video plays once, then we move on.
  get stay() {
    const media = MEDIA[this.current];
    if (media?.duration) return media.duration * 1000 - 150;
    return this.opening && this.index === 0 ? OPENING : STILL;
  }

  get current() {
    return this.names[this.index];
  }

  // True while a tall phone screenshot is showing. The desk uses it to turn the console on its side.
  get tall() {
    return isTall(this.current);
  }

  get ready() {
    return this.names.length > 0 && this.names.every((name) => MEDIA[name]);
  }

  next(now) {
    if (this.names.length < 2) return;
    this.previous = this.index;
    this.index = (this.index + 1) % this.names.length;
    this.startedAt = now;
    const media = MEDIA[this.current];
    if (media?.play) media.currentTime = 0;
  }

  update(now) {
    if (now - this.startedAt > this.stay) this.next(now);
    // Only the video on screen plays. The others wait, so they cost nothing.
    for (const name of this.names) {
      const m = MEDIA[name];
      if (!m?.play) continue;
      if (name === this.current && m.paused) m.play().catch(() => {});
      if (name !== this.current && !m.paused && now - this.startedAt > CHANGE) m.pause();
    }
  }

  stop() {
    for (const name of this.names) MEDIA[name]?.pause?.();
  }

  draw(g, x, y, w, h, now, radius = 0) {
    const age = now - this.startedAt;
    const change = Math.min(1, age / CHANGE);
    const before = this.previous >= 0 ? this.names[this.previous] : null;
    const bothTall = before && this.tall && isTall(before);
    const zoom = MEDIA[this.current].play ? 0 : Math.min(1, age / this.stay);

    if (bothTall && change < 1) {
      // Phone screenshots swipe to the left, like in an app store.
      const eased = 1 - (1 - change) ** 3;
      drawTall(g, before, x, y, w, h, -eased);
      drawTall(g, this.current, x, y, w, h, 1 - eased);
    } else {
      const show = (name, z) => (isTall(name) && !radius ? drawTall(g, name, x, y, w, h, 0) : picture(g, name, x, y, w, h, z, radius));
      if (before && change < 1) show(before, 0);
      g.globalAlpha = before ? change : 1;
      show(this.current, zoom);
      g.globalAlpha = 1;
    }
    this.drawDots(g, x, y, w, h, radius);
  }

  drawDots(g, x, y, w, h, radius) {
    const n = this.names.length;
    if (n < 2) return;
    g.save();
    if (this.tall && !radius) {
      // On the standing console the dots go at the top, turned with the picture, so they stay off the slogan.
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      [w, h] = turnPage(g, x, y, w, h);
      // The standing screen is seen smaller, so its dots are drawn bigger, near the top.
      g.translate(x + w / 2, y + 96);
      g.scale(1.8, 1.8);
      g.translate(-(x + w / 2), -(y + 96));
      h = 96 + 28;
    }
    const cx = x + w / 2;
    box(g, cx - n * 15 - 10, y + h - 42, n * 30 + 20, 28, 14, "rgba(32,24,16,.72)");
    for (let i = 0; i < n; i++)
      dot(g, cx + (i - (n - 1) / 2) * 30, y + h - 28, i === this.index ? 8 : 5, i === this.index ? C.honey : C.cream);
    g.restore();
  }
}

// Turns the canvas a quarter so "up" matches the console once it stands on its side.
function turnPage(g, x, y, w, h) {
  g.translate(x + w, y);
  g.rotate(Math.PI / 2);
  g.translate(-x, -y);
  return [h, w];
}

// A phone screenshot on the standing console. If the shapes ever differ a little, a blown-up,
// darkened copy of the same picture fills what is left. shift moves it sideways: -1 is off to the left, 1 off to the right.
function drawTall(g, name, x, y, w, h, shift) {
  const media = MEDIA[name];
  const [mw, mh] = sizeOf(media);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const [pw, ph] = turnPage(g, x, y, w, h);
  g.translate(shift * pw, 0);
  picture(g, name, x, y, pw + 1, ph, 1);
  g.fillStyle = "rgba(38,24,52,.72)";
  g.fillRect(x, y, pw + 1, ph);
  // The standing screen is 9:16 like the screenshots, so the picture fills it (any extra comes off the top).
  const scale = Math.max(pw / mw, ph / mh);
  const width = mw * scale;
  const height = mh * scale;
  // The bottom holds the slogan, so if something has to be cut it is the top.
  g.drawImage(media, x + (pw - width) / 2, y + ph - height, width, height);
  g.restore();
}
