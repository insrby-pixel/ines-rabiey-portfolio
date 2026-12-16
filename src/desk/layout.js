// Numbers that place things: where objects sit, how they tilt, what colour is behind them.
// If a 3D model changes shape, this is the first file to check.
import { Euler, Quaternion, Vector3 } from "three";

export const DEG = Math.PI / 180;
export const vec = (x, y, z) => new Vector3(x, y, z);
export const turn = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, "YXZ"));

// Same lens as the Blender camera, with a little more room above and below.
export const DESK_FOV = (2 * Math.atan((1.25 * 18) / 62 / 1.6)) / DEG;
export const WORLD_FOV = 26;
export const HOME = { target: vec(0.2, 1.3, -0.1), elevation: 15 * DEG, angle: 0, distance: (7.9 * 62) / 36 };

// The three devices. rest = where they sit on the desk, yaw = how they are turned there (degrees),
// lift = how high they rise on hover, size = width and height when you hold them up to your face.
export const DEVICES = {
  games: { rest: vec(-2.1, 0, 0.55), yaw: 12, scale: 1.2, lift: 0.62, center: vec(0, 0.1, 0), size: [1.38, 1.3], lying: true },
  marketing: { rest: vec(1.95, 0, 0.5), yaw: -24, scale: 1.2, lift: 0.72, center: vec(0, 0.06, 0), size: [0.6, 1.06], lying: true },
  ux: { rest: null, yaw: 0, scale: 1, lift: 0, center: vec(0, 1.01, 0.1), size: [2.36, 1.72], lying: false },
};

// The same on a phone. top and card are in px: what the buttons above and the card below need,
// plus room for the cartridge that sticks out of the console.
// width = part of the screen width the device may take, on the first screen and on a project.
export const PHONE = { top: 72, card: 248, cartridge: 50, width: { games: [0.86, 0.95], ux: [0.95, 1.13], marketing: [0.72, 0.8] } };

// Every project shows the device from another side: [yaw, pitch, roll]. The first one is the intro.
export const TILT = {
  games: [
    [0, 0.1, 0],
    [-0.48, 0.12, 0.05],
    [0.46, 0.16, -0.05],
    [-0.36, -0.2, 0.07],
    [0.52, 0.05, -0.03],
    [-0.24, 0.26, -0.07],
  ],
  marketing: [
    [0.12, 0.06, 0],
    [-0.3, 0.05, 0.04],
    [0.32, 0.08, -0.05],
    [-0.26, -0.1, 0.06],
    [0.3, 0.12, -0.03],
    [-0.2, 0.02, 0.05],
  ],
  ux: [
    [0, 0.03, 0],
    [-0.2, 0.05, 0],
    [0.2, 0.06, 0],
    [-0.15, -0.05, 0.01],
    [0.2, 0.02, 0],
    [-0.12, 0.08, 0],
  ],
};

// Background colour per project, same order as TILT.
export const BACKGROUND = {
  games: ["#4a3260", "#8c5f17", "#9c4d36", "#2d605e", "#6b5936", "#24392b"],
  marketing: ["#93391f", "#a3462a", "#2f625b", "#4f3768", "#2f4a2b", "#6f5a2c"],
  ux: ["#214d5a", "#85341f", "#4f3768", "#1f4855", "#835811", "#4b5a28"],
};

// Where the pointer lines touch each device: challenge, what I did, result.
export const ANCHORS = {
  games: [vec(-0.56, 0.27, -0.13), vec(0.52, 0.29, 0.36), vec(-0.5, 0.3, 0.405)],
  marketing: [vec(-0.235, 0.13, -0.2), vec(0.235, 0.13, -0.02), vec(-0.2, 0.13, 0.3)],
  ux: [vec(-1.05, 1.38, 0.1), vec(1.05, 1.23, 0.1), vec(-0.92, 0.38, 0.12)],
};
// The same three points when the console stands on its side.
export const ANCHORS_STANDING = [vec(0.3, 0.27, -0.47), vec(0.14, 0.29, 0.42), vec(-0.6, 0.25, -0.3)];

// The five cartridges on the desk: x, z and how they are turned (degrees).
export const CARTRIDGES = [
  [-3.3, 0.2, 20],
  [-3.34, 0.75, -12],
  [-2.95, 1.12, 8],
  [-1.08, 1.02, -18],
  [-0.98, 0.55, 24],
];
