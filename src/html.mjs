// Turns the text in content/ into the HTML of the page. All of it is in the page from the start,
// so search engines, screen readers and people without 3D get everything.
import { loadingScreen } from "./loader.mjs";

export const EMAIL = "inesrabiey@yahoo.com";
export const REPOSITORY = "https://github.com/insrby-pixel/ines-rabiey-portfolio";
const LINKEDIN = "https://www.linkedin.com/in/irbey/";
const CALENDAR = "https://cal.com/inesrabiey/30min";
const PLATFORMS = {
  Contra: "https://contra.com/ines_rabiey_23m7b1yj",
  Upwork: "https://www.upwork.com/freelancers/~013666163f96608640",
  Fiverr: "https://www.fiverr.com/insrby",
};
const RESUME = { en: "Ines_Rabiey_Resume_Game_Design.pdf", fr: "Ines_Rabiey_CV_Conception_de_jeux.pdf" };
const TRACKS = ["games", "ux", "marketing"];
const TRACK_COLOR = { games: "#6b4a86", ux: "#256072", marketing: "#a8432c" };
const NEW_TAB = 'target="_blank" rel="noreferrer"';

const ALT = {
  en: "A close-up of a clear acrylic name plate on a walnut base, on a 3D desk: Ines Rabiey in calligraphy, with Games, UX Design and Marketing underneath.",
  fr: "Gros plan sur une plaque en acrylique transparent sur un socle en noyer, sur un bureau 3D : Ines Rabiey en calligraphie, avec Jeux, Design UX et Marketing en dessous.",
};
const ENLARGE = { en: "Enlarge the picture", fr: "Agrandir l’image" };
const CLOSE = { en: "Close the picture", fr: "Fermer l’image" };
const CLOSE_FILM = { en: "Close the video", fr: "Fermer la vidéo" };
const SOURCE = { en: ["Code", "Source code of this site, on GitHub"], fr: ["Code", "Code source de ce site, sur GitHub"] };
// On the live site the form sends the request itself, so the button and the note say something else.
const LIVE_FORM = {
  en: { send: "Send request", note: "Goes straight to my inbox. Nothing is shared.", done: "Request sent. Thank you!" },
  fr: { send: "Envoyer la demande", note: "Directement dans ma boîte de réception. Rien n’est partagé.", done: "Demande envoyée. Merci!" },
};
// What the server calls the services in the book, in the same order, plus "not sure yet".
const SERVICE_NAMES = ["UX design and research", "Game design", "Marketing and launch strategy", "Narrative design", "Not sure yet"];

// French puts a space before % : ; and », and inside big numbers. These must never break onto a new line.
const keepTogether = (s) =>
  s
    .replace(/ (%|\$|:|»|;)/g, "\u00a0$1")
    .replace(/(\d) (?=\d{3}\b|k\b)/g, "$1\u00a0")
    .replace(/(\d) h\b/g, "$1\u00a0h")
    .replace(/« /g, "«\u00a0");
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const t = (s) => escape(keepTogether(s));
const list = (items, draw) => items.map(draw).join("\n");

// A mouse click, not an arrow: the button opens something, it does not scroll.
const CLICK_ICON = `<svg class="ck" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9.2 9.2l3.9 11.2 2.2-4.9 4.9-2.2z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.4 3v3M3 8.4h3M4.6 4.6l2.1 2.1M12.3 4.6l-1.6 1.9M4.6 12.3l1.9-1.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const SCROLL_ICON = `<svg viewBox="0 0 20 28" width="18" height="25" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="25" rx="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M10 7v5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const LIST_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
// The three devices, small, for the menu at the bottom of a phone screen.
const DEVICE_ICON = {
  games: `<circle cx="10" cy="9" r="5"/><circle cx="30" cy="9" r="5"/><rect x="3" y="8" width="34" height="28" rx="11"/><rect class="sc" x="9" y="13" width="22" height="11" rx="4"/><circle class="sc" cx="14" cy="30" r="2"/><circle class="sc" cx="26" cy="30" r="2"/>`,
  ux: `<rect x="2" y="6" width="36" height="24" rx="6"/><rect class="sc" x="7" y="11" width="26" height="14" rx="3"/><path d="M16 29h8v5h5v3H11v-3h5z"/>`,
  marketing: `<rect x="9" y="2" width="22" height="36" rx="7"/><rect class="sc" x="13" y="7" width="14" height="24" rx="3"/>`,
};
const deviceIcon = (track) =>
  `<svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" fill="currentColor">${DEVICE_ICON[track]}</svg>`;
// One small picture per project, for the bar that replaces the names on a phone.
const FOLDERS = ["#b54a30", "#6b4a86", "#2f6b7c", "#d99a36", "#b3c08a"];
const APP = { video: "tiktok", chat: "discord", launch: "steam", mail: "linkedin" };
function thumbnail(track, slug, i, assets) {
  if (track === "ux")
    return `<svg viewBox="0 0 40 40"><path d="M3 11a5 5 0 0 1 5-5h8l4 5h12a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="${FOLDERS[i]}"/><rect x="8" y="15" width="24" height="5" rx="1.5" fill="#f3ecd6"/></svg>`;
  if (slug === "card-game") return "?";
  if (slug === "creators")
    return `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#2f6b7c"/><circle cx="20" cy="15" r="6" fill="#f6ead6"/><rect x="9" y="24" width="22" height="9" rx="4.5" fill="#f6ead6"/></svg>`;
  const file = track === "games" ? `images/label-${slug}` : `logos/${APP[slug]}`;
  return `<img src="${assets}${file}.webp" alt="" loading="lazy">`;
}
const CODE_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8.5 6.5L3 12l5.5 5.5M15.5 6.5L21 12l-5.5 5.5M13.6 4.5l-3.2 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Invisible buttons over the objects. Their place comes from the 3D scene itself (tools/stills.mjs measures it).
function spot({ key, label, line, positions, tag = "button", attributes = 'type="button"', badge = "" }) {
  const style = [];
  for (const [letter, view] of [
    ["d", positions.desktop[key]],
    ["m", positions.mobile[key]],
  ]) {
    view?.forEach((value, i) => style.push(`--${letter}${"xywh"[i]}:${value}%`));
  }
  const classes = ["spot", badge && "sw", !positions.mobile[key] && "nomob"].filter(Boolean).join(" ");
  return `<${tag} class="${classes}" id="spot-${key}" data-k="${key}" style="${style.join(";")}" ${attributes}><b aria-hidden="true"></b>${badge}<span>${t(label)}<i>${t(line)}</i></span></${tag}>`;
}

function spots(c, lang, positions, links) {
  const o = c.objects;
  const make = (key, tag, attributes) => spot({ key, ...o[key], positions, tag, attributes });
  const badge = `<em>${t(c.ui.swL)} <i aria-hidden="true">→</i></em>`;
  const other = lang === "en" ? 1 : 0; // the note that switches language
  const note = (i, tag, attributes) =>
    spot({
      key: `note${i + 1}`,
      label: c.notes[i].label,
      line: c.notes[i].line,
      positions,
      tag,
      attributes,
      badge: i === other ? badge : "",
    });
  return [
    make("games"),
    make("ux"),
    make("marketing"),
    make("books"),
    make("letter", "a", `href="mailto:${EMAIL}" data-mail`),
    make("invite", "a", `href="${LINKEDIN}" ${NEW_TAB}`),
    make("resume", "a", `href="${links.resume}" ${NEW_TAB}`),
    note(0, "a", `href="${links.en}" hreflang="en"`),
    note(1, "a", `href="${links.fr}" hreflang="fr"`),
    note(2, "a", `href="mailto:${EMAIL}?subject=${encodeURIComponent(c.notes[2].label)}" data-mail`),
    note(3, "button", 'type="button" data-go="books"'),
  ].join("\n");
}

function projectText(c, track, project, i) {
  const { ui } = c;
  return `<article data-i="${i + 1}" hidden>
<h3>${t(project.name)}${project.subtitle ? `<small lang="en">${t(project.subtitle)}</small>` : ""}</h3>
<div class="co c0"><h4>${t(project.challengeLabel || ui.a)}</h4><p>${t(project.challenge)}</p></div>
<div class="co c1"><h4>${t(ui.b)}</h4><p>${t(project.whatIDid)}</p></div>
<div class="co c2"><h4>${t(ui.c)}</h4><p class="num">${t(project.result.value)}</p><p>${t(project.result.label)}</p></div>
<button class="go" type="button" data-case="${i + 1}"><span class="wide">${t(ui.read)}</span><span class="narrow">${t(ui.tap)}</span> ${CLICK_ICON}</button>
</article>`;
}

// What the video player needs to know: the file, its first picture, and its shape.
const filmData = (film, assets) =>
  `data-film="${assets}video/${film.file}.mp4" data-still="${assets}images/${film.file}.webp" data-shape="${film.shape}"`;

function caseStudy(c, track, project, i, pictures, assets) {
  const lang = c.lang.slice(0, 2);
  const { ui } = c;
  const s = project.caseStudy;
  const id = `${track}-${i + 1}`;
  const files = pictures.caseStudies[track][project.slug];
  const facts = [
    [ui.role, s.role],
    [ui.team, s.team],
    [ui.where, s.where],
    [ui.when, s.platform],
  ];
  const films = s.films || [];
  // A picture opens large. A picture that belongs to a video moves, and opens the video.
  const shot = (file) => {
    const film = films.find((one) => one.shot === file);
    if (film)
      return `<button class="moving" type="button" ${filmData(film, assets)} aria-label="${t(film.text)}"><video data-src="${assets}video/${file}.mp4" poster="${assets}images/${file}.webp" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video><span aria-hidden="true">▶ ${t(film.label)}</span></button>`;
    const whole = pictures.showWhole.includes(file) ? ' class="whole"' : "";
    return `<button type="button" data-zoom aria-label="${t(ENLARGE[lang])}: ${t(project.name)}"><img data-src="${assets}images/${file}.webp" alt=""${whole}></button>`;
  };
  return `<article class="case" id="case-${id}" data-k="${track}" aria-labelledby="title-${id}" tabindex="-1" hidden><div class="cin">
<header><p class="kick">${t(s.title === project.name ? c.objects[track].label : project.name)}</p><h2 id="title-${id}">${t(s.title)}</h2><dl>${facts.map(([name, value]) => `<div><dt>${t(name)}</dt><dd>${t(value)}</dd></div>`).join("")}</dl></header>
<div class="shots n${files.length}">${files.map(shot).join("")}</div>
<ul class="stats s${s.numbers.length}">${s.numbers.map((n) => `<li><strong>${t(n.value)}</strong><span>${t(n.label)}</span></li>`).join("")}</ul>
<section class="why"><h3>${t(ui.problem)}</h3><p>${t(s.problem)}</p><h3>${t(ui.goal)}</h3><p>${t(s.goal)}</p></section>
<section class="did"><h3>${t(ui.did)}</h3><ol>${s.steps.map((step) => `<li><h4>${t(step.title)}</h4><p>${t(step.text)}</p></li>`).join("")}</ol></section>
<section class="res"><h3>${t(ui.outcome)}</h3><p>${t(s.outcome)}</p></section>
<footer><ul class="chips" aria-label="${t(ui.skills)}">${s.skills.map((skill) => `<li>${t(skill)}</li>`).join("")}</ul><div class="acts">${films.map((film) => `<button class="pill film" type="button" ${filmData(film, assets)}><span aria-hidden="true">▶</span> ${t(film.text)}</button>`).join("")}${s.links.map((link) => `<a class="pill" href="${link.url}" ${NEW_TAB}>${t(link.text)} <span aria-hidden="true">↗</span></a>`).join("")}</div></footer>
</div></article>`;
}

function worldLayer(c, track, pictures, assets) {
  const projects = c.projects[track];
  const cartridges =
    track !== "games"
      ? ""
      : list(
          projects,
          (p, i) =>
            `<button class="ctb" type="button" data-n="${i + 1}" aria-label="${t(p.name)}. ${t(p.caseStudy.title)}"><span>${t(p.name)}</span></button>`,
        );
  return `<div class="wset" id="w-${track}" data-track="${track}" hidden>
<div class="wc"><article class="intro" data-i="0"><h3>${t(c.objects[track].line)}</h3>${cartridges}
<button class="begin" type="button" data-n="1">${SCROLL_ICON}<span class="pt">${t(c.objects[track].start)}</span><span class="to">${t(c.objects[track].startTouch)}</span></button></article>
${list(projects, (p, i) => projectText(c, track, p, i))}</div>
<nav class="wn" aria-label="${t(c.objects[track].label)}"><button type="button" class="ar" data-d="-1" aria-label="${t(c.ui.prev)}">←</button>${projects.map((p, i) => `<button type="button" data-n="${i + 1}"><i class="th" aria-hidden="true">${thumbnail(track, p.slug, i, assets)}</i><span>${t(p.name)}</span></button>`).join("")}<button type="button" class="ar" data-d="1" aria-label="${t(c.ui.next)}">→</button></nav>
<p class="swipe" aria-hidden="true"><i>←</i> ${t(c.ui.swipe)} <i>→</i></p>
</div>
${list(projects, (p, i) => caseStudy(c, track, p, i, pictures, assets))}`;
}

function freelanceBook(c, lang, live) {
  const b = c.book;
  const f = { ...b.form, ...(live ? LIVE_FORM[lang] : {}) };
  const options = [...b.services.map((s) => s.name), f.unsure]
    .map((name, i) => `<option value="${SERVICE_NAMES[i]}">${t(name)}</option>`)
    .join("");
  const form = `<form id="ask-form" data-subject="${t(f.subject)}"${live ? ` data-endpoint="/api/request" data-done="${t(f.done)}"` : ""}>
<label>${t(f.name)}<input name="name" autocomplete="name" required maxlength="120"></label>
<label>${t(f.email)}<input name="email" type="email" autocomplete="email" required maxlength="200"></label>
<label>${t(f.need)}<select name="need">${options}</select></label>
<label class="gr">${t(f.message)}<textarea name="msg" required maxlength="3000" placeholder="${t(f.hint)}"></textarea></label>
<input class="trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="go" type="submit">${t(f.send)}</button><small>${t(f.note)}</small></form>`;
  const left = `<section class="pg" id="pgl"><h3>${t(b.howTitle)}</h3><ol class="st">${b.steps.map((s) => `<li><b>${t(s.title)}</b><span>${t(s.text)}</span></li>`).join("")}</ol>
<div class="ways"><a class="pill" href="${CALENDAR}" ${NEW_TAB}>${t(b.call)} <span aria-hidden="true">↗</span></a><p>${t(b.hireMeOn)}</p><div class="pf">${Object.entries(
    PLATFORMS,
  )
    .map(([name, url]) => `<a class="pill" href="${url}" ${NEW_TAB}>${name} <span aria-hidden="true">↗</span></a>`)
    .join("")}</div></div></section>`;
  return `<div class="wset" id="w-books" data-track="books" hidden>
<h3 class="bt">${t(b.title)}</h3>
<ul class="sv">${b.services.map((s) => `<li><h4>${t(s.name)}</h4><p>${t(s.text)}</p></li>`).join("")}</ul>
<div id="book"><div class="leaf base"><section class="pg" id="pgr"><h3>${t(f.title)}</h3>${form}</section></div>
<div class="leaf turn1"><section class="pg cover" id="pgc" aria-hidden="true"><h2>${t(b.cover)}</h2></section>${left}</div></div>
<p class="pr">${t(b.price)}</p></div>`;
}

function projectList(c) {
  return `<h2>${t(c.ui.list)}</h2><p>${t(c.ui.listSub)}</p>
${list(TRACKS, (track) => `<section style="--c:${TRACK_COLOR[track]}"><h3>${t(c.objects[track].label)}</h3><ul>${c.projects[track].map((p, i) => `<li><button type="button" data-open="${track}" data-n="${i + 1}"><b>${t(p.name)}</b><span>${t(p.caseStudy.title)}</span></button></li>`).join("")}</ul></section>`)}`;
}

// What the scripts need to know: the same text, without the case studies.
function scriptContent(c, lang, pictures, paths) {
  const projects = {};
  for (const track of TRACKS) {
    projects[track] = c.projects[track].map(({ caseStudy: study, ...project }) => {
      if (track !== "games") return project;
      const year = study.platform.match(/\d{4}.*/)[0];
      return { ...project, tags: [project.genre, year], cover: pictures.covers[project.slug] || pictures.screens.games[project.slug][0] };
    });
  }
  return {
    lang,
    ui: c.ui,
    notes: c.notes,
    names: Object.fromEntries(Object.entries(c.objects).map(([key, o]) => [key, o.label])),
    projects,
    pictures: pictures.screens,
    videos: pictures.videos,
    languageNote: lang === "en" ? 1 : 0,
    assets: paths.assets,
    deskScript: paths.desk,
  };
}

export function renderPage({ lang, content: c, positions, pictures, paths, live, site }) {
  const { ui } = c;
  const links = { ...paths.pages, resume: paths.resume + RESUME[lang] };
  const other = lang === "en" ? "fr" : "en";
  const suffix = lang === "fr" ? "-fr" : "";
  const [cx0, cy0, cw, ch] = positions.desktop.content.map((v) => (v / 100).toFixed(4));
  const monitor = positions.desktop.ux;
  const tagline = t(c.tagline).replace(/\*(.+?)\*([,.]?)/g, '<span class="keep"><em>$1</em>$2</span>'); // *words* become the sticker
  const plainTagline = escape(c.tagline.replace(/\*/g, ""));
  const here = lang === "fr" ? "/fr/" : "/";
  const head = live
    ? `<link rel="canonical" href="${site}${here}"><link rel="alternate" hreflang="en" href="${site}/"><link rel="alternate" hreflang="fr" href="${site}/fr/">
<meta property="og:type" content="website"><meta property="og:url" content="${site}${here}"><meta property="og:title" content="${t(c.title)}"><meta property="og:description" content="${plainTagline}"><meta property="og:image" content="${site}${paths.share[lang]}"><meta name="twitter:card" content="summary_large_image">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${t(ALT[lang])}"><meta property="og:site_name" content="Ines Rabiey">`
    : `<meta name="robots" content="noindex">`;

  return `<!DOCTYPE html>
<html lang="${c.lang}"><head><meta charset="utf-8">
<title>${t(c.title)}</title>
<meta name="description" content="${plainTagline} ${t(c.place)}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#cdbb92">
${head}
<link rel="icon" type="image/svg+xml" href="${paths.icon}"><link rel="icon" type="image/png" sizes="32x32" href="${paths.icon.replace("icon.svg", "icon-32.png")}"><link rel="apple-touch-icon" href="${paths.icon.replace("icon.svg", "icon-180.png")}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Marcellus&display=swap">
<link rel="stylesheet" href="${paths.styles}">
</head><body>
${loadingScreen(c.loading, paths.assets, t)}

<!-- The desk -->
<div class="stage" id="stage" style="--cx0:${cx0};--cy0:${cy0};--cw:${cw};--ch:${ch}">
<canvas id="c3" aria-hidden="true"></canvas>
<div id="scene">
<div class="cam" id="cam"><picture><source media="(max-width:760px)" srcset="${paths.assets}scene/desk-mobile${suffix}.webp"><img src="${paths.assets}scene/desk-desktop${suffix}.webp" alt="${t(ALT[lang])}" fetchpriority="high"></picture>
${spots(c, lang, positions, links)}
<p id="hello" style="--dx:${(monitor[0] + monitor[2] / 2).toFixed(2)}%;--dy:${monitor[1]}%;--my:${positions.mobile.ux[1]}%"><span class="pt">${t(ui.hello)}</span><span class="to">${t(ui.helloT)}</span></p>
</div>
<nav class="nav" aria-label="Menu"><button class="toc" type="button" data-open="list" aria-label="${t(ui.skip)}">${LIST_ICON}<span>${t(ui.outline)}</span></button><a class="src" href="${REPOSITORY}" ${NEW_TAB} aria-label="${t(SOURCE[lang][1])}" title="${t(SOURCE[lang][1])}">${CODE_ICON}<span>${SOURCE[lang][0]}</span></a><a href="${links.resume}" ${NEW_TAB}>${t(ui.resume)}</a><a href="${links[other]}" lang="${other}" hreflang="${other}">${t(c.otherLanguage)}</a><a class="cta" href="mailto:${EMAIL}" data-mail>${t(ui.email)}</a></nav>
<div class="tag"><p class="me"><img src="${paths.assets}lettering/plate${suffix}.webp" alt="Ines Rabiey, ${t(ui.mytitle)}" width="1120" height="392"></p><h1>${tagline}</h1><p>${t(c.place)}<span><i aria-hidden="true"></i>${t(c.availability)}</span></p></div>
<button class="skip" type="button" data-open="list">${t(ui.skip)}</button>
<div id="ask" role="status"><p>${t(ui.nudge)}</p>${TRACKS.map((track) => `<button type="button" data-open="${track}" style="--c:${TRACK_COLOR[track]}">${deviceIcon(track)}<span>${t(c.objects[track].label)}</span></button>`).join("")}</div>
</div>
<div class="panel" id="panel" role="dialog" tabindex="-1" aria-label="${t(ui.list)}"><button class="back" id="back" type="button">← ${t(ui.back)}</button><div id="p-list">${projectList(c)}</div></div>
</div>

<!-- What opens from it -->
<div id="world" role="dialog" aria-modal="true" hidden>
<div id="ws" tabindex="0"></div>
<svg id="wl" aria-hidden="true">${'<path pathLength="1"/>'.repeat(3)}${'<circle r="6"/>'.repeat(3)}</svg>
${list(TRACKS, (track) => worldLayer(c, track, pictures, paths.assets))}
${freelanceBook(c, lang, live)}
<p class="more">${t(ui.more)} <i aria-hidden="true">↓</i></p>
<div class="wt"><button class="back" id="wback" type="button">← ${t(ui.back)}</button><a class="ic" href="${links.resume}" ${NEW_TAB}><img src="${paths.assets}scene/icon-resume.webp" alt="" width="96" height="96">${t(ui.resume)}</a><a class="ic" href="mailto:${EMAIL}" data-mail><img src="${paths.assets}scene/icon-letter.webp" alt="" width="96" height="96">${t(ui.email)}</a></div>
<div id="cbar" hidden><button type="button" data-c="-1">← <span>${t(ui.prev)}</span></button><button type="button" id="cback">↑ ${t(ui.close)}</button><button type="button" data-c="1"><span>${t(ui.next)}</span> →</button></div>
</div>
<dialog id="zoom"><button type="button" aria-label="${t(CLOSE[lang])}"><img alt=""></button></dialog>
<dialog id="film"><button type="button" aria-label="${t(CLOSE_FILM[lang])}">×</button><video controls playsinline preload="none"></video></dialog>
<div id="toast" role="status"></div>

<script type="application/json" id="content">${JSON.stringify(scriptContent(c, lang, pictures, paths)).replace(/</g, "\\u003c")}</script>
<script type="module" src="${paths.page}"></script>
</body></html>
`;
}
