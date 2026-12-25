/**
 * Lesson 30.6: Wi-Fi signal around a one-floor house (12 m × 9 m). Received
 * power in dBm = transmit power (20 dBm, typical home router) − free-space
 * loss at 1 m (40 dB at 2,4 GHz, 46 dB at 5 GHz) − 30·log10(distance) −
 * the loss of each wall crossed. Wall losses are typical values; real ones
 * change with the brick, the tiles and the wiring inside. Furniture,
 * people and reflections are left out, so the numbers are a first guess,
 * not a site survey.
 */

export type Band = '2.4' | '5';
export type Wall = 'tijolo' | 'azulejo';

export const TX_DBM = 20;
/** Indoor path-loss exponent: 2 in free space, about 3 inside a house. */
export const EXPONENT = 3;
export const LOSS_1M: Record<Band, number> = { '2.4': 40, '5': 46.4 };
export const WALL_LOSS: Record<Wall, Record<Band, number>> = {
  tijolo: { '2.4': 6, '5': 10 },
  azulejo: { '2.4': 10, '5': 16 },
};

export interface Room {
  id: string;
  label: string;
  /** x0, y0, x1, y1 in metres. */
  box: [number, number, number, number];
}

export const ROOMS: Room[] = [
  { id: 'sala', label: 'Sala', box: [0, 0, 6, 5] },
  { id: 'cozinha', label: 'Cozinha', box: [6, 0, 12, 4] },
  { id: 'corredor', label: 'Corredor', box: [6, 4, 12, 5] },
  { id: 'quarto1', label: 'Quarto 1', box: [0, 5, 5, 9] },
  { id: 'banheiro', label: 'Banheiro', box: [5, 5, 7, 9] },
  { id: 'quarto2', label: 'Quarto 2', box: [7, 5, 12, 9] },
];

export const WALLS: { a: [number, number]; b: [number, number]; kind: Wall }[] = [
  { a: [6, 0], b: [6, 4], kind: 'tijolo' },
  { a: [6, 4], b: [12, 4], kind: 'tijolo' },
  { a: [0, 5], b: [5, 5], kind: 'tijolo' },
  { a: [5, 5], b: [7, 5], kind: 'azulejo' },
  { a: [7, 5], b: [12, 5], kind: 'tijolo' },
  { a: [5, 5], b: [5, 9], kind: 'azulejo' },
  { a: [7, 5], b: [7, 9], kind: 'azulejo' },
];

export const ROUTER_SPOTS: Record<string, { label: string; at: [number, number] }> = {
  canto: { label: 'Canto da sala, onde chega a fibra', at: [0.6, 0.6] },
  centro: { label: 'Corredor, no centro da casa', at: [6.4, 4.5] },
};

export const MESH_SPOTS: Record<string, { label: string; at: [number, number] } | null> = {
  nenhum: null,
  sala: { label: 'Sala, perto da porta do quarto 1', at: [3, 4.5] },
  corredor: { label: 'Corredor', at: [9, 4.5] },
  quarto2: { label: 'Quarto 2', at: [9.5, 7] },
};

/** A mesh node needs at least this from the router to relay (dBm). */
export const MESH_MIN = -70;

function crosses(
  p: [number, number],
  q: [number, number],
  a: [number, number],
  b: [number, number],
) {
  const d = (x: [number, number], y: [number, number], z: [number, number]) =>
    (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]);
  const d1 = d(a, b, p);
  const d2 = d(a, b, q);
  const d3 = d(p, q, a);
  const d4 = d(p, q, b);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Received power (dBm) at `to` from an access point at `from`. */
export function rssi(from: [number, number], to: [number, number], band: Band): number {
  const dist = Math.max(1, Math.hypot(to[0] - from[0], to[1] - from[1]));
  let loss = LOSS_1M[band] + 10 * EXPONENT * Math.log10(dist);
  for (const w of WALLS) if (crosses(from, to, w.a, w.b)) loss += WALL_LOSS[w.kind][band];
  return TX_DBM - loss;
}

export function center(r: Room): [number, number] {
  return [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2];
}

export type Quality = 'otimo' | 'bom' | 'fraco' | 'ruim' | 'sem';

export const QUALITY: Record<Quality, { label: string; color: string }> = {
  otimo: { label: 'Ótimo', color: '#1f9d55' },
  bom: { label: 'Bom', color: '#7cc24a' },
  fraco: { label: 'Fraco', color: '#e6b422' },
  ruim: { label: 'Ruim', color: '#e0702b' },
  sem: { label: 'Sem conexão', color: '#c0392b' },
};

export function quality(dbm: number): Quality {
  if (dbm >= -55) return 'otimo';
  if (dbm >= -67) return 'bom';
  if (dbm >= -75) return 'fraco';
  if (dbm >= -82) return 'ruim';
  return 'sem';
}

/** Typical real throughput (Mb/s) of a phone at this signal. */
export function throughput(dbm: number, band: Band): number {
  const steps: Record<Band, number[]> = { '2.4': [100, 60, 25, 6, 0], '5': [500, 250, 80, 15, 0] };
  const i = ['otimo', 'bom', 'fraco', 'ruim', 'sem'].indexOf(quality(dbm));
  return steps[band][i]!;
}

export interface Coverage {
  room: Room;
  dbm: number;
  /** Who serves the room. */
  from: 'roteador' | 'mesh';
}

export function coverage(
  router: string,
  band: Band,
  mesh: string,
): {
  rooms: Coverage[];
  meshLink: number | null;
} {
  const r = ROUTER_SPOTS[router]!.at;
  const m = MESH_SPOTS[mesh];
  const meshLink = m ? rssi(r, m.at, band) : null;
  const meshOn = m && meshLink !== null && meshLink >= MESH_MIN;
  const rooms = ROOMS.map((room) => {
    const c = center(room);
    const direct = rssi(r, c, band);
    const viaMesh = meshOn ? rssi(m.at, c, band) : -Infinity;
    return viaMesh > direct
      ? { room, dbm: viaMesh, from: 'mesh' as const }
      : { room, dbm: direct, from: 'roteador' as const };
  });
  return { rooms, meshLink };
}
