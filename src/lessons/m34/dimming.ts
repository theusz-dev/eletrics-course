/**
 * Lesson 34.5: local dimming. The image is a grid of 64 × 36 cells, each
 * with the light it should show (0 to 1). The backlight is split into zones;
 * each zone shines as much as its brightest cell asks, plus a little light
 * spilled from the neighbours. The liquid crystal then lets through only
 * what each cell needs, but never less than 1/1.000 of the backlight behind
 * it (a typical native contrast of 1.000:1). The zone counts and the
 * contrast are typical; the scenes are drawn for the lesson.
 */

export const COLS = 64;
export const ROWS = 36;
/** Native contrast of the liquid crystal panel. */
export const NATIVE_CONTRAST = 1000;
/** Fraction of each neighbour zone's light that leaks into a zone. */
export const SPILL = 0.04;
/** A cell is "dark" when it should show less than this. */
export const DARK = 0.02;
/** Contrast is reported up to this; past it the black is as dark as the room allows. */
export const MAX_CONTRAST = 1e6;

export interface Zoning {
  id: string;
  label: string;
  cols: number;
  rows: number;
  /** false: the whole backlight stays at full brightness. */
  dims: boolean;
}

export const ZONINGS: Zoning[] = [
  { id: 'sem', label: 'Sem escurecimento', cols: 1, rows: 1, dims: false },
  { id: 'borda', label: '8 zonas (LEDs na borda)', cols: 8, rows: 1, dims: true },
  { id: 'direto', label: '32 zonas (LEDs atrás)', cols: 8, rows: 4, dims: true },
  { id: 'mini', label: '576 zonas (mini-LED)', cols: 32, rows: 18, dims: true },
];

export interface Scene {
  id: string;
  label: string;
}

export const SCENES: Scene[] = [
  { id: 'lua', label: 'Lua no céu escuro' },
  { id: 'legenda', label: 'Filme escuro com legenda' },
  { id: 'dia', label: 'Cena de dia' },
];

/** Light the image asks for at each cell, row by row. */
export function sceneImage(id: string): number[] {
  const img = new Array<number>(COLS * ROWS).fill(0);
  const set = (c: number, r: number, v: number) => {
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) img[r * COLS + c] = v;
  };
  if (id === 'lua') {
    // Black sky, a full moon, a few stars and a dim ground line.
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) if (Math.hypot(c - 46, r - 10) < 4.2) set(c, r, 1);
    for (const [c, r] of [
      [8, 5],
      [17, 13],
      [27, 4],
      [12, 24],
      [58, 27],
      [36, 20],
    ] as const)
      set(c, r, 0.7);
    for (let c = 0; c < COLS; c++) for (let r = 32; r < ROWS; r++) set(c, r, 0.04);
  } else if (id === 'legenda') {
    // A dim night scene between black bars, with a white subtitle on the bottom bar.
    for (let r = 5; r < 28; r++)
      for (let c = 0; c < COLS; c++) set(c, r, 0.03 + 0.05 * Math.sin((c + r) / 7) ** 2);
    for (let c = 18; c < 46; c++)
      for (let r = 30; r < 33; r++) if ((c * 7 + r) % 3 !== 0) set(c, r, 1);
  } else {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        set(c, r, r < 20 ? 0.75 + 0.2 * (1 - r / 20) : 0.35 + 0.15 * Math.sin(c / 5) ** 2);
  }
  return img;
}

export interface DimmingResult {
  /** Light of each zone, 0 to 1, row by row. */
  zones: number[];
  /** Light that reaches the viewer from each cell. */
  shown: number[];
  /** Brightest light shown over the average light of the dark cells (NaN with no dark cells). */
  contrast: number;
  /** Fraction of the dark cells that sit in front of a lit zone (halo). */
  halo: number;
  /** Average backlight, relative to the full backlight. */
  power: number;
}

export function dim(image: number[], z: Zoning): DimmingResult {
  const zw = COLS / z.cols;
  const zh = ROWS / z.rows;
  const own = new Array<number>(z.cols * z.rows).fill(z.dims ? 0 : 1);
  if (z.dims)
    image.forEach((v, i) => {
      const k = Math.floor(Math.floor(i / COLS) / zh) * z.cols + Math.floor((i % COLS) / zw);
      own[k] = Math.max(own[k]!, v);
    });
  const zones = own.map((v, k) => {
    if (!z.dims) return 1;
    const zc = k % z.cols;
    const zr = Math.floor(k / z.cols);
    let spill = 0;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const c = zc + dc;
      const r = zr + dr;
      if (c >= 0 && c < z.cols && r >= 0 && r < z.rows) spill += own[r * z.cols + c]!;
    }
    return Math.min(1, v + SPILL * spill);
  });
  const backlightAt = (i: number) =>
    zones[Math.floor(Math.floor(i / COLS) / zh) * z.cols + Math.floor((i % COLS) / zw)]!;
  const shown = image.map((v, i) => {
    const b = backlightAt(i);
    return Math.max(Math.min(v, b), b / NATIVE_CONTRAST);
  });
  let darkSum = 0;
  let dark = 0;
  let halo = 0;
  image.forEach((v, i) => {
    if (v >= DARK) return;
    dark++;
    darkSum += shown[i]!;
    if (backlightAt(i) > 0.2) halo++;
  });
  const peak = Math.max(...shown);
  const darkMean = dark ? darkSum / dark : 0;
  return {
    zones,
    shown,
    contrast: dark === 0 ? NaN : peak / Math.max(darkMean, peak / MAX_CONTRAST),
    halo: dark ? halo / dark : 0,
    power: zones.reduce((a, b) => a + b, 0) / zones.length,
  };
}
