/**
 * RouteWise AI - Cloudinary Gallery & Image Trail Integration
 * Hosted high-resolution optimized visual assets delivered via Cloudinary CDN.
 */

export const GALLERY_IMAGES = [
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558121/puri.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558134/pulak-bhagawati-GdlEMsUsOy0-unsplash.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558150/Group_of_People.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558158/Building_on_Water.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558162/Stone_Arch.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558164/aditya-chandegara-K3cI9zl79Bg-unsplash.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558167/Temple.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558169/Person_in_Doorway.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558169/Building_and_Crowd.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558172/kaarthy-madhan-MvXeYx6rzKg-unsplash.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558174/raimond-klavins-LvqHz1teles-unsplash.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558179/Hills_and_Trees.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558181/karthik-chandran-4e0PvfHClnI-unsplash.jpg",
  "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793558193/Building_with_Flag.jpg",
];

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
