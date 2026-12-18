/**
 * RouteWise AI - Local Bundled Gallery & Image Trail Integration
 * Optimized WebP visual assets bundled locally for offline-first desktop rendering.
 */

const BASE = import.meta.env.BASE_URL || "/";
const cleanBase = BASE.endsWith("/") ? BASE : `${BASE}/`;

export const GALLERY_IMAGE_METADATA = [
  { filename: "dilip-poddar-a4KEI6SYy10-unsplash.webp", width: 960, height: 640 },
  { filename: "pulak-bhagawati-GdlEMsUsOy0-unsplash.webp", width: 960, height: 720 },
  { filename: "jannes-jacobs-NfsB3jPVlcM-unsplash.webp", width: 640, height: 960 },
  { filename: "brijender-dua-92yiFNTQ66k-unsplash.webp", width: 640, height: 960 },
  { filename: "shubham-sharan-Rwtxp23mn3o-unsplash.webp", width: 540, height: 960 },
  { filename: "aditya-chandegara-K3cI9zl79Bg-unsplash.webp", width: 960, height: 721 },
  { filename: "aravind-shivkumar-jDMCUnvD5lY-unsplash.webp", width: 960, height: 660 },
  { filename: "sylwia-bartyzel-eU4pipU_8HA-unsplash.webp", width: 960, height: 636 },
  { filename: "giuliano-gabella-D93E_uNgaL8-unsplash.webp", width: 768, height: 960 },
  { filename: "kaarthy-madhan-MvXeYx6rzKg-unsplash.webp", width: 720, height: 960 },
  { filename: "raimond-klavins-LvqHz1teles-unsplash.webp", width: 960, height: 640 },
  { filename: "vivek-kumar-JS_ohjocm00-unsplash.webp", width: 960, height: 640 },
  { filename: "karthik-chandran-4e0PvfHClnI-unsplash.webp", width: 641, height: 960 },
  { filename: "martijn-vonk-NWhgsmKSjJ0-unsplash.webp", width: 960, height: 640 },
];

export const GALLERY_IMAGES = GALLERY_IMAGE_METADATA.map(
  ({ filename }) => `${cleanBase}gallery/${filename}`
);

export const GALLERY_IMAGE_DIMENSIONS = Object.fromEntries(
  GALLERY_IMAGE_METADATA.flatMap(({ filename, width, height }) => [
    [`${cleanBase}gallery/${filename}`, { width, height }],
    [`/gallery/${filename}`, { width, height }],
    [`gallery/${filename}`, { width, height }],
    [filename, { width, height }],
  ])
);

export const TRAIL_IMAGES = GALLERY_IMAGES;

export const TRAIL_CONFIG = {
  slices: 5,
  spawnThreshold: 30,
  smoothing: 0.32,
  imageSize: 240,
  config: {
    imageLifespan: 1500,
    inDuration: 280,
    outDuration: 620,
    staggerIn: 12,
    staggerOut: 9,
    slideDuration: 1300,
  },
};

export default TRAIL_IMAGES;
