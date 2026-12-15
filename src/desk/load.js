// Loading: the 3D model, its baked light, the pictures and the gameplay videos.
import { BufferAttribute, BufferGeometry, Group, Mesh, TextureLoader } from "three";
import { MEDIA } from "./screens/draw.js";

// The model is one small JSON file (about 0.6 MB) exported from Blender.
// Positions are stored as 16-bit numbers inside each object's bounding box, which is a lot
// lighter than full precision and looks the same from here.
export async function loadModel(url) {
  const file = await (await fetch(url)).json();
  const bytes = Uint8Array.from(atob(file.bin), (c) => c.charCodeAt(0)).buffer;
  const root = new Group();
  for (const part of file.parts) {
    const packed = new Uint16Array(bytes, part.p, part.c * 3);
    const positions = new Float32Array(part.c * 3);
    for (let i = 0; i < positions.length; i++) positions[i] = part.lo[i % 3] + packed[i] * part.k[i % 3];

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(new Int8Array(bytes, part.m, part.c * 3), 3, true));
    geometry.setAttribute("uv", new BufferAttribute(new Uint16Array(bytes, part.u, part.c * 2), 2, true));
    geometry.setIndex(new BufferAttribute(new Uint16Array(bytes, part.x, part.i), 1));

    const mesh = new Mesh(geometry);
    mesh.name = part.n;
    mesh.position.fromArray(part.t);
    mesh.quaternion.fromArray(part.q);
    mesh.scale.fromArray(part.s);
    root.add(mesh);
  }
  return root;
}

const textures = new TextureLoader();
export const loadTexture = (url) => textures.loadAsync(url);

// A missing picture should never break the desk, so errors are swallowed and the screen draws something simpler.
export async function loadImage(name, url) {
  if (MEDIA[name]) return;
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    MEDIA[name] ??= image;
  } catch {
    /* keep going without it */
  }
}

// Videos are muted and inline, otherwise browsers refuse to start them on their own.
// The still picture stays in place until the first frame is ready.
const asked = new Set();
export function loadVideo(name, url, onReady) {
  if (asked.has(name)) return;
  asked.add(name);
  const video = document.createElement("video");
  Object.assign(video, { muted: true, playsInline: true, preload: "auto", src: url });
  video.addEventListener(
    "loadeddata",
    () => {
      MEDIA[name] = video;
      onReady();
    },
    { once: true },
  );
}

export const loadFonts = () =>
  Promise.all(["400 40px Marcellus", "400 30px Geist", "600 30px Geist"].map((font) => document.fonts.load(font).catch(() => 0)));
