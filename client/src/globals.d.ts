/// <reference types="vite/client" />

/** true solo nella demo online (`npm run build:demo`): niente server, i dati restano nel browser. */
declare const __NINA_DEMO__: boolean;
declare module "*.css";
declare module "*.png" {
  const src: string;
  export default src;
}
declare module "*.webp" {
  const src: string;
  export default src;
}
declare module "*.jpg" {
  const src: string;
  export default src;
}
declare module "*.zip" {
  const src: string;
  export default src;
}
declare module "*.wav" {
  const src: string;
  export default src;
}
declare module "*?raw" {
  const content: string;
  export default content;
}
