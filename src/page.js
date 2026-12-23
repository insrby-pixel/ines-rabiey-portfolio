// Everything on the page that is not 3D: opening and closing things, scrolling through projects,
// case studies, the book, the keyboard. The page works without the desk too: if 3D is not
// available (or the visitor prefers less motion) the same content opens over a still picture.

const EMAIL = "inesrabiey@yahoo.com";
const $ = (id) => document.getElementById(id);
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));

const content = JSON.parse($("content").textContent);
const root = document.documentElement;
const stage = $("stage");
const scene = $("scene");
const panel = $("panel");
const world = $("world");
const scroller = $("ws"); // an invisible scroll area. Its position drives the 3D
const lines = $("wl");
const askBar = $("ask");
const spots = [...document.querySelectorAll(".spot")];
const phone = matchMedia("(max-width:760px)");
const calm = matchMedia("(prefers-reduced-motion:reduce)");

const COLORS = { games: "#4a3260", ux: "#214d5a", marketing: "#93391f", books: "#3c4f2a" };
const nameOf = (track) => content.names[track];

let desk = null; // the 3D desk, once it is on screen
let loadedDesk = null; // loaded, but waiting for the visitor to come back to the desk
const anyDesk = () => desk || loadedDesk;

let panelOpen = false;
let returnTo = null; // the button that opened something, so focus can go back to it
let at = null; // "games", "ux", "marketing", "books", or null at the desk
let layer = null; // the page layer of that world
let stop = -1; // which project we rest on. 0 is the intro
let openedCase = null;
let caseOnly = false; // a case study opened straight from the list, without its device
let quietUntil = 0;

for (const spot of spots) {
  const point = (on) => () => desk?.hover(spot.dataset.k, on);
  spot.addEventListener("pointerenter", point(true));
  spot.addEventListener("focus", point(true));
  spot.addEventListener("pointerleave", point(false));
  spot.addEventListener("blur", point(false));
}

// ---------- the list of every project ----------
function showPanel(opener) {
  panelOpen = true;
  returnTo = opener || document.activeElement;
  panel.scrollTop = 0;
  askBar.classList.remove("on");
  stage.classList.add("zoomed");
  panel.classList.add("on");
  scene.inert = true;
  if (phone.matches) root.style.overflow = "hidden";
  panel.focus({ preventScroll: true });
}
function hidePanel(giveFocusBack = true) {
  if (!panelOpen) return;
  panelOpen = false;
  stage.classList.remove("zoomed");
  panel.classList.remove("on");
  scene.inert = false;
  root.style.overflow = "";
  if (loadedDesk) showDesk();
  if (giveFocusBack) returnTo?.focus({ preventScroll: true });
}

// ---------- worlds: the console, the computer, the phone, and the book ----------
const isBook = () => at === "books";
const count = () => (isBook() ? book.pages : content.projects[at].length);
const step = () => scroller.clientHeight * 0.9; // scroll distance of one project

// On a phone, Safari shows the page behind its own bars. This paints that part in the colour of the project.
const themeColor = document.querySelector("meta[name=theme-color]");
const deskColor = themeColor.content;
function paintBars(color) {
  root.style.setProperty("--tint", color);
  themeColor.content = color;
}

let goal = 0;
let goalSetAt = -9e9;
function goTo(n) {
  goal = n;
  goalSetAt = performance.now();
  scroller.scrollTo({ top: n * step(), behavior: calm.matches ? "auto" : "smooth" });
}
// While a smooth scroll is running, "next" should count from where it is going, not from where it is.
const headedTo = () => (performance.now() - goalSetAt < 1600 ? goal : stop);

function enter(track, n = 0, opener) {
  if (track !== "books" && (!anyDesk() || calm.matches)) {
    // No 3D: show the list instead, scrolled to the right section.
    showPanel(opener);
    $("p-list").querySelector(`[data-open=${track}]`)?.closest("section").scrollIntoView();
    return;
  }
  at = track;
  returnTo = opener || $(`spot-${track}`);
  stop = -1;
  goalSetAt = -9e9;
  caseOnly = false;
  askBar.classList.remove("on");
  layer = $(`w-${track}`);
  document.querySelectorAll(".wset").forEach((other) => (other.hidden = other !== layer));
  if (isBook()) book.open();

  // One tall block per stop, plus the intro and one last bit that leads back to the desk.
  scroller.replaceChildren(...Array.from({ length: count() + 2 }, () => document.createElement("div")));
  world.setAttribute("aria-label", nameOf(track));
  world.style.setProperty("--ex", 0);
  world.style.setProperty("--bg", COLORS[track]);
  paintBars(COLORS[track]);
  world.className = isBook() ? "bk" : "";
  world.hidden = false;
  root.classList.add("inworld");
  stage.classList.add("zoomed");
  scene.inert = true;
  lines.classList.add("hide");

  if (isBook()) desk?.openBook();
  else {
    anyDesk().enter(track, n);
    if (track === "games") anyDesk().seats();
  }
  scroller.scrollTop = n * step();
  if (isBook()) setStop(n);
  requestAnimationFrame(() => world.classList.add("on"));
  scroller.focus({ preventScroll: true });
}

function leave() {
  if (!at) return;
  const track = at;
  if (openedCase) closeCase(true);
  at = null;
  quietUntil = performance.now() + 1400; // do not show the "pick something" bar right away
  world.classList.remove("on");
  world.classList.add("off");
  if (!caseOnly) {
    if (track === "books") desk?.closeBook();
    else anyDesk()?.leave();
  }
  caseOnly = false;
  root.classList.remove("inworld");
  themeColor.content = deskColor;
  stage.classList.remove("zoomed");
  scene.inert = false;
  setTimeout(() => {
    if (!at) world.hidden = true;
  }, 220);
  if (loadedDesk && !panelOpen) showDesk();
  const reachable = returnTo?.isConnected && !returnTo.closest("[hidden],.panel");
  (reachable ? returnTo : $(`spot-${track}`)).focus({ preventScroll: true });
}

// Called by the desk (or the book) when we settle on a project.
function setStop(n) {
  if (!at || n === stop) return;
  stop = n;
  layer.dataset.at = n;
  layer.querySelectorAll(".wc article").forEach((article) => (article.hidden = Number(article.dataset.i) !== n));
  layer.querySelectorAll(".wn [data-n]").forEach((tab) => {
    if (Number(tab.dataset.n) === n) tab.setAttribute("aria-current", "true");
    else tab.removeAttribute("aria-current");
  });
  const bookOnPhone = isBook() && innerWidth < 1001;
  world.classList.toggle("last", n === count() && !bookOnPhone);
  lines.classList.add("hide");
  if (n && !isBook()) {
    setTimeout(() => {
      if (stop === n) lines.classList.remove("hide");
    }, 500);
  }
}

// The cartridges next to the console are real buttons, laid over the 3D ones.
const cartridgeButtons = [...document.querySelectorAll(".ctb")];
function placeCartridgeButtons(seats) {
  seats.forEach(([x, y, height], i) => {
    Object.assign(cartridgeButtons[i].style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${Math.max(height * 0.9, 44)}px`,
      height: `${height * 1.06}px`,
    });
  });
}
cartridgeButtons.forEach((button, i) => {
  const peek = (on) => (event) => {
    if (event.pointerType !== "touch") anyDesk()?.peek(on ? i : -1);
  };
  button.addEventListener("pointerenter", peek(true));
  button.addEventListener("focus", peek(true));
  button.addEventListener("pointerleave", peek(false));
  button.addEventListener("blur", peek(false));
  button.addEventListener("click", () => anyDesk()?.skipTo(i + 1));
});
function pressStart() {
  const wait = stop > 0 ? 700 : 0;
  if (stop > 0) goTo(0);
  setTimeout(() => at === "games" && anyDesk()?.menu(true), wait);
}

// Thin lines that run from a dot on the device to each block of text.
const linePaths = [...lines.querySelectorAll("path")];
const lineDots = [...lines.querySelectorAll("circle")];
function drawLines(anchors) {
  if (!at || isBook() || stop < 1 || phone.matches || openedCase) return;
  const article = layer.querySelector(`article[data-i="${stop}"]`);
  article.querySelectorAll(".co").forEach((block, i) => {
    const box = block.getBoundingClientRect();
    const [x, y] = anchors[i];
    const onLeft = i !== 1;
    const endX = onLeft ? box.right + 14 : box.left - 14;
    const endY = box.top + (i === 2 ? box.height * 0.5 : 12);
    const bendX = onLeft ? Math.min(endX + 46, x - 12) : Math.max(endX - 46, x + 12);
    lineDots[i].setAttribute("cx", x);
    lineDots[i].setAttribute("cy", y);
    linePaths[i].setAttribute("d", `M${x} ${y}L${bendX} ${endY}L${endX} ${endY}`);
  });
}

// Scrolling rests at each project so there is time to read: the first and last 18% of every step do nothing.
const REST = 0.18;
scroller.addEventListener(
  "scroll",
  () => {
    if (!at || openedCase) return;
    const raw = scroller.scrollTop / step();
    const whole = Math.floor(raw);
    const part = raw - whole;
    const moving = clamp((part - REST) / (1 - 2 * REST));
    const eased = whole + moving * moving * (3 - 2 * moving);
    if (raw > count() + 0.74 && !(isBook() && !book.pages)) return leave(); // one more scroll after the last project
    if (isBook()) book.turnTo(eased);
    else anyDesk().scroll(eased, part < 0.5 ? part : part - 1);
  },
  { passive: true },
);

// When the bar of the browser folds away the screen gets taller. Stay on the same project.
addEventListener("resize", () => {
  if (at && !isBook() && stop >= 0) scroller.scrollTop = headedTo() * step();
});

let pressedAt = null;
scroller.addEventListener("pointerdown", (event) => (pressedAt = [event.clientX, event.clientY]));
scroller.addEventListener("click", (event) => {
  const dragged = pressedAt && Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 9;
  if (!at || dragged || isBook()) return;
  const hit = anyDesk().tap(event);
  if (hit === "menu") pressStart();
  else if (hit) {
    const n = hit === "home" ? 0 : hit;
    anyDesk().skipTo(n); // the projects in between fly past, but their text stays out of the way
    goTo(n);
  }
});
scroller.addEventListener("pointerleave", () => anyDesk()?.pointOut());
scroller.addEventListener("pointermove", (event) => {
  if (at && !isBook() && event.pointerType !== "touch") scroller.classList.toggle("over", anyDesk().point(event));
});

world.addEventListener("click", (event) => {
  const { d, n, case: study, c } = event.target.closest("button")?.dataset || {};
  if (d) goTo(clamp(headedTo() + Number(d), 0, count() + 1));
  else if (n) goTo(Number(n));
  else if (study) openCase(at, Number(study));
  else if (c) {
    const total = content.projects[openedCase.track].length;
    openCase(openedCase.track, ((openedCase.n - 1 + Number(c) + total) % total) + 1);
  }
});

// The text sits on top of the scroll area, so the wheel has to be passed along.
world.addEventListener(
  "wheel",
  (event) => {
    if (openedCase || scroller.contains(event.target)) return;
    if (phone.matches && event.target.closest("article:not(.intro)")) return;
    const page = event.target.closest(".pg");
    if (page && page.scrollHeight > page.clientHeight + 2) {
      const canScroll = event.deltaY > 0 ? page.scrollTop + page.clientHeight < page.scrollHeight - 2 : page.scrollTop > 0;
      if (canScroll) return;
    }
    scroller.scrollBy({ top: event.deltaY });
  },
  { passive: true },
);

world.addEventListener("keydown", (event) => {
  const { key } = event;
  const direction = ["ArrowDown", "ArrowRight", "PageDown"].includes(key) ? 1 : ["ArrowUp", "ArrowLeft", "PageUp"].includes(key) ? -1 : 0;
  // Arrows belong to the form while someone is typing in it.
  if (event.target.matches("input,select,textarea")) {
    if (key !== "Tab") return;
  } else if (openedCase) {
    if (key === "ArrowRight" || key === "ArrowLeft") {
      event.preventDefault();
      $("cbar").querySelector(`[data-c="${direction}"]`).click();
    }
  } else {
    if (key === " " && at === "games" && !event.target.closest("a,button")) {
      event.preventDefault();
      if (stop) anyDesk().press();
      else pressStart();
    }
    if (key === "Enter" && at === "games" && event.target === scroller && !stop) pressStart();
    if (direction) {
      event.preventDefault();
      goTo(clamp(headedTo() + direction, 0, count() + 1));
    }
  }
  if (key === "Tab") keepFocusInside(event);
});

// Tab goes round inside the open world instead of wandering off to the page underneath.
function keepFocusInside(event) {
  const items = [...world.querySelectorAll("a,button,input,select,textarea,#ws")].filter(
    (item) => !item.closest("[inert]") && item.getClientRects().length && getComputedStyle(item).visibility !== "hidden",
  );
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// On a phone, swiping on the text card moves between projects once the card itself has nothing left to scroll.
// Swiping sideways works everywhere: on the device, on the card and in a case study.
let touchY = 0;
let touchX = 0;
world.addEventListener(
  "touchstart",
  (event) => {
    touchX = event.touches[0].clientX;
    touchY = event.touches[0].clientY;
  },
  { passive: true },
);
world.addEventListener(
  "touchend",
  (event) => {
    if (!at || !phone.matches || isBook()) return;
    const sideways = touchX - event.changedTouches[0].clientX;
    const fromEdge = touchX < 22 || touchX > innerWidth - 22; // that is the browser's own back gesture
    const isSwipe = Math.abs(sideways) > 46 && Math.abs(sideways) > 1.5 * Math.abs(touchY - event.changedTouches[0].clientY);
    if (isSwipe && !fromEdge && !event.target.closest(".shots")) {
      const next = Math.sign(sideways);
      if (openedCase) $("cbar").querySelector(`[data-c="${next}"]`).click();
      else goTo(clamp(headedTo() + next, 0, count()));
      return;
    }
    const card = event.target.closest(openedCase ? ".case" : "article:not(.intro)");
    if (!card) return;
    const moved = touchY - event.changedTouches[0].clientY;
    if (openedCase) {
      if (moved < -90 && card.scrollTop <= 0) closeCase();
      return;
    }
    if (moved > 60 && card.scrollTop + card.clientHeight >= card.scrollHeight - 4) goTo(Math.min(count() + 1, stop + 1));
    if (moved < -60 && card.scrollTop <= 2) goTo(Math.max(0, stop - 1));
  },
  { passive: true },
);

// ---------- case studies: the device scrolls away, the background stays ----------
// Some case studies have a picture that moves. It stays still for people who asked for less motion.
function playClips(article, on) {
  article.querySelectorAll(".moving video").forEach((clip) => {
    if (on && !calm.matches) clip.play().catch(() => {});
    else clip.pause();
  });
}

function openCase(track, n) {
  const article = $(`case-${track}-${n}`);
  if (!at) {
    at = track;
    layer = $(`w-${track}`);
    caseOnly = true;
    document.querySelectorAll(".wset").forEach((other) => (other.hidden = true));
    world.hidden = false;
    world.className = "solo";
    world.style.setProperty("--bg", COLORS[track]);
    paintBars(COLORS[track]);
    root.classList.add("inworld");
    scene.inert = true;
    requestAnimationFrame(() => world.classList.add("on"));
  }
  // Pictures only load when their case study opens.
  article.querySelectorAll("[data-src]").forEach((image) => {
    image.src = image.dataset.src;
    image.removeAttribute("data-src");
  });
  if (openedCase) {
    openedCase.article.hidden = true;
    playClips(openedCase.article, false);
  }
  playClips(article, true);
  article.classList.remove("bye");
  article.hidden = false;
  article.scrollTop = 0;
  openedCase = { track, n, article, since: performance.now() };
  world.classList.add("incase");
  $("cbar").hidden = false;
  scroller.inert = true;
  if (!caseOnly) {
    anyDesk().caseStudy(true);
    if (n !== stop) {
      scroller.scrollTop = n * step(); // so closing it lands on the right project
      anyDesk().scroll(n, 0);
    }
  }
  article.focus({ preventScroll: true });
}

function closeCase(atOnce) {
  if (!openedCase) return;
  const { article, n } = openedCase;
  playClips(article, false);
  openedCase = null;
  world.classList.remove("incase");
  $("cbar").hidden = true;
  scroller.inert = false;
  if (caseOnly && !atOnce) {
    article.hidden = true;
    return leave();
  }
  article.classList.add("bye");
  setTimeout(
    () => {
      if (openedCase?.article !== article) article.hidden = true;
      article.classList.remove("bye");
    },
    atOnce ? 0 : 430,
  );
  if (caseOnly) return;
  anyDesk().caseStudy(false);
  if (!atOnce) (layer.querySelector(`[data-case="${n}"]`) || scroller).focus({ preventScroll: true });
}
$("cback").addEventListener("click", () => closeCase());

// Click a picture to see it large. <dialog> already handles focus and Escape.
const zoom = $("zoom");
world.addEventListener("click", (event) => {
  const small = event.target.closest("[data-zoom]");
  if (!small) return;
  zoom.querySelector("img").src = small.querySelector("img").src;
  zoom.showModal();
});
zoom.addEventListener("click", () => zoom.close());

// "Watch the demo" plays a video over the page. The file only loads when someone asks for it.
const film = $("film");
const player = film.querySelector("video");
world.addEventListener("click", (event) => {
  const button = event.target.closest("[data-film]");
  if (!button) return;
  player.poster = button.dataset.still;
  player.src = button.dataset.film;
  film.style.setProperty("--shape", button.dataset.shape); // wide or tall
  film.showModal();
  player.play().catch(() => {}); // some browsers wait for a click on play, and the controls are there for that
});
film.addEventListener("click", (event) => {
  if (event.target !== player) film.close(); // the cross, or anywhere around the video
});
film.addEventListener("close", () => player.pause());

// Scrolling up past the top of a case study closes it. It takes a real pull, not a nudge.
let pulled = 0;
world.addEventListener(
  "wheel",
  (event) => {
    if (!openedCase) return;
    const atTop = event.deltaY < 0 && openedCase.article.scrollTop <= 0;
    if (!atTop || performance.now() - openedCase.since < 700) return void (pulled = 0);
    pulled -= event.deltaY;
    if (pulled > 160) {
      pulled = 0;
      closeCase();
    }
  },
  { passive: true },
);

// ---------- the freelance book ----------
const book = {
  pages: 1,
  open() {
    this.pages = innerWidth < 1001 ? 0 : 1; // on small screens it is a normal page, with no cover to close
    this.turnTo(0);
  },
  turnTo(x) {
    const closed = this.pages ? clamp(x) : 0;
    world.style.setProperty("--cl", closed);
    world.style.setProperty("--ex", clamp(x - this.pages));
    world.classList.toggle("shut", closed > 0.5);
    if (stop >= 0) setStop(Math.min(this.pages, Math.round(x)));
    for (const page of [$("pgl"), $("pgr")]) page.inert = closed > 0.5;
  },
};
$("pgc").addEventListener("click", () => goTo(0));

// The request form. On the live site it goes to /api/request. If that fails for any reason,
// it falls back to a ready-to-send email, so a request never gets lost.
$("ask-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const value = (name) => form.elements[name].value.trim();
  const need = form.elements.need.selectedOptions[0];
  const byEmail = () => {
    const subject = `${form.dataset.subject}: ${need.textContent}`;
    const body = `${value("msg")}\n\n${value("name")}\n${value("email")}`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  if (!form.dataset.endpoint) return byEmail();

  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  try {
    const answer = await fetch(form.dataset.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        services: [need.value],
        name: value("name"),
        email: value("email"),
        details: value("msg"),
        website: value("website"),
        lang: content.lang.slice(0, 2),
      }),
    });
    if (!answer.ok) throw new Error(answer.status);
    form.reset();
    toast(form.dataset.done);
  } catch {
    byEmail();
  }
  button.disabled = false;
});

// ---------- opening things from the desk ----------
function open(what, n, opener) {
  if (what === "list") return showPanel(opener);
  if (what === "books") {
    hidePanel(false);
    return enter("books", 0, opener);
  }
  const fromPanel = panelOpen && opener?.closest(".panel");
  hidePanel(false);
  if (n && (!anyDesk() || calm.matches)) {
    returnTo = opener;
    return openCase(what, n);
  }
  enter(what, n || 0, fromPanel ? $(`spot-${what}`) : opener);
}
document.addEventListener("click", (event) => {
  const opener = event.target.closest("[data-open]");
  if (opener) open(opener.dataset.open, Number(opener.dataset.n) || 0, opener);
});
for (const spot of spots) {
  if (spot.matches("a")) continue; // links are just links
  spot.addEventListener("click", () => open(spot.dataset.go || spot.dataset.k, 0, spot));
}
$("wback").addEventListener("click", leave);
$("back").addEventListener("click", () => hidePanel());
addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || zoom.open || film.open) return;
  if (openedCase) closeCase();
  else if (panelOpen) hidePanel();
  else leave();
});

// Links like /#ux or /#games/plush-parade open that project. Old addresses redirect to them.
function openFromAddress() {
  const [track, slug] = location.hash.slice(1).split("/");
  if (track === "books" || track === "freelance") return open("books", 0, $("spot-books"));
  if (!content.projects[track]) return;
  open(track, content.projects[track].findIndex((project) => project.slug === slug) + 1, $(`spot-${track}`));
}

// There is no page under the desk. Scrolling on it points at what can be opened instead.
let askTimer = 0;
function suggest() {
  if (at || panelOpen || performance.now() < quietUntil) return;
  desk?.showHint();
  stage.classList.add("hint");
  askBar.classList.add("on");
  clearTimeout(askTimer);
  askTimer = setTimeout(() => {
    askBar.classList.remove("on");
    stage.classList.remove("hint");
  }, 5200);
}
stage.addEventListener("wheel", suggest, { passive: true });
stage.addEventListener("touchmove", () => !phone.matches && suggest(), { passive: true });
addEventListener("scroll", () => phone.matches && suggest(), { passive: true });
addEventListener("keydown", (event) => {
  if (!at && !panelOpen && ["ArrowDown", "PageDown"].includes(event.key)) suggest();
});

// The label on the language note would be too much if it was always there.
// It shows up when the pointer gets close to any of the four notes.
const noteSpots = spots.filter((spot) => spot.id.startsWith("spot-note"));
const CLOSE = 34; // px around the notes
let nearNotes = false;
let checkedAt = 0;
function setNearNotes(on) {
  if (on === nearNotes) return;
  nearNotes = on;
  stage.classList.toggle("near", on);
  desk?.nearNotes(on);
}
stage.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || phone.matches || performance.now() - checkedAt < 60) return;
  checkedAt = performance.now();
  if (at || panelOpen) return setNearNotes(false);
  const first = noteSpots[0].getBoundingClientRect();
  const last = noteSpots[3].getBoundingClientRect();
  setNearNotes(
    event.clientX > first.left - CLOSE &&
      event.clientX < last.right + CLOSE &&
      event.clientY > Math.min(first.top, last.top) - CLOSE &&
      event.clientY < Math.max(first.bottom, last.bottom) + CLOSE + 14,
  );
});
stage.addEventListener("pointerleave", () => setNearNotes(false));

let toastTimer = 0;
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3200);
}
// Some people have no email app set up, so a click on Email also copies the address.
document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-mail]")) return;
  navigator.clipboard
    ?.writeText(EMAIL)
    .then(() => toast(`${EMAIL} | ${content.ui.copied}`))
    .catch(() => {});
});

// ---------- the loading screen ----------
// It is short on purpose: about a second, then it opens on the desk. If the 3D needs more time than that
// we stop waiting for it: the still picture is already there. A click or a key skips it.
const loader = $("loader");
const LOADING = { shortest: 850, longest: 1500, emergency: 8000 };
const shownAt = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? performance.now();
let loadingDone;
const loaded = new Promise((resolve) => (loadingDone = resolve));
function finishLoading() {
  if (!loader?.isConnected || loader.classList.contains("full")) return;
  loader.classList.add("full"); // fills the bar
  setTimeout(() => {
    loader.classList.add("open");
    setTimeout(() => {
      loader.remove();
      loadingDone();
    }, 430);
  }, 100);
}
const finishAfter = (ms) => setTimeout(finishLoading, Math.max(0, shownAt + ms - performance.now()));
if (loader) {
  loader.addEventListener("click", finishLoading);
  addEventListener("keydown", finishLoading, { once: true });
  addEventListener("load", () => finishAfter(LOADING.longest));
  finishAfter(LOADING.emergency);
} else loadingDone();

// Every time someone lands on the desk: one short line above the computer, for five seconds at most.
// It does not come back after a visit to a portfolio.
let greeted = false;
function greet() {
  if (greeted || at || panelOpen || location.hash) return;
  greeted = true;
  const hello = $("hello");
  hello.classList.add("on");
  const timer = setTimeout(() => hello.classList.remove("on"), 5000);
  // It fades as soon as the visitor does what it says: points at (or taps) anything on the desk.
  const done = () => {
    clearTimeout(timer);
    hello.classList.remove("on");
  };
  for (const spot of spots) {
    spot.addEventListener("pointerenter", done, { once: true });
    spot.addEventListener("click", done, { once: true });
  }
}

loaded.then(greet);

// ---------- the 3D desk loads last ----------
function showDesk() {
  desk = loadedDesk;
  loadedDesk = null;
  stage.classList.add("live");
}

async function loadDesk() {
  try {
    const { start } = await import(content.deskScript);
    loadedDesk = await start({
      stage,
      frame: $("cam"),
      canvas: $("c3"),
      assets: content.assets,
      content,
      hooks: {
        stop: setStop,
        seats: placeCartridgeButtons,
        anchors: drawLines,
        tint: paintBars,
        leaving: (x) => world.style.setProperty("--ex", x),
        lost() {
          // The browser took the graphics card back. Return to the still picture.
          leave();
          stage.classList.remove("live");
          desk = loadedDesk = null;
        },
      },
    });
    window.desk3d = loadedDesk; // handy in the browser console, and used by the tests
    if (!panelOpen && !at) showDesk();
  } catch (error) {
    console.warn("The 3D desk did not load, so the still picture stays.", error);
  }
  finishAfter(LOADING.shortest);
  openFromAddress();
}

if (calm.matches || navigator.connection?.saveData) {
  finishAfter(LOADING.shortest);
  openFromAddress();
} else addEventListener("load", () => setTimeout(loadDesk, 60));
