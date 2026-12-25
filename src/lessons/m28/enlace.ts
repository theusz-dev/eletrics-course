/**
 * Lesson 28.8: will the link close? Free-space loss, the radio horizon with
 * the usual 4/3 Earth radius, the first Fresnel zone and a fixed extra loss
 * for what is in the way. Powers, gains and sensitivities are typical of
 * each kind of radio, not of a given model.
 */

/** Free-space path loss (dB), d in km and f in MHz. */
export const fspl = (dKm: number, fMHz: number) =>
  20 * Math.log10(dKm) + 20 * Math.log10(fMHz) + 32.44;

/** Radio horizon (km) of two antennas at h1 and h2 metres, Earth radius × 4/3. */
export const radioHorizon = (h1: number, h2: number) => 4.12 * (Math.sqrt(h1) + Math.sqrt(h2));

/** Bulge of the Earth (m) at the middle of a d km path, Earth radius × 4/3. */
export const earthBulge = (dKm: number) => ((dKm * dKm) / (8 * ((4 / 3) * 6371))) * 1000;

/** Radius (m) of the first Fresnel zone at the middle of a d km path at f MHz. */
export const fresnelRadius = (dKm: number, fMHz: number) =>
  17.32 * Math.sqrt(dKm / (4 * (fMHz / 1000)));

export const RADIOS = [
  {
    id: 'ht',
    label: 'Rádio comunicador de uso livre, 462 MHz',
    fMHz: 462.6,
    txDbm: 27, // 0,5 W
    gainDbi: 0,
    sensitivityDbm: -118,
  },
  {
    id: 'lora',
    label: 'Módulo LoRa de 915 MHz (sensor no sítio)',
    fMHz: 915,
    txDbm: 20, // 100 mW
    gainDbi: 2,
    sensitivityDbm: -130,
  },
  {
    id: 'wifi',
    label: 'Wi-Fi de 2,4 GHz entre duas casas',
    fMHz: 2437,
    txDbm: 20,
    gainDbi: 2,
    sensitivityDbm: -80,
  },
] as const;

export const OBSTACLES = [
  { id: 'livre', label: 'Campo aberto, nada no caminho', loss: 0 },
  { id: 'arvores', label: 'Algumas árvores', loss: 12 },
  { id: 'casas', label: 'Casas e muros', loss: 20 },
  { id: 'predios', label: 'Prédios de concreto', loss: 35 },
] as const;

export type RadioId = (typeof RADIOS)[number]['id'];
export type ObstacleId = (typeof OBSTACLES)[number]['id'];

export interface Link {
  radio: RadioId;
  dKm: number;
  h1: number;
  h2: number;
  obstacle: ObstacleId;
}

export interface LinkResult {
  pathLoss: number;
  received: number;
  margin: number;
  horizon: number;
  beyondHorizon: boolean;
  bulge: number;
  fresnel: number;
  /** Fresnel radius minus what the bulge eats at mid path, against the antennas' mean height. */
  clearance: number;
  ok: boolean;
}

/** Fade margin a link needs to work every day (dB). */
export const MARGIN_DB = 10;

export function link(l: Link): LinkResult {
  const r = RADIOS.find((x) => x.id === l.radio)!;
  const o = OBSTACLES.find((x) => x.id === l.obstacle)!;
  const pathLoss = fspl(l.dKm, r.fMHz) + o.loss;
  const horizon = radioHorizon(l.h1, l.h2);
  const beyondHorizon = l.dKm > horizon;
  const bulge = earthBulge(l.dKm);
  const fresnel = fresnelRadius(l.dKm, r.fMHz);
  const clearance = (l.h1 + l.h2) / 2 - bulge - 0.6 * fresnel;
  // Beyond the horizon, the Earth blocks the path: 30 dB more, a rough figure.
  const extra = beyondHorizon ? 30 : clearance < 0 ? 6 : 0;
  const received = r.txDbm + 2 * r.gainDbi - pathLoss - extra;
  const margin = received - r.sensitivityDbm;
  return {
    pathLoss: pathLoss + extra,
    received,
    margin,
    horizon,
    beyondHorizon,
    bulge,
    fresnel,
    clearance,
    ok: margin >= MARGIN_DB,
  };
}
