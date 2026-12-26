/**
 * Lesson 34.1: pixel density of real screens and the distance at which the
 * eye stops seeing the pixels. A normal eye resolves about one minute of arc
 * (1/60 of a degree); past the distance where one pixel spans less than that,
 * the grid disappears. Sizes are typical of each kind of screen.
 */

export interface Screen {
  id: string;
  label: string;
  /** Diagonal in inches. */
  diagonal: number;
  width: number;
  height: number;
}

export const SCREENS: Screen[] = [
  { id: 'celular', label: 'Celular de 6,1"', diagonal: 6.1, width: 2532, height: 1170 },
  { id: 'notebook', label: 'Notebook de 15,6" Full HD', diagonal: 15.6, width: 1920, height: 1080 },
  { id: 'monitor', label: 'Monitor de 27" QHD', diagonal: 27, width: 2560, height: 1440 },
  { id: 'tv-fhd', label: 'TV de 55" Full HD', diagonal: 55, width: 1920, height: 1080 },
  { id: 'tv-4k', label: 'TV de 55" 4K', diagonal: 55, width: 3840, height: 2160 },
];

export const findScreen = (id: string) => SCREENS.find((s) => s.id === id)!;

/** Pixels per inch along the diagonal. */
export const ppi = (s: Screen) => Math.hypot(s.width, s.height) / s.diagonal;

/** Distance between neighbouring pixels (mm). */
export const pitchMm = (s: Screen) => 25.4 / ppi(s);

/** One minute of arc, in radians. */
export const ARC_MINUTE = Math.PI / (180 * 60);

/** Distance (m) beyond which one pixel spans less than one minute of arc. */
export const blendDistance = (s: Screen) => pitchMm(s) / Math.tan(ARC_MINUTE) / 1000;

/** Each pixel has a red, a green and a blue subpixel. */
export const subpixels = (s: Screen) => s.width * s.height * 3;

/** CSS colour from the three subpixel levels (0 to 1, fraction of light). */
export function mix(r: number, g: number, b: number): string {
  // Levels are light; the screen stores them gamma-encoded (about 1/2,2).
  const enc = (v: number) => Math.round(255 * Math.pow(Math.min(Math.max(v, 0), 1), 1 / 2.2));
  return `rgb(${enc(r)} ${enc(g)} ${enc(b)})`;
}
