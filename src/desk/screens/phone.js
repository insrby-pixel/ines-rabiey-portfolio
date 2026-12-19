// The phone, 512 x 1000. My own little app: one full-screen post per marketing project.
// The numbers come from the project text, so there is only one place to edit them.
import { C, MEDIA, SANS, SERIF, bear, box, clamp, dot, heart, picture, poly, star, text } from "./draw.js";

// One post per channel. act = seconds since this post came on screen.
const POSTS = {
  // TikTok: the view counter runs up while two bears dance.
  video(g, w, h, t, act, post) {
    g.fillStyle = C.rose;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      const y = i * 210;
      poly(
        g,
        [
          [-40, 220 + y],
          [w + 40, 80 + y],
          [w + 40, 170 + y],
          [-40, 310 + y],
        ],
        i % 2 ? "#e3a583" : "#efc7ae",
      );
    }
    bear(g, w / 2 - 20, 600 - Math.abs(Math.sin(t * 3.4)) * 46, 124, C.rust);
    bear(g, 110, 690 - Math.abs(Math.cos(t * 3.4)) * 30, 56, C.teal);
    for (let i = 0; i < 6; i++) {
      const rise = (t * 0.35 + i / 6) % 1;
      g.globalAlpha = 1 - rise;
      heart(g, w - 78 + Math.sin(rise * 7 + i) * 22, 700 - rise * 420, 20 + (i % 3) * 7, i % 2 ? C.rust : C.cream);
      g.globalAlpha = 1;
    }
    const views = Math.round(992 * clamp((act - 0.1) / 0.7));
    text(g, `+${views}${post.percent}`, w / 2, 258, 130, SERIF, C.ink, w, 1, "center");
    text(g, post.result.label, w / 2, 310, 32, SANS, C.ink, w - 130, 1.05, "center", 2);
  },

  // Creator outreach: a list that keeps scrolling, with a check mark for a good fit.
  creators(g, w, h, t, act, post) {
    g.fillStyle = C.mint;
    g.fillRect(0, 0, w, h);
    text(g, post.name, w / 2, 178, 54, SERIF, C.tealDark, w - 130, 1, "center", 1);
    const row = 124;
    const moved = t * 52;
    g.save();
    g.beginPath();
    g.rect(0, 226, w, 480);
    g.clip();
    for (let i = -1; i < 6; i++) {
      const who = (((i - Math.floor(moved / row)) % 5) + 5) % 5;
      const y = 236 + i * row + (moved % row);
      const fits = who !== 2;
      box(g, 52, y, w - 104, 106, 26, C.cream);
      dot(g, 112, y + 53, 32, [C.plum, C.rust, C.sage, C.honey, C.teal][who]);
      box(g, 164, y + 28, 130 + who * 12, 18, 9, C.ink);
      box(g, 164, y + 60, 180 - who * 14, 14, 7, "#cdbfa2");
      dot(g, w - 92, y + 53, 22, fits ? C.sage : "#d8ccb2");
      if (!fits) continue;
      g.strokeStyle = C.cream;
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(w - 102, y + 53);
      g.lineTo(w - 94, y + 62);
      g.lineTo(w - 81, y + 44);
      g.stroke();
    }
    g.restore();
    resultCard(g, w, post);
  },

  // Discord: messages pop in one by one, with the bee emotes I drew for the server.
  chat(g, w, h, t, act, post) {
    g.fillStyle = C.plumDark;
    g.fillRect(0, 0, w, h);
    text(g, post.name, w / 2, 178, 50, SERIF, C.cream, w - 60, 1, "center", 1);
    const bees = MEDIA["bee-emotes"]; // six emotes side by side, 160 px each
    const messages = [
      { right: false, width: 250, color: C.honey },
      { right: true, width: 190, color: C.mint },
      { right: false, width: 300, color: C.rose },
      { right: false, width: 170, color: C.sage },
      { right: true, width: 260, color: C.cream },
      { right: false, width: 220, color: C.honey },
      { right: true, width: 150, color: C.rose },
    ];
    const arrived = act * 2.6;
    messages.forEach((m, i) => {
      const p = clamp(arrived - i);
      if (!p) return;
      const x = m.right ? w - 60 - m.width : 60;
      const y = 246 + i * 66 + (1 - p) * 30;
      g.globalAlpha = p;
      box(g, x, y, m.width, 50, 25, m.color);
      g.globalAlpha = 1;
      for (let d = 0; d < 3; d++) dot(g, x + 34 + d * 24, y + 25 + Math.sin(t * 5 + d + i) * 3, 6, "rgba(46,42,30,.45)");
      if (bees && i % 2 === 0) {
        const size = 74 * clamp(p * 1.4) * (1 + 0.07 * Math.sin(t * 4 + i));
        g.drawImage(bees, ((i / 2) % 6) * 160, 0, 160, 160, m.right ? x - size - 8 : x + m.width + 10, 271 + i * 66 - size / 2, size, size);
      }
    });
    if (bees) {
      const size = (150 + Math.sin(t * 3) * 8) * 0.62;
      g.drawImage(bees, 480, 0, 160, 160, (w - size) / 2, 42 - Math.abs(Math.sin(t * 3)) * 14, size, size);
    }
    resultCard(g, w, post);
  },

  // Steam launch: bars grow, and the last one gets a star.
  launch(g, w, h, t, act, post) {
    g.fillStyle = C.forest;
    g.fillRect(0, 0, w, h);
    [90, 150, 215, 290].forEach((height, i) => {
      const grown = clamp(act * 1.1 - i * 0.18);
      box(g, 66 + i * 98, 700 - height * grown, 82, height * grown, 16, i === 3 ? C.honey : "#4c6a4c");
      if (i === 3 && grown > 0.9) star(g, 401, 652 - height * grown - Math.abs(Math.sin(t * 3)) * 12, 34, C.cream);
    });
    text(g, post.name, w / 2, 170, 52, SERIF, C.cream, w - 110, 1, "center", 2);
    resultCard(g, w, post);
  },

  // Newsletter: the page slides out of its envelope.
  mail(g, w, h, t, act, post) {
    g.fillStyle = C.sand;
    g.fillRect(0, 0, w, h);
    text(g, post.name, w / 2, 190, 58, SERIF, C.ink, w - 80, 1, "center", 2);
    const out = clamp(act * 0.9) * 130;
    const y = 420;
    box(g, 96, y - out, w - 192, 250, 14, C.cream);
    [1, 0.8, 0.92, 0.5].forEach((length, i) => box(g, 126, y - out + 34 + i * 30, (w - 260) * length, 12, 6, i ? "#cdbfa2" : C.rust));
    poly(
      g,
      [
        [70, y + 40],
        [w / 2, y + 170],
        [w - 70, y + 40],
        [w - 70, y + 270],
        [70, y + 270],
      ],
      C.rust,
    );
    poly(
      g,
      [
        [70, y + 270],
        [w / 2, y + 120],
        [w - 70, y + 270],
      ],
      "#c8603f",
    );
    resultCard(g, w, post);
  },
};

// The dark card with the big number, at the bottom of a post.
function resultCard(g, w, post) {
  if (post.compact) return; // on a small screen the page says it, right below
  box(g, 46, 736, w - 92, 150, 34, "rgba(46,42,30,.84)");
  text(g, post.result.value, w / 2, 802, 66, SERIF, C.cream, w - 120, 1, "center", 1);
  text(g, post.result.label, w / 2, 838, 27, SANS, "#f3d3ba", w - 130, 1.05, "center", 2);
}

// App icons. The logos are the official files. Creator outreach is not an app, so it gets a drawn icon.
const APP_LOGO = { video: "tiktok", chat: "discord", launch: "steam", mail: "linkedin" };
export const LOGO_FILES = Object.values(APP_LOGO);

function appIcon(g, kind) {
  if (APP_LOGO[kind] && picture(g, APP_LOGO[kind], -50, -50, 100, 100, 0, 26)) return;
  box(g, -50, -50, 100, 100, 26, C.teal);
  dot(g, 0, -12, 14, C.cream);
  box(g, -26, 8, 52, 22, 11, C.cream);
}

function drawHome(g, w, h, t, { text: ui, posts, mode, hover, compact }) {
  g.fillStyle = C.cream;
  g.fillRect(0, 0, w, h);
  dot(g, 80, 900, 260, "#eccbb0");
  dot(g, 470, 120, 170, "#ecd9a4");
  text(g, ui.marketP, w / 2, 232, 104, SERIF, C.rust, w - 70, 0.92, "center", 2);

  if (mode === "title") {
    for (const [x, y, r, color, alpha] of [
      [404, 800, 34, C.rust, 0.9],
      [440, 716, 20, "#e0876a", 0.8],
      [372, 878, 22, "#e0876a", 0.75],
      [96, 834, 26, C.rust, 0.55],
      [142, 900, 16, "#e0876a", 0.6],
    ]) {
      g.globalAlpha = alpha;
      heart(g, x, y, r, color);
      g.globalAlpha = 1;
    }
  }

  // Three icons on the first row, two on the second. The one under the pointer grows and wiggles.
  const columns = [128, 256, 384, 192, 320];
  return posts.map((post, i) => {
    const x = columns[i];
    const y = i < 3 ? 490 : 660;
    const over = hover?.[i + 1] || 0;
    g.save();
    g.translate(x, y + Math.sin(t * 2 + i) * 4 - over * 10);
    g.rotate(Math.sin(t * 9) * 0.07 * over);
    g.scale(1 + 0.2 * over, 1 + 0.2 * over);
    if (over > 0.02) {
      g.globalAlpha = over;
      box(g, -58, -58, 116, 116, 34, C.honey);
      g.globalAlpha = 1;
    }
    appIcon(g, post.slug);
    g.restore();
    if (mode === "world") {
      const font = over > 0.5 ? `600 ${SANS}` : SANS;
      text(g, post.app, x, y + 82 + over * 6, (compact ? 29 : 25) + over * 3, font, over > 0.5 ? C.rust : C.ink, 130, 1, "center", 1);
    }
    return { x: x - 60, y: y - 60, w: 120, h: 150, go: i + 1 };
  });
}

// The arrow at the top of every post, back to the screen with all the apps.
const HOME_ICON = 6; // its place in the hover list, after the five apps
function drawBackArrow(g, shown, over) {
  g.save();
  g.translate(84 - (1 - shown) * 60, 88);
  g.scale(1 + 0.12 * over, 1 + 0.12 * over);
  g.globalAlpha = shown;
  dot(g, 0, 5, 42, "rgba(46,42,30,.28)");
  dot(g, 0, 0, 42, over > 0.5 ? C.honey : C.cream);
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(18, 0);
  g.lineTo(-18, 0);
  g.moveTo(-3, -16);
  g.lineTo(-19, 0);
  g.lineTo(-3, 16);
  g.stroke();
  g.restore();
}

// position is how far the feed is scrolled: 0 is the home screen, 1 the first post, 2 the second...
export function drawPhone(g, w, h, t, state) {
  const areas = drawScreen(g, w, h, t, state);
  // The camera: a black pill floating on the screen, like a recent phone.
  const cw = w * 0.27;
  const ch = cw * 0.29;
  g.fillStyle = "#0a0a0c";
  g.beginPath();
  g.roundRect((w - cw) / 2, h * 0.024, cw, ch, ch / 2);
  g.fill();
  g.fillStyle = "#16181f";
  g.beginPath();
  g.arc((w + cw) / 2 - ch / 2, h * 0.024 + ch / 2, ch * 0.24, 0, Math.PI * 2);
  g.fill();
  return areas;
}

function drawScreen(g, w, h, t, state) {
  const { mode, position = 0, act = 9, posts, compact, text: ui } = state;
  if (mode === "idle") {
    g.fillStyle = "#5a3a30";
    g.fillRect(0, 0, w, h);
    heart(g, w / 2, h / 2, 62, "rgba(246,234,214,.5)");
    return [];
  }
  if (mode === "title") {
    drawHome(g, w, h, t, state);
    return [];
  }

  const { hover } = state;
  let tappable = [];
  if (position < 1) {
    g.save();
    g.translate(0, -position * h);
    const icons = drawHome(g, w, h, t, state);
    g.restore();
    if (position * h < 5) tappable = icons;
  }
  posts.forEach((post, i) => {
    const y = (i + 1 - position) * h;
    if (Math.abs(y) >= h) return; // off screen
    g.save();
    g.beginPath();
    g.rect(0, y, w, h);
    g.clip();
    g.translate(0, y);
    POSTS[post.slug](g, w, h, t, Math.round(position) === i + 1 ? act : 0, { ...post, percent: ui.pct, compact });
    g.restore();
  });
  if (position > 0.6) {
    const shown = clamp((position - 0.6) / 0.4);
    drawBackArrow(g, shown, hover?.[HOME_ICON] || 0);
    if (shown === 1) tappable = [{ x: 0, y: 0, w: 170, h: 170, go: "home", icon: HOME_ICON }];
  }
  return tappable;
}
