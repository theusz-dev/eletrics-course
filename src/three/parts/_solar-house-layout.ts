/**
 * Layout of the house with solar panels (`scene-solar-house`), in
 * millimetres, and the shadow that its water tank throws on the panels. Pure,
 * so the lesson computes the shadow with the same numbers the scene draws.
 *
 * The roof has two slopes with the ridge along X; the panels lie on the front
 * one (+Z), two rows in portrait.
 */
import type { Vec3 } from '../types';

const RAD = Math.PI / 180;

export const HOUSE = {
  /** Walls: length along X, depth along Z, height at the eaves. */
  length: 8600,
  depth: 6600,
  eaves: 2700,
  /** Roof beyond the walls. */
  overhang: 480,
};

/** A 60-cell module in portrait: width along X, length down the slope. */
export const PANEL = { width: 992, length: 1650, gap: 22, height: 35 };
/** Top of the panels above the plane of the tiles; first row below the ridge. */
export const PANEL_LIFT = 130;
const FIELD_TOP = 330;
/** Cells across the width and down the length; two columns make one bypass group. */
const CELL_COLS = 6;
const CELL_ROWS = 10;
export const GROUPS = 3;

/** Masonry tower through the roof, with the water tank on it. */
export const TANK = { x: 2050, z: 1250, tower: 1180, radius: 640, height: 900, above: 420 };

export const ridgeHeight = (tilt: number) =>
  HOUSE.eaves + (HOUSE.depth / 2) * Math.tan(tilt * RAD) + 60;
export const slopeLength = (tilt: number) =>
  (HOUSE.depth / 2 + HOUSE.overhang) / Math.cos(tilt * RAD);
/** The top of the tower, where the tank stands. */
export const towerTop = (tilt: number) => ridgeHeight(tilt) + TANK.above;

/** X of the middle of the panel field: the tank takes the right side of the roof. */
export const fieldCentre = (tank: boolean) => (tank ? -760 : 0);

/** Centre of panel `i` on the slope: across (X) and down from the ridge. The top row comes first. */
export function panelSpot(i: number, count: number, tank: boolean): { x: number; down: number } {
  const cols = Math.ceil(count / 2);
  const row = Math.floor(i / cols);
  const col = i % cols;
  return {
    x: fieldCentre(tank) + (col - (cols - 1) / 2) * (PANEL.width + PANEL.gap),
    down: FIELD_TOP + PANEL.length / 2 + row * (PANEL.length + PANEL.gap),
  };
}

/** A point of the front slope, `lift` above the tiles, in the house's frame. */
export function onSlope(x: number, down: number, lift: number, tilt: number): Vec3 {
  const s = Math.sin(tilt * RAD);
  const c = Math.cos(tilt * RAD);
  return [x, ridgeHeight(tilt) - down * s + lift * c, down * c + lift * s];
}

/** The ray from `p` towards the sun meets the tank or its tower. */
function hidden(p: Vec3, sun: Vec3, tilt: number): boolean {
  const base = towerTop(tilt);
  const px = p[0] - TANK.x;
  const pz = p[2] - TANK.z;
  const [sx, sy, sz] = sun;
  // Tank: a vertical cylinder.
  const a = sx * sx + sz * sz;
  const b = px * sx + pz * sz;
  const c = px * px + pz * pz - TANK.radius ** 2;
  const disc = b * b - a * c;
  if (disc > 0 && a > 1e-9) {
    const from = Math.max(0, (-b - Math.sqrt(disc)) / a);
    const to = (-b + Math.sqrt(disc)) / a;
    if (to > from) {
      const y0 = p[1] + from * sy;
      const y1 = p[1] + to * sy;
      if (Math.max(y0, y1) > base && Math.min(y0, y1) < base + TANK.height) return true;
    }
  }
  // Tower: a box from the roof up to the tank.
  let near = 0;
  let far = Infinity;
  const slabs: [number, number, number, number][] = [
    [px, sx, -TANK.tower / 2, TANK.tower / 2],
    [p[1], sy, 0, base],
    [pz, sz, -TANK.tower / 2, TANK.tower / 2],
  ];
  for (const [o, d, lo, hi] of slabs) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return false;
      continue;
    }
    const t0 = (lo - o) / d;
    const t1 = (hi - o) / d;
    near = Math.max(near, Math.min(t0, t1));
    far = Math.min(far, Math.max(t0, t1));
  }
  return far > near;
}

export interface PanelShadow {
  /** Covered fraction of the worst cell of each bypass group. */
  groups: number[];
  /** Fraction of the panel's area in the shadow. */
  area: number;
}

const SAMPLES = 3;

/** Shadow of the tank on each panel, with the sun in the direction `sun` (house frame). */
export function tankShadow(count: number, tilt: number, sun: Vec3): PanelShadow[] {
  return Array.from({ length: count }, (_, i) => {
    const spot = panelSpot(i, count, true);
    const groups = Array.from({ length: GROUPS }, () => 0);
    let covered = 0;
    if (sun[1] <= 0) return { groups, area: 0 };
    for (let col = 0; col < CELL_COLS; col++)
      for (let row = 0; row < CELL_ROWS; row++) {
        let hit = 0;
        for (let k = 0; k < SAMPLES * SAMPLES; k++) {
          const u = (col + ((k % SAMPLES) + 0.5) / SAMPLES) / CELL_COLS - 0.5;
          const v = (row + (Math.floor(k / SAMPLES) + 0.5) / SAMPLES) / CELL_ROWS - 0.5;
          const p = onSlope(
            spot.x + u * PANEL.width,
            spot.down + v * PANEL.length,
            PANEL_LIFT,
            tilt,
          );
          if (hidden(p, sun, tilt)) hit++;
        }
        const fraction = hit / SAMPLES ** 2;
        covered += fraction;
        const g = Math.floor((col * GROUPS) / CELL_COLS);
        groups[g] = Math.max(groups[g]!, fraction);
      }
    return { groups, area: covered / (CELL_COLS * CELL_ROWS) };
  });
}
