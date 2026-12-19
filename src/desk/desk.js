// The live 3D desk. page.js starts it once the page is readable, and talks to it through
// the small set of functions returned at the bottom.
//
// How it works in short:
//   - The light is baked in Blender, so every material here is a plain texture. No lights, no shadows.
//   - The screens and papers are 2D canvases mapped on the model (see ./screens).
//   - When you open a device it leaves the desk and floats in front of the camera. I call that a "world".
//   - Nothing is drawn while nothing moves.
import {
  BackSide,
  Box3,
  CanvasTexture,
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import {
  ANCHORS,
  ANCHORS_STANDING,
  BACKGROUND,
  CARTRIDGES,
  DEG,
  DESK_FOV,
  DEVICES,
  HOME,
  PHONE,
  TILT,
  WORLD_FOV,
  turn,
  vec,
} from "./layout.js";
import { loadFonts, loadImage, loadModel, loadTexture, loadVideo } from "./load.js";
import { clamp } from "./screens/draw.js";
import { Slideshow } from "./screens/slideshow.js";
import { LABEL_FILES, cartridgeLabel } from "./screens/emblems.js";
import { drawConsole } from "./screens/console.js";
import { LOGO_FILES, drawPhone } from "./screens/phone.js";
import { drawMonitor } from "./screens/monitor.js";
import { PAPERS, PREDRAWN, drawPaper } from "./screens/paper.js";

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const unease = (k) => (k < 0.5 ? Math.cbrt(k / 4) : 1 - Math.cbrt(2 * (1 - k)) / 2);
const mix = (a, b, k) => a + (b - a) * k;

// Objects that have their own baked light texture.
const PARTS = [
  "wall",
  "desk_top",
  "console",
  "monitor",
  "keys",
  "phone",
  "books",
  "picture",
  "props",
  "cart",
  "note1",
  "note2",
  "note3",
  "note4",
  "bookme",
  "letter",
  "invite",
  "tag",
  "glass", // the clear acrylic of the name plate
  "mug", // its own light map, so the words on it stay sharp
];
// Which link each object belongs to. Pointing at one dims all the others.
const OWNER = {
  console: "games",
  cart: "games",
  monitor: "ux",
  keys: "ux",
  phone: "marketing",
  books: "books",
  bookme: "books",
  letter: "letter",
  invite: "invite",
  picture: "resume",
  glass: "tag",
};

export async function start({ stage, frame, canvas, assets, content, hooks }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.autoClear = false;

  const deskScene = new Scene(); // the room
  const worldScene = new Scene(); // the device you are holding
  const backScene = new Scene(); // the flat colour behind it
  const camera = new PerspectiveCamera(DESK_FOV, 1.6, 0.1, 80);

  // ---------- loading ----------
  const suffix = content.lang === "en" ? "" : "-fr";
  const [model, ...lightMaps] = await Promise.all([
    loadModel(`${assets}scene/desk-model.json`),
    ...PARTS.map((part) => loadTexture(`${assets}scene/light-${part}.webp`)),
    ...PREDRAWN.map((name) => loadImage(`lettering-${name}`, `${assets}lettering/${name}${suffix}.webp`)),
    ...LOGO_FILES.map((name) => loadImage(name, `${assets}logos/${name}.webp`)),
    loadFonts(),
  ]);
  const { pictures, videos, projects } = content;
  const loadPictures = (names) => Promise.all(names.map((name) => loadImage(name, `${assets}images/${name}.webp`))).then(wake);
  const picturesOf = (track) => [...new Set(Object.values(pictures[track] || {}).flat())];

  // ---------- materials ----------
  // Everything that can be dimmed is registered here with its own colour.
  const dimmable = [];
  const register = (material, owner) => {
    dimmable.push({ material, owner, color: material.color.clone(), amount: 0 });
    return material;
  };
  const sharpest = renderer.capabilities.getMaxAnisotropy();
  const mesh = {};
  PARTS.forEach((part, i) => {
    const map = lightMaps[i];
    map.flipY = false;
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = sharpest;
    mesh[part] = model.getObjectByName(part);
    mesh[part].material = register(new MeshBasicMaterial({ map }), OWNER[part] || part);
  });
  // The plate's acrylic lets the wall show through. Drawn after the desk, it never hides what is behind it.
  Object.assign(mesh.glass.material, { transparent: true, opacity: 0.38, depthWrite: false });
  mesh.glass.renderOrder = 2;
  deskScene.add(model);
  deskScene.updateMatrixWorld(true);

  // A mesh whose texture is a canvas we can draw on.
  function canvasOn(target, w, h, owner, options = {}, density = 1) {
    const element = document.createElement("canvas");
    element.width = w * density; // more pixels than units, where a screen is shown large
    element.height = h * density;
    const texture = new CanvasTexture(element);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    texture.minFilter = LinearFilter;
    texture.generateMipmaps = false;
    target.material = register(new MeshBasicMaterial({ map: texture, color: 0xfff6e6, ...options }), owner);
    const g = element.getContext("2d");
    g.scale(density, density);
    return { mesh: target, g, texture, w, h };
  }

  const screens = {
    games: canvasOn(model.getObjectByName("SCR_console"), 1280, 720, "games"),
    marketing: canvasOn(model.getObjectByName("SCR_phone"), 512, 1000, "marketing", {}, 1.5),
    ux: canvasOn(model.getObjectByName("SCR_monitor"), 1464, 818, "ux"),
  };
  mesh.console.attach(screens.games.mesh);
  mesh.phone.attach(screens.marketing.mesh);
  mesh.monitor.attach(screens.ux.mesh);

  // Small lettering gets blurry at a distance. Reading a slightly sharper mipmap fixes that.
  function keepSharp(surface) {
    surface.texture.generateMipmaps = true;
    surface.texture.minFilter = LinearMipmapLinearFilter;
    surface.texture.needsUpdate = true;
    surface.mesh.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "diffuseColor *= texture2D(map, vMapUv, -0.8);");
    };
    surface.mesh.material.customProgramCacheKey = () => "sharp";
  }

  function addPaper(name, host, owner, options) {
    const [, kind, w, h] = PAPERS.find((paper) => paper[0] === name);
    const target = model.getObjectByName(name);
    const surface = canvasOn(target, w, h, owner, options);
    drawPaper(kind, surface.g, w, h, content);
    keepSharp(surface);
    host.attach(target);
    return target;
  }
  const printed = { transparent: true, color: 0xf2e3c6 };
  addPaper("SCR_picture", mesh.picture, "resume", { color: 0xf3e0bd });
  addPaper("SCR_plate", mesh.picture, "resume", { color: 0xe9cfa0 });
  addPaper("SCR_spine", mesh.bookme, "books", { color: 0xd9cfae });
  addPaper("SCR_env", mesh.letter, "letter", printed);
  addPaper("SCR_invite", mesh.invite, "invite", printed);
  addPaper("SCR_tag", mesh.tag, "tag", { transparent: true, color: 0xffffff });
  addPaper("SCR_mug", mesh.mug, "mug", { transparent: true, color: 0xffffff });
  const startButton = addPaper("SCR_start", mesh.console, "games", { color: 0xffffff });

  // The notes are written on a copy of the note itself, so the ink bends with the paper.
  const notes = content.notes.map((_, i) => {
    const name = `note${i + 1}`;
    const note = mesh[name];
    const ink = new Mesh(note.geometry);
    note.add(ink);
    const surface = canvasOn(ink, 256, 256, name, {
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      color: 0xffffff,
    });
    drawPaper(name, surface.g, 256, 256, content);
    keepSharp(surface);
    return { note, rest: note.quaternion.clone(), scale: note.scale.x, lifted: 0 };
  });

  // ---------- outlines ----------
  // A thin cream edge says "you can open this". A thicker honey one answers the pointer.
  // It is the same mesh again, inside out and slightly inflated.
  const outline = (color, size) => {
    const material = new MeshBasicMaterial({ color, side: BackSide });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <begin_vertex>", `vec3 transformed = position + normal * ${size};`)
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normal;");
    };
    material.customProgramCacheKey = () => `outline${size}`;
    return material;
  };
  const QUIET = outline("#f3dfae", "0.011");
  const LOUD = outline("#ffcf6b", "0.04");
  const PICKED = outline("#ffcf6b", "0.021");
  // The envelope and the polaroid are flat against the wall, so their outline must not hide their own face.
  const FLAT_QUIET = outline("#f3dfae", "0.011");
  const FLAT_LOUD = outline("#ffcf6b", "0.04");
  FLAT_QUIET.depthWrite = FLAT_LOUD.depthWrite = false;

  const addOutline = (target) => {
    const line = new Mesh(target.geometry, QUIET);
    target.add(line);
    return line;
  };

  // ---------- the three devices ----------
  const LYING = turn(90 * DEG, 0, 0); // the console and the phone lie on the desk, so facing you means standing up
  const UPRIGHT = turn(0, 0, 0);
  const makeDevice = (track, node) => {
    const shell = model.getObjectByName(`OUT_${track === "games" ? "console" : track}`); // a plain shell made in Blender, if there is one
    shell?.removeFromParent();
    const outline = shell ? new Mesh(shell.geometry, QUIET) : addOutline(node);
    if (shell) node.add(outline);
    const d = { track, node, ...DEVICES[track], hover: 0, held: 0, outline };
    d.rest ??= node.position.clone();
    d.facing = d.lying ? LYING : UPRIGHT;
    node.scale.setScalar(d.scale);
    return d;
  };
  const devices = {
    games: makeDevice("games", mesh.console),
    marketing: makeDevice("marketing", mesh.phone),
    ux: makeDevice("ux", mesh.monitor),
  };
  // The keyboard's outline follows a smooth hull (made in Blender), not every single key.
  const keysHull = model.getObjectByName("OUT_keys");
  keysHull?.removeFromParent();
  const keysOutline = new Mesh((keysHull ?? mesh.keys).geometry, QUIET);
  mesh.keys.add(keysOutline);
  keysOutline.visible = false;

  // Soft round shadows for what can leave the desk. The rest has its shadow baked in.
  const shadowTexture = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const soft = g.createRadialGradient(64, 64, 18, 64, 64, 64);
    soft.addColorStop(0, "rgba(50,22,6,.62)");
    soft.addColorStop(0.55, "rgba(50,22,6,.4)");
    soft.addColorStop(1, "rgba(50,22,6,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  })();
  const addShadow = (x, z, w, h, angle) => {
    const shadow = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
    shadow.rotation.set(-Math.PI / 2, 0, angle * DEG);
    shadow.position.set(x, 0.004, z);
    deskScene.add(shadow);
    return shadow;
  };
  devices.games.shadow = addShadow(-2.04, 0.62, 2.1, 1.75, 12);
  devices.marketing.shadow = addShadow(1.99, 0.55, 1.0, 1.55, -24);

  // ---------- cartridges ----------
  // They are lit neutrally, then tinted to sit in the evening light of the desk.
  const EVENING = new Color(0xcbb59c);
  const DAY = new Color(0xffffff);
  const PHONE_DAY = new Color(0xe3c6b8);

  const cartridgeBody = mesh.cart;
  const cartridgeFace = model.getObjectByName("SCR_cart");
  cartridgeBody.removeFromParent();
  cartridgeFace.removeFromParent();
  const cartridges = projects.games.map((game, i) => {
    const [x, z, angle] = CARTRIDGES[i];
    const group = new Group();
    const element = document.createElement("canvas");
    element.width = 256;
    element.height = 231;
    const texture = new CanvasTexture(element);
    texture.flipY = false;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;

    const body = new Mesh(cartridgeBody.geometry, register(new MeshBasicMaterial({ map: cartridgeBody.material.map }), "games"));
    const face = new Mesh(cartridgeFace.geometry, register(new MeshBasicMaterial({ map: texture }), "games"));
    group.add(body, face);
    deskScene.add(group);
    addShadow(x + 0.02, z + 0.03, 0.62, 0.66, angle);

    const cartridge = {
      group,
      body,
      face,
      outline: addOutline(body),
      home: vec(x, 0, z),
      homeTurn: turn(0, angle * DEG, 0),
      inserted: 0, // 1 = in the console
      beside: 0, // 1 = floating next to the console
      hover: 0,
      print() {
        cartridgeLabel(element.getContext("2d"), game.slug, 0, 0, 256, 231);
        texture.needsUpdate = true;
      },
      light(day) {
        for (const part of [body, face])
          part.material.color
            .copy(EVENING)
            .lerp(DAY, day)
            .multiplyScalar(body.material.userData.dim ?? 1);
      },
    };
    cartridge.print();
    return cartridge;
  });
  loadPictures(LABEL_FILES).then(() => {
    cartridges.forEach((c) => c.print());
    wake();
  });

  // ---------- what is behind a device once you hold it ----------
  const backdrop = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
  backdrop.renderOrder = -3;
  const backdropDots = (() => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1000;
    const g = c.getContext("2d");
    const circle = (x, y, r) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    g.fillStyle = "rgba(255,243,208,.09)";
    const onPhone = innerWidth <= 760;
    circle(800, onPhone ? 500 : 480, onPhone ? 360 : 400);
    g.fillStyle = "rgba(255,243,208,.06)";
    circle(800, onPhone ? 500 : 480, onPhone ? 490 : 520);
    // Dots that grow towards the corners. Not on phones, where they would stop at the bars of the browser.
    for (let row = 0; row < 22 && !onPhone; row++) {
      for (let column = 0; column < 34; column++) {
        const far = Math.hypot(column * 48 - 800, row * 48 - 480) / 900;
        const r = Math.max(0, far - 0.5) * 11;
        if (r > 0.4) circle(column * 48 + (row % 2) * 24, row * 48, r);
      }
    }
    const plane = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false }),
    );
    plane.renderOrder = -2;
    return plane;
  })();
  backScene.add(backdrop, backdropDots);

  // ---------- objects that move when you point at them ----------
  // position offset, extra scale, rotation
  const REACH = {
    books: { node: mesh.bookme, move: [-0.02, 0.07, 0.62], grow: 0.1, turn: turn(-0.12, 0.34, 0) }, // slides off the shelf
    resume: { node: mesh.picture, move: [-0.12, -0.1, 0.7], grow: 0.2, turn: turn(-0.2, -0.04, 0) },
    invite: { node: mesh.invite, move: [0.02, 0.05, 0.5], grow: 0.22, turn: turn(-0.2, 0, 0.03) },
    letter: { node: mesh.letter, move: [0.04, 0.04, 0.5], grow: 0.22, turn: turn(-0.2, 0, -0.02) },
  };
  for (const item of Object.values(REACH))
    Object.assign(item, { amount: 0, position: item.node.position.clone(), rest: item.node.quaternion.clone(), scale: item.node.scale.x });

  function placeReaching(item) {
    const k = ease(item.amount);
    const [x, y, z] = item.move;
    item.node.position.set(item.position.x + x * k, item.position.y + y * k, item.position.z + z * k);
    item.node.scale.setScalar(item.scale * (1 + item.grow * k));
    item.node.quaternion.copy(item.rest).slerp(item.turn, k);
  }

  // The diploma's outline follows a plain box round the frame (made in Blender), not every gold line inside it.
  const picHull = model.getObjectByName("OUT_picture");
  picHull?.removeFromParent();
  const picOutline = picHull ? new Mesh(picHull.geometry, QUIET) : addOutline(mesh.picture);
  if (picHull) mesh.picture.add(picOutline);
  // Book me! too: one box round the book, not every band and cover edge.
  const bookHull = model.getObjectByName("OUT_bookme");
  bookHull?.removeFromParent();
  const bookOutline = bookHull ? new Mesh(bookHull.geometry, QUIET) : addOutline(mesh.bookme);
  if (bookHull) mesh.bookme.add(bookOutline);
  const outlines = {
    games: [devices.games.outline],
    ux: [devices.ux.outline, keysOutline],
    marketing: [devices.marketing.outline],
    books: [bookOutline],
    letter: [addOutline(mesh.letter)],
    invite: [addOutline(mesh.invite)],
    resume: [picOutline],
  };
  const setOutline = (line, loud) => {
    const flat = line.material === FLAT_QUIET || line.material === FLAT_LOUD;
    line.material = loud ? (flat ? FLAT_LOUD : LOUD) : flat ? FLAT_QUIET : QUIET;
  };
  const allOutlines = (loud) =>
    Object.values(outlines)
      .flat()
      .forEach((line) => setOutline(line, loud));
  // Draw order for the two flat papers: outline first, then the paper. The one in front goes last.
  const stack = (key, front) => {
    if (key !== "letter" && key !== "invite") return;
    mesh[key].traverse((m) => {
      if (m.isMesh) m.renderOrder = (m === outlines[key][0] ? 1 : 2) + (front ? 2 : 0);
    });
  };
  for (const key of ["letter", "invite"]) {
    outlines[key][0].material = FLAT_QUIET;
    stack(key, false);
  }

  // ---------- state ----------
  const pointer = new Vector2(); // where the camera leans
  const pointerGoal = new Vector2();
  let bookOpen = false;
  let world = null; // "games", "ux", "marketing" or null when we are at the desk
  let hovered = null;
  let lastHovered = null;
  let hoveredNote = -1;
  let dim = 0;
  let wasDimmed = false;
  let hint = 0; // 1 right after someone scrolls on the desk: the devices hop a little
  let gust = -Infinity; // when the language note last fluttered

  // Camera move between two views.
  let view = null;
  let viewFrom = null;
  let flight = 1;
  let flightStart = 0;

  // Inside a world. position 0 is the intro, 1 the first project, and one past the last project goes back to the desk.
  let position = 0;
  let positionGoal = 0;
  let lean = 0;
  let leanGoal = 0;
  let stop = -1; // the project we are resting on
  let stopAt = 0;
  let leaving = 0;
  let target = null; // a cartridge was clicked: skip the projects in between
  let targetUntil = 0;
  let caseOpen = 0;
  let caseOpenGoal = 0;

  // The console.
  let menuOpen = false;
  let loading = 1;
  let pressedAt = -9e9;
  let standing = 0; // 0 = held normally, 1 = turned on its side for a phone game
  let peeked = -1;
  let slides = null;

  const iconHover = [0, 0, 0, 0, 0, 0, 0];
  let hoveredIcon = 0;
  let tappable = [];

  let raf = 0;
  let last = 0;
  let painted = 0;
  let visible = true;
  let lost = false;

  const small = () => innerWidth <= 760;
  // On a phone the canvas fills the screen once a device is open. Safari changes that size when its bar
  // folds away, so we always ask the canvas itself.
  const viewW = () => (world && small() ? canvas.clientWidth : stage.clientWidth);
  const viewH = () => (world && small() ? canvas.clientHeight : stage.clientHeight);
  const lastStop = () => (world ? projects[world].length : 9);
  const shownPosition = () => Math.min(position, lastStop());

  // ---------- camera ----------
  const boundsOf = (o) => new Box3().setFromObject(o, true);
  const bookShot = (() => {
    const b = boundsOf(mesh.bookme);
    const t = b.getCenter(vec(0, 0, 0));
    t.z += 0.6;
    t.y += 0.05;
    return { target: t, size: b.getSize(vec(0, 0, 0)) };
  })();

  function wantedView() {
    const vw = viewW();
    const vh = viewH();
    if (world)
      return {
        W: vw,
        H: vh,
        x: 0,
        y: 0,
        fov: WORLD_FOV,
        target: HOME.target,
        elevation: HOME.elevation,
        angle: 0,
        distance: HOME.distance * 1.05,
      };
    if (bookOpen) {
      const reach = Math.tan((WORLD_FOV / 2) * DEG);
      const { size } = bookShot;
      const distance = Math.max(size.y / (2 * reach * 0.74), size.x / (2 * reach * (vw / vh) * 0.84)) + size.z / 2;
      return { W: vw, H: vh, x: 0, y: 0, fov: WORLD_FOV, target: bookShot.target, elevation: 6 * DEG, angle: 0, distance };
    }
    // On the desk the 3D view must line up exactly with the still picture underneath it.
    return { W: frame.offsetWidth, H: frame.offsetHeight, x: -frame.offsetLeft, y: -frame.offsetTop, fov: DESK_FOV, ...HOME };
  }

  function aimCamera() {
    const goal = wantedView();
    let now = goal;
    if (viewFrom && flight < 1) {
      const k = ease(flight);
      now = { target: viewFrom.target.clone().lerp(goal.target, k) };
      for (const key of ["W", "H", "x", "y", "fov", "elevation", "angle", "distance"]) now[key] = mix(viewFrom[key], goal[key], k);
    }
    view = { ...now, target: now.target.clone() };

    const e = now.elevation + pointer.y * 0.012;
    const a = now.angle + pointer.x * 0.022;
    camera.fov = now.fov;
    camera.aspect = now.W / now.H;
    camera.setViewOffset(now.W, now.H, now.x, now.y, viewW(), viewH());
    camera.position.set(
      now.target.x + now.distance * Math.cos(e) * Math.sin(a),
      now.target.y + now.distance * Math.sin(e),
      now.target.z + now.distance * Math.cos(e) * Math.cos(a),
    );
    camera.lookAt(now.target);
    camera.updateMatrixWorld();
  }

  function startFlight() {
    viewFrom = view;
    flight = 0;
    flightStart = last = performance.now();
    pointerGoal.set(0, 0);
    wake();
  }

  // ---------- placing a device ----------
  const forward = vec(0, 0, 0);
  const up = vec(0, 0, 0);
  const right = vec(0, 0, 0);
  const devicePosition = vec(0, 0, 0);
  const deviceTurn = new Quaternion();
  const heldPosition = vec(0, 0, 0);
  const heldTurn = new Quaternion();

  function placeDevice(d) {
    const raised = ease(d.hover);
    devicePosition.copy(d.rest);
    if (d.track === "ux") {
      devicePosition.z += 0.06 * raised;
      deviceTurn.copy(turn(-0.04 * raised, 0.03 * raised, 0));
    } else {
      devicePosition.y += d.lift * raised;
      deviceTurn.copy(turn(0, mix(d.yaw, d.yaw * 0.35, raised) * DEG, 0)).multiply(turn(64 * DEG * raised, 0, 0));
    }

    d.arrived = 0;
    if (d.held > 0) {
      holdDevice(d);
      const k = ease(d.held) * (world === d.track ? 1 - 0.5 * ease(leaving) : 1);
      d.arrived = unease(k);
      devicePosition.lerp(heldPosition, k);
      devicePosition.y += Math.sin(k * Math.PI) * 0.25; // a small arc, so it does not cut through the desk
      deviceTurn.slerp(heldTurn, k);
    }
    d.node.position.copy(devicePosition);
    d.node.quaternion.copy(deviceTurn);
    d.node.updateMatrixWorld(true);

    if (d.track !== "ux") {
      const day = d.track === "marketing" ? PHONE_DAY : DAY;
      d.node.material.color
        .copy(EVENING)
        .lerp(day, Math.max(d.held, raised * 0.6))
        .multiplyScalar(d.node.material.userData.dim ?? 1);
    }
    if (d.shadow) d.shadow.material.opacity = (1 - 0.65 * raised) * (1 - d.held);
  }

  // On a phone the device sits between the top buttons and the card, as big as it can be.
  // The computer and the phone are allowed to run off the edges: their screen is what matters.
  function roomOnPhone(d, at, reach, aspect) {
    const h = viewH();
    const project = clamp(at);
    const pick = (intro, open) => mix(intro, open, project);
    const tall = d.size[1] * d.scale;
    const wide = d.size[0] * d.scale;
    const side = d.track === "games" ? ease(standing) : 0;
    const top = (PHONE.top + (d.track === "games" ? PHONE.cartridge * project * (1 - side) : 0)) / h;
    const bottom = pick(d.track === "games" ? 0.43 : 0.65, 1 - PHONE.card / h);
    const width = pick(...PHONE.width[d.track]);
    const visible = d.track === "marketing" ? pick(1, 0.8) : 1; // the bottom of the phone slides behind the card
    const near = Math.max((tall * visible) / (2 * reach * (bottom - top)), wide / (2 * reach * aspect * width));
    const share = tall / (2 * reach * near); // how much of the screen height it takes
    return { near, middle: d.track === "marketing" ? pick((top + bottom) / 2, top + share / 2) : (top + bottom) / 2 };
  }

  // Works out where the device floats in front of the camera, between the two columns of text.
  function holdDevice(d) {
    const at = shownPosition();
    const reach = Math.tan((view.fov / 2) * DEG);
    const aspect = viewW() / viewH();
    const phone = small();
    const games = d.track === "games";

    const margin = Math.max(64, Math.min(110, viewW() * 0.065));
    const column = Math.max(190, Math.min(280, viewW() * 0.19));
    const free = viewW() / 2 - margin - column - 22;
    const room = phone ? roomOnPhone(d, at, reach, aspect) : null;
    const maxWidth = Math.min(d.track === "ux" ? 0.56 : 0.5, (2 * free) / viewW() + 0.03);
    const maxHeight = { ux: 0.72, games: 0.74, marketing: 0.8 }[d.track];
    const near =
      room?.near ?? Math.max((d.size[1] * d.scale) / (2 * reach * maxHeight), (d.size[0] * d.scale) / (2 * reach * aspect * maxWidth));

    const tilts = TILT[d.track];
    const i = Math.min(tilts.length - 1, Math.floor(at));
    const next = Math.min(tilts.length - 1, i + 1);
    const between = at - i;
    let [yaw, pitch, roll] = [0, 1, 2].map((axis) => mix(tilts[i][axis], tilts[next][axis], ease(between)));

    // Standing on its side, the console faces you more directly so the phone screenshot is easy to read.
    const side = games ? ease(standing) : 0;
    yaw = mix(yaw, yaw * 0.45, side);
    pitch = mix(pitch, 0.04, side);
    roll = mix(roll, 0, side);

    const swing = games ? Math.sin(between * Math.PI * 2) * 0.22 * (i % 2 ? 1 : -1) : 0;
    const distance = near * (1 + 0.16 * Math.sin(between * Math.PI)) * (1 + 0.06 * side);
    camera.getWorldDirection(forward);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);

    heldTurn
      .copy(camera.quaternion)
      .multiply(turn(pitch, (phone ? 0.55 : 1) * yaw + swing + lean * 0.3, roll))
      .multiply(turn(0, 0, side * 90 * DEG))
      .multiply(d.facing);
    const height = (phone ? 0.5 - room.middle : games ? -0.012 : -0.01) + ease(caseOpen) * 1.25; // a case study pushes it off the top
    heldPosition
      .copy(camera.position)
      .addScaledVector(forward, distance)
      .addScaledVector(up, height * 2 * reach * distance)
      .addScaledVector(right.set(1, 0, 0).applyQuaternion(camera.quaternion), phone ? side * 0.07 * 2 * reach * aspect * distance : 0)
      .sub(d.center.clone().multiplyScalar(d.scale).applyQuaternion(heldTurn));
  }

  // ---------- placing the cartridges ----------
  // Where the five cartridges wait next to the console, in screen pixels: [x, y, height].
  let seatsFor = "";
  let seats = [];
  function cartridgeSeats() {
    const w = viewW();
    const h = viewH();
    const key = `${w}x${h}`;
    if (key === seatsFor) return seats;
    seatsFor = key;
    if (small()) {
      const size = Math.min(h * 0.125, w * 0.25);
      seats = [
        [0.2, 0.66],
        [0.5, 0.66],
        [0.8, 0.66],
        [0.32, 0.86],
        [0.68, 0.86],
      ].map(([x, y]) => [x * w, y * h, size]);
    } else {
      const half = Math.min(0.4 * h, 0.25 * w); // half the width of the console
      const space = w / 2 - half;
      const size = Math.min(h * 0.19, space * 0.5);
      const left = w / 2 - half - space * 0.5;
      const right = w / 2 + half + space * 0.5;
      const zigzag = Math.min(space * 0.16, 90);
      seats = [
        [left + zigzag, h * 0.33, size],
        [left - zigzag, h * 0.65, size],
        [right - zigzag, h * 0.235, size],
        [right + zigzag, h * 0.485, size],
        [right - zigzag, h * 0.775, size],
      ];
    }
    hooks.seats?.(seats); // the page lays real buttons over them
    return seats;
  }

  const slotTurn = new Quaternion();
  function placeCartridge(c, i) {
    const inConsole = c.inserted > 0.001;
    if (inConsole) {
      // Waits above the slot, then clicks in with a tiny bounce.
      const k = (c.inserted - 0.72) / 0.28 - 1;
      const down = c.inserted < 0.72 ? 0 : 1 + 1.9 * k ** 3 + 0.9 * k ** 2;
      const consoleNode = devices.games.node;
      c.light(1);
      worldScene.add(c.group);
      c.group.position.copy(consoleNode.localToWorld(vec(0, 0.085, -mix(1.6, 0.57, down))));
      c.group.quaternion.copy(consoleNode.getWorldQuaternion(slotTurn));
      c.group.scale.setScalar(1.28);
      c.group.visible = c.inserted > 0.05;
      return;
    }
    c.group.visible = true;
    if (c.beside <= 0.001) {
      c.light(0);
      if (c.group.parent !== deskScene) deskScene.add(c.group);
      c.group.position.copy(c.home);
      c.group.quaternion.copy(c.homeTurn);
      c.group.scale.setScalar(1);
      return;
    }
    // Next to the console. They fly in from the closest edge of the screen.
    const [x, y, size] = cartridgeSeats()[i];
    const w = viewW();
    const h = viewH();
    const away = (1 - c.beside) ** 3;
    const distance = 6;
    const unit = (2 * Math.tan((camera.fov / 2) * DEG) * distance) / h; // one pixel, in 3D units, at that distance
    const closer = 1 - c.hover / 12;
    const offX = small() ? 0 : away * w * 0.34 * Math.sign(x - w / 2 || 1);
    const offY = small() ? away * h * 0.5 : 0;
    c.light(1);
    worldScene.add(c.group);
    camera.getWorldDirection(forward);
    c.group.position
      .copy(camera.position)
      .addScaledVector(forward, distance - 0.5 * c.hover)
      .addScaledVector(up.set(1, 0, 0).applyQuaternion(camera.quaternion), (x + offX - w / 2) * unit * closer)
      .addScaledVector(up.set(0, 1, 0).applyQuaternion(camera.quaternion), (h / 2 - y - offY) * unit * closer);
    const calm = 1 - c.hover; // pointing at one turns it to face you
    const yaw = small() ? 0 : x < w / 2 ? 0.34 : -0.34;
    c.group.quaternion
      .copy(camera.quaternion)
      .multiply(turn(0.1 * calm, yaw * calm, (i % 2 ? 0.07 : -0.06) * calm))
      .multiply(LYING);
    c.group.scale.setScalar(((size * unit) / 0.4) * (1 + 0.13 * c.hover));
  }

  // ---------- painting the screens ----------
  function paintScreens(now) {
    const t = now / 1000;
    for (const track of ["games", "marketing", "ux"]) {
      const d = devices[track];
      const screen = screens[track];
      const here = world === track && d.held > 0.25;
      const awake = d.hover > 0.25 || world === track;
      const state = here ? "world" : awake ? "title" : "idle";
      if (!here && screen.state === state) continue; // a resting screen is painted once
      screen.state = state;
      const { g, w, h } = screen;
      const time = here ? t : 0;
      const act = (now - Math.max(stopAt, pressedAt)) / 1000;
      const common = { text: content.ui, now, here, compact: small() };

      let areas;
      if (track === "games") {
        let mode = awake ? "title" : "idle";
        if (here && stop > 0) mode = "game";
        else if (here && menuOpen) mode = "menu";
        else if (here && peeked >= 0) mode = "peek";
        areas = drawConsole(g, w, h, time, {
          ...common,
          mode,
          games: projects.games,
          game: mode === "peek" ? peeked : stop - 1,
          loading,
          slides,
          sincePress: (now - pressedAt) / 1000,
        });
      }
      if (track === "marketing")
        areas = drawPhone(g, w, h, time, {
          ...common,
          mode: state,
          posts: projects.marketing,
          position: shownPosition(),
          act,
          hover: here ? iconHover : null,
        });
      if (track === "ux")
        areas = drawMonitor(g, w, h, time, {
          ...common,
          mode: here ? (stop > 0 ? "window" : "desk") : state,
          projects: projects.ux,
          project: stop - 1,
          act,
          slides,
          hover: here ? iconHover : null,
        });
      if (here) tappable = areas;
      screen.texture.needsUpdate = true;
    }
  }

  // ---------- the loop ----------
  // If frames come too slowly we draw fewer pixels. The desk is still most of the time, so it can afford more than the worlds.
  let slowness = 0;
  // Phones have dense screens and few pixels overall, so they get a sharper picture and never drop below 2.
  const handheld = small();
  let worldPixels = Math.min(devicePixelRatio || 1, handheld ? 2.5 : innerWidth * innerHeight > 1.3e6 ? 1.25 : 1.5);
  const fewest = handheld ? 2 : 0.75;
  let deskPixels = Math.min(devicePixelRatio || 1, 2);
  let wasMoving = false;
  function watchSpeed(ms) {
    if (ms > 250) return;
    slowness = Math.max(0, slowness + (ms > (handheld ? 45 : 24) ? 1 : -0.6));
    if (slowness < 14) return;
    slowness = 0;
    if (world && worldPixels > fewest + 0.05) worldPixels = Math.max(fewest, worldPixels * 0.8);
    else if (!world && deskPixels > 1) deskPixels = Math.max(1, deskPixels * 0.8);
    resize();
  }

  function tick(now) {
    raf = 0;
    if (lost) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (world || flight < 1 || wasMoving) watchSpeed(now - last);
    last = now;
    wasMoving = false;
    let busy = Boolean(world);

    // Moves a value towards its goal and remembers that something is still moving.
    const follow = (value, goal, speed) => {
      if (Math.abs(value - goal) < 0.004) return goal;
      busy = true;
      return value + (goal - value) * (1 - Math.exp(-speed * dt));
    };

    if (flight < 1) {
      flight = Math.min(1, (now - flightStart) / 800);
      busy = true;
    }
    if (pointer.distanceTo(pointerGoal) > 0.002) {
      pointer.lerp(pointerGoal, 1 - Math.exp(-5 * dt));
      busy = true;
    }

    moveNotes(now, follow);
    if (now - gust < 1900) busy = true;
    for (const [key, item] of Object.entries(REACH)) {
      const reaching = (hovered === key && !world) || (key === "books" && bookOpen);
      item.amount = follow(item.amount, reaching ? 1 : 0, 8);
      placeReaching(item);
    }
    hint = follow(hint, 0, 1.1);
    caseOpen = follow(caseOpen, caseOpenGoal, 6.5);
    dim = follow(dim, hovered && !world && !bookOpen && !hovered.startsWith("note") ? 1 : 0, 8);
    if (hovered) lastHovered = hovered;
    dimOthers();

    aimCamera();
    for (const d of Object.values(devices)) {
      const hop = hint > 0.02 ? 0.42 * Math.min(1, hint * 2) : 0;
      d.hover = follow(d.hover, world ? 0 : hovered === d.track ? 1 : hop, 7);
      const goal = world === d.track ? 1 : 0;
      if (d.held !== goal) {
        d.held = clamp(d.held + ((goal ? 1 : -1) * dt) / 0.75);
        busy = true;
      }
      const home = d.held > 0 ? worldScene : model;
      if (d.node.parent !== home) home.add(d.node);
      placeDevice(d);
    }

    if (world) moveAlong(now, dt);
    let lively = moveIcons(dt);
    lively = moveCartridges(dt) || lively;
    if (lively) busy = true;

    // The slideshow runs while we rest on a project. It also decides if the console should stand up.
    if (slides && world && stop > 0 && loading >= 1 && !caseOpenGoal) slides.update(now);
    const standGoal = world === "games" && stop > 0 && loading >= 1 && slides?.ready && slides.tall ? 1 : 0;
    if (standing !== standGoal) {
      standing = clamp(standing + ((standGoal ? 1 : -1) * dt) / 0.7);
      lively = busy = true;
    }

    // While something moves: every frame. At rest in a world only the screen changes, so 20 frames
    // a second are enough (30 when a video plays), and none at all behind an open case study.
    if (world && !lively && !isMoving(now)) {
      if (caseOpenGoal && caseOpen > 0.999) return;
      const playing = slides && stop > 0 && slides.ready;
      if (now - painted < (playing ? 31 : 48)) return wake();
    }
    if (now - painted > 30 || !world) {
      paintScreens(now);
      painted = now;
    }
    render();

    if (busy && visible) {
      wasMoving = true;
      wake();
    }
  }

  function isMoving(now) {
    const between = (v) => v > 0 && v < 1;
    return (
      Math.abs(positionGoal - position) > 0.0004 ||
      flight < 1 ||
      Object.values(devices).some((d) => between(d.held)) ||
      cartridges.some((c) => between(c.inserted)) ||
      loading < 1 ||
      now - Math.max(stopAt, pressedAt) < 1700 ||
      Math.abs(caseOpen - caseOpenGoal) > 0.0005 ||
      Math.abs(lean) > 0.0005 ||
      Math.abs(leanGoal - lean) > 0.0005 ||
      pointer.distanceTo(pointerGoal) > 0.002
    );
  }

  // Sticky notes curl up under the pointer. The language note also flutters when someone is close.
  function moveNotes(now, follow) {
    const f = clamp((now - gust) / 1900);
    const wind = f > 0 && f < 1 ? Math.sin(f * Math.PI) : 0;
    notes.forEach((n, i) => {
      n.lifted = follow(n.lifted, hoveredNote === i ? 1 : 0, 11);
      const isLanguage = i === content.languageNote;
      const w = isLanguage ? wind * (1 - n.lifted) : 0;
      const extra = isLanguage ? n.lifted : 0;
      n.note.quaternion
        .copy(n.rest)
        .multiply(
          turn(
            -0.6 * n.lifted - w * (0.34 + 0.2 * Math.sin(f * 19)),
            w * 0.1 * Math.sin(f * 13),
            -0.09 * extra + w * 0.05 * Math.sin(f * 16),
          ),
        );
      n.note.scale.setScalar(n.scale * (1 + 0.16 * extra));
    });
  }

  // Everything except the object under the pointer gets darker.
  function dimOthers() {
    if (dim <= 0 && !wasDimmed) return;
    wasDimmed = dim > 0;
    for (const item of dimmable) {
      const device = devices[item.owner];
      const amount = item.owner === lastHovered ? 0 : 0.42 * dim * (device ? 1 - device.held : 1);
      if (item.amount === amount && !device) continue;
      item.amount = amount;
      if (selfLit.has(item.material)) item.material.userData.dim = 1 - amount;
      else item.material.color.copy(item.color).multiplyScalar(1 - amount);
    }
  }
  // The console, the phone and the cartridges set their own colour every frame, so they only store the amount.
  const selfLit = new Set([mesh.console.material, mesh.phone.material, ...cartridges.flatMap((c) => [c.body.material, c.face.material])]);

  // Follows the scroll position and tells the page which project we are on.
  function moveAlong(now, dt) {
    const k = 1 - Math.exp(-8.5 * dt);
    position += (positionGoal - position) * k;
    if (Math.abs(positionGoal - position) < 0.0008) position = positionGoal;
    lean += (leanGoal - lean) * k;
    leaving = clamp(position - lastStop());
    hooks.leaving?.(leaving);

    let n = Math.round(shownPosition());
    if (target !== null) {
      if (n === target || now > targetUntil) target = null;
      else n = stop;
    }
    if (n !== stop) {
      stop = n;
      stopAt = now;
      pressedAt = world === "games" ? -9e9 : now;
      loading = 0;
      if (n) menuOpen = false;
      openSlides(now);
      hooks.stop?.(stop);
    }
    if (world === "games") startButton.material.color.setScalar(stop === 0 && !menuOpen ? 0.82 + 0.28 * Math.sin(now / 260) : 1);
  }

  function openSlides(now) {
    slides?.stop();
    const names = stop > 0 ? pictures[world]?.[projects[world][stop - 1].slug] : null;
    slides = world !== "marketing" && names?.length ? new Slideshow(names, now, { opening: world === "games" }) : null;
  }

  function moveIcons(dt) {
    let moving = false;
    for (let i = 1; i < iconHover.length; i++) {
      const goal = world && !caseOpenGoal && hoveredIcon === i ? 1 : 0;
      if (iconHover[i] === goal) continue;
      iconHover[i] = Math.abs(goal - iconHover[i]) < 0.01 ? goal : mix(iconHover[i], goal, 1 - Math.exp(-14 * dt));
      moving = true;
    }
    return moving;
  }

  function moveCartridges(dt) {
    let moving = false;
    const inserted = world === "games" ? stop - 1 : -1;
    cartridges.forEach((c, i) => {
      const besideGoal = world === "games" && stop === 0 && target === null && devices.games.held > 0.35 ? 1 : 0;
      if (c.beside !== besideGoal) {
        // They arrive one after the other and leave together.
        c.beside = clamp(c.beside + ((besideGoal ? 1 : -1) * dt) / (besideGoal ? 0.5 + i * 0.05 : 0.22));
        if (!world && devices.games.held <= 0) c.beside = 0;
        moving = true;
      }
      const hoverGoal = peeked === i && besideGoal ? 1 : 0;
      if (c.hover !== hoverGoal) {
        c.hover = Math.abs(hoverGoal - c.hover) < 0.01 ? hoverGoal : mix(c.hover, hoverGoal, 1 - Math.exp(-13 * dt));
        moving = true;
      }
      c.outline.material = c.beside > 0 && hoverGoal ? PICKED : QUIET;
      const insertGoal = i === inserted ? 1 : 0;
      if (c.inserted !== insertGoal) {
        c.inserted = clamp(c.inserted + ((insertGoal ? 1 : -1) * dt) / (insertGoal ? 0.5 : 0.3));
        if (insertGoal && c.inserted < 0.45 && devices.games.held > 0) c.inserted = 0.45;
        moving = true;
      }
      placeCartridge(c, i);
    });
    const ready = world !== "games" || (inserted >= 0 && cartridges[inserted].inserted >= 1);
    if (loading < 1 && ready) {
      loading = Math.min(1, loading + dt / 0.22);
      if (loading >= 1 && slides) slides.startedAt = performance.now();
      moving = true;
    }
    return moving;
  }

  // ---------- drawing a frame ----------
  let tint = "";
  const colorA = new Color();
  const colorB = new Color();
  const point = vec(0, 0, 0);
  function render() {
    renderer.setRenderTarget(null);
    renderer.clear(true, true, true);
    const held = Object.values(devices).find((d) => d.held > 0);
    const deskHidden = held && (held.arrived >= 0.995 || small());
    if (!deskHidden) renderer.render(deskScene, camera);
    if (!held) return;

    const colors = BACKGROUND[held.track];
    const at = shownPosition();
    const i = Math.min(colors.length - 1, Math.floor(at));
    backdrop.material.color.copy(colorA.set(colors[i]).lerp(colorB.set(colors[Math.min(colors.length - 1, i + 1)]), at - i));
    if (world && small()) {
      const color = `#${backdrop.material.color.getHexString()}`;
      if (color !== tint) hooks.tint?.((tint = color)); // the page shows it behind the bars of the browser
    }
    backdrop.material.opacity = backdropDots.material.opacity = small() ? 1 : clamp(held.arrived * 1.8 - 0.25);

    const height = 2 * Math.tan((view.fov / 2) * DEG) * 40;
    const width = (height * viewW()) / viewH();
    camera.getWorldDirection(forward);
    backdrop.position.copy(camera.position).addScaledVector(forward, 40);
    backdrop.quaternion.copy(camera.quaternion);
    backdrop.scale.set(width * 4, height * 4, 1);
    backdropDots.position
      .copy(backdrop.position)
      .addScaledVector(up.set(0, 1, 0).applyQuaternion(camera.quaternion), ease(caseOpen) * height * 0.22);
    backdropDots.quaternion.copy(backdrop.quaternion);
    const cover = small() ? height * 1.25 : Math.max(width, height * 1.6); // on a phone the circle stays inside the screen
    backdropDots.scale.set(cover, cover / 1.6, 1);

    renderer.render(backScene, camera);
    renderer.clearDepth();
    renderer.render(worldScene, camera);

    // Tell the page where the pointer lines should end.
    if (world && held.held > 0.9 && caseOpen < 0.02) {
      const side = held.track === "games" ? ease(standing) : 0;
      hooks.anchors?.(
        ANCHORS[held.track].map((anchor, n) => {
          point.copy(anchor);
          if (side) point.lerp(ANCHORS_STANDING[n], side);
          held.node.localToWorld(point).project(camera);
          return [((point.x + 1) / 2) * viewW(), ((1 - point.y) / 2) * viewH()];
        }),
      );
    }
  }

  function wake() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function resize() {
    renderer.setPixelRatio(world ? worldPixels : deskPixels);
    renderer.setSize(viewW(), viewH(), false);
    wake();
  }

  // ---------- pointer and touch inside a world ----------
  const ray = new Raycaster();
  const pointerAt = new Vector2();
  const hits = (object, deep = false) => ray.intersectObject(object, deep)[0];

  function whatIsAt(event) {
    pointerAt.set((event.clientX / viewW()) * 2 - 1, 1 - (event.clientY / viewH()) * 2);
    ray.setFromCamera(pointerAt, camera);
    const screen = screens[world];
    const hit = hits(screen.mesh);
    if (!hit) return null;
    const x = hit.uv.x * screen.w;
    const y = hit.uv.y * screen.h;
    return tappable.find((area) => x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h);
  }

  function pressButton() {
    if (world !== "games" || loading < 1) return;
    pressedAt = performance.now();
    slides?.next(pressedAt);
  }

  stage.addEventListener("pointermove", (event) => {
    if (bookOpen || event.pointerType === "touch") return;
    pointerGoal.set((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
    wake();
  });
  const watchSize = new ResizeObserver(resize);
  watchSize.observe(stage);
  watchSize.observe(canvas);
  addEventListener("resize", resize);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting || Boolean(world);
    if (visible) wake();
  }).observe(stage);
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    wake();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    hooks.lost?.();
  });

  resize();
  tick(performance.now());

  // Once the visitor is settled, fetch the first picture of each project so the worlds open without a wait.
  const whenIdle = window.requestIdleCallback || ((run) => setTimeout(run, 900));
  whenIdle(() =>
    loadPictures([
      ...new Set(
        Object.values(pictures).flatMap((track) =>
          Object.values(track)
            .map((list) => list[0])
            .filter(Boolean),
        ),
      ),
    ]),
  );

  let flutterTimer = 0;
  let hintTimer = 0;
  const flutter = () => {
    if (world || bookOpen || hoveredNote === content.languageNote) return;
    gust = performance.now();
    wake();
  };

  function hover(key, on) {
    if (key.startsWith("note")) {
      hoveredNote = on ? Number(key[4]) - 1 : -1;
      return wake();
    }
    if (hovered && hovered !== key) outlines[hovered]?.forEach((line) => setOutline(line, false));
    hovered = on ? key : hovered === key ? null : hovered;
    keysOutline.visible = hovered === "ux";
    outlines[key]?.forEach((line) => setOutline(line, on));
    stack(key, on);
    wake();
  }

  // ---------- what the page can ask for ----------
  return {
    hover,
    press: pressButton,

    openBook() {
      bookOpen = true;
      hover("books", false);
      startFlight();
    },
    closeBook() {
      bookOpen = false;
      startFlight();
    },

    enter(track, n = 0) {
      world = track;
      tint = "";
      position = positionGoal = n;
      lean = leanGoal = leaving = caseOpen = caseOpenGoal = hint = standing = 0;
      hoveredIcon = 0;
      target = null;
      peeked = stop = -1;
      menuOpen = false;
      visible = true;
      allOutlines(false);
      hover(track, false);
      hovered = null;
      loadPictures(picturesOf(track)).then(() => {
        for (const name of picturesOf(track)) if (videos.includes(name)) loadVideo(name, `${assets}video/${name}.mp4`, wake);
      });
      if (track === "marketing") loadPictures(["bee-emotes"]);
      if (small()) devices[track].held = 0.6; // on a phone there is no desk to fly away from
      startFlight();
      resize();
    },
    leave() {
      const d = devices[world];
      position = positionGoal = shownPosition();
      d.held = small() ? 0 : Math.min(d.held, d.arrived);
      slides?.stop();
      slides = null;
      world = null;
      stop = -1;
      leaving = caseOpen = caseOpenGoal = standing = 0;
      startFlight();
      resize();
    },
    scroll(to, pull) {
      positionGoal = to;
      leanGoal = pull;
      wake();
    },
    skipTo(n) {
      target = n;
      targetUntil = performance.now() + 2200;
      peeked = -1;
      wake();
    },
    caseStudy(open) {
      caseOpenGoal = open ? 1 : 0;
      if (open) slides?.stop();
      wake();
    },

    menu(open) {
      menuOpen = open;
      wake();
    },
    peek(i) {
      if (peeked === i) return;
      peeked = i;
      if (i >= 0) menuOpen = false;
      wake();
    },
    seats() {
      seatsFor = "";
      return cartridgeSeats();
    },

    // Returns true when the pointer is over something that can be clicked.
    point(event) {
      if (!world || caseOpenGoal) return false;
      const area = whatIsAt(event);
      const icon = area && world !== "games" ? (area.icon ?? area.go) : 0;
      if (icon !== hoveredIcon) {
        hoveredIcon = icon;
        wake();
      }
      return Boolean(area) || (world === "games" && Boolean(hits(devices.games.node, true)));
    },
    pointOut() {
      if (hoveredIcon) wake();
      hoveredIcon = 0;
    },
    // Returns the project number that was tapped, "home" for the back arrow on the phone, "menu" for START, or nothing.
    tap(event) {
      if (!world || caseOpenGoal) return null;
      const area = whatIsAt(event);
      if (area) return area.go;
      if (world !== "games") return null;
      if (hits(startButton)) return "menu";
      if (!hits(devices.games.node, true)) return null;
      if (stop === 0) return "menu";
      pressButton();
      return null;
    },

    nearNotes(on) {
      clearInterval(flutterTimer);
      if (!on) return;
      flutter();
      flutterTimer = setInterval(flutter, 4500);
    },
    showHint() {
      hint = 1;
      allOutlines(true);
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        allOutlines(false);
        if (hovered) hover(hovered, true);
      }, 2600);
      wake();
    },

    framesDrawn: () => renderer.info.render.frame,

    // Only used by tools/stills.mjs: the picture people see when the link is shared, the still picture of the desk, and where each object is in it (in %).
    tools: {
      picture(w, h) {
        lookFromHome(w, h);
        renderer.setPixelRatio(1);
        renderer.setSize(w, h, false);
        renderer.clear();
        renderer.render(deskScene, camera);
        const url = canvas.toDataURL("image/png");
        resize();
        return url;
      },
      // The three devices lifted towards you, with their names on, closer than on the real desk.
      // The link preview (LinkedIn and others): a close-up of the name plate, so it reads "Ines Rabiey, portfolio" at a glance.
      share(w, h, look = { x: 2.13, y: 0.5, closer: 0.2 }) {
        paintScreens(performance.now());
        lookFromHome(w, h, look);
        const { node: phoneNode, shadow: phoneShadow } = devices.marketing; // it would only peek in at the bottom
        phoneNode.visible = phoneShadow.visible = false;
        const lines = [...Object.values(outlines).flat(), ...Object.values(devices).map((d) => d.outline)];
        const shown = lines.map((line) => line.visible);
        lines.forEach((line) => (line.visible = false)); // a still picture has nothing to point at
        renderer.setPixelRatio(1);
        renderer.setSize(w, h, false);
        renderer.clear();
        renderer.render(deskScene, camera);
        const url = canvas.toDataURL("image/png");
        phoneNode.visible = phoneShadow.visible = true;
        lines.forEach((line, i) => (line.visible = shown[i]));
        resize();
        return url;
      },
      positions(w, h) {
        lookFromHome(w, h);
        const measure = (...objects) => {
          let [x0, y0, x1, y1] = [9, 9, -9, -9];
          for (const object of objects) {
            const b = object.isBox3 ? object : boundsOf(object);
            for (let corner = 0; corner < 8; corner++) {
              point.set(corner & 1 ? b.max.x : b.min.x, corner & 2 ? b.max.y : b.min.y, corner & 4 ? b.max.z : b.min.z).project(camera);
              x0 = Math.min(x0, point.x);
              y0 = Math.min(y0, -point.y);
              x1 = Math.max(x1, point.x);
              y1 = Math.max(y1, -point.y);
            }
          }
          return [(x0 + 1) * 50, (y0 + 1) * 50, (x1 - x0) * 50, (y1 - y0) * 50].map((v) => Number(v.toFixed(2)));
        };
        const carts = cartridges.map((c) => c.group);
        const plateArea = new Box3(vec(3.2, 0.3, -1), vec(4, 1.75, -0.45));
        const result = {
          games: measure(mesh.console, ...carts),
          ux: measure(mesh.monitor, mesh.keys),
          marketing: measure(mesh.phone),
          books: measure(mesh.books, mesh.bookme),
          letter: measure(mesh.letter),
          invite: measure(mesh.invite),
          resume: measure(mesh.picture),
          content: measure(mesh.letter, mesh.books, mesh.picture, mesh.monitor, mesh.console, ...carts, plateArea),
        };
        notes.forEach((n, i) => (result[`note${i + 1}`] = measure(n.note)));
        resize();
        return result;
      },
    },
  };

  function lookFromHome(w, h, { x = HOME.target.x, y = HOME.target.y, closer = 1 } = {}) {
    camera.fov = DESK_FOV;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, 0, w, h);
    const { elevation, target } = HOME;
    const distance = HOME.distance * closer;
    camera.position.set(x, y + distance * Math.sin(elevation), target.z + distance * Math.cos(elevation));
    camera.lookAt(x, y, target.z);
    camera.updateMatrixWorld();
  }
}
