/**
 * RouteWise AI - Pixelated Image Trail Image Integration
 * Self-contained SVG vector patterns with zero binary asset dependencies.
 */

const BASE = import.meta.env.BASE_URL || "/";
const cleanBase = BASE.endsWith("/") ? BASE : `${BASE}/`;

export const GALLERY_IMAGE_FILENAMES = [
  "dilip-poddar-a4KEI6SYy10-unsplash.png",
  "aditya-chandegara-K3cI9zl79Bg-unsplash.png",
  "aravind-shivkumar-jDMCUnvD5lY-unsplash.png",
  "pulak-bhagawati-GdlEMsUsOy0-unsplash.png",
  "brijender-dua-92yiFNTQ66k-unsplash.png",
  "jannes-jacobs-NfsB3jPVlcM-unsplash.png",
  "kaarthy-madhan-MvXeYx6rzKg-unsplash.png",
  "sylwia-bartyzel-eU4pipU_8HA-unsplash.png",
  "martijn-vonk-NWhgsmKSjJ0-unsplash.png",
  "raimond-klavins-LvqHz1teles-unsplash.png",
  "karthik-chandran-4e0PvfHClnI-unsplash.png",
  "giuliano-gabella-D93E_uNgaL8-unsplash.png",
  "shubham-sharan-Rwtxp23mn3o-unsplash.png",
  "vivek-kumar-JS_ohjocm00-unsplash.png",
];

export const GALLERY_IMAGES = GALLERY_IMAGE_FILENAMES.map(
  (filename) => `${cleanBase}gallery/${filename}`
);

const TRANSIT_SVG_DATA = [
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' fill='%230f172a'/%3E%3Ccircle cx='120' cy='120' r='80' stroke='%2338bdf8' stroke-width='2' fill='none' stroke-dasharray='6 6'/%3E%3Ccircle cx='120' cy='120' r='40' stroke='%236366f1' stroke-width='3' fill='none'/%3E%3Cpath d='M40 120h160M120 40v160' stroke='%23334155' stroke-width='1.5'/%3E%3Cpolygon points='120,60 135,110 120,100 105,110' fill='%2338bdf8'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' fill='%231e1b4b'/%3E%3Cpath d='M20 180 Q120 40 220 180' stroke='%23818cf8' stroke-width='3' fill='none'/%3E%3Cpath d='M30 200 Q120 80 210 200' stroke='%2338bdf8' stroke-width='2' fill='none' stroke-dasharray='4 4'/%3E%3Ccircle cx='120' cy='90' r='8' fill='%23ffffff'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' fill='%2309090b'/%3E%3Cline x1='0' y1='0' x2='240' y2='240' stroke='%2327272a' stroke-width='4'/%3E%3Cline x1='240' y1='0' x2='0' y2='240' stroke='%2327272a' stroke-width='4'/%3E%3Crect x='60' y='60' width='120' height='120' rx='24' fill='none' stroke='%23e4e4e7' stroke-width='2'/%3E%3Ccircle cx='120' cy='120' r='12' fill='%23a1a1aa'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Crect width='240' height='240' fill='%23022c22'/%3E%3Ccircle cx='120' cy='120' r='90' stroke='%23059669' stroke-width='1.5' fill='none'/%3E%3Ccircle cx='120' cy='120' r='60' stroke='%2310b981' stroke-width='2' fill='none' stroke-dasharray='8 4'/%3E%3Ccircle cx='120' cy='120' r='30' stroke='%2334d399' stroke-width='2.5' fill='none'/%3E%3Ccircle cx='120' cy='6' fill='%236ee7b7'/%3E%3C/svg%3E",
];

export const TRAIL_IMAGES = GALLERY_IMAGES.length > 0 ? GALLERY_IMAGES : TRANSIT_SVG_DATA;
export { TRANSIT_SVG_DATA };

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
