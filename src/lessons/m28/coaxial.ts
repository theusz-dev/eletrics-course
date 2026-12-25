/**
 * Lesson 28.7: from the TV antenna on the roof to the TV input. Signal
 * levels in dBµV across 75 Ω, losses in dB. Cable attenuation follows the
 * usual k1·√f + k2·f fit of typical datasheet values (per 100 m, f in MHz);
 * thresholds of a digital TV tuner are typical, not of a given model.
 */

export interface Cable {
  id: string;
  label: string;
  impedance: number;
  k1: number;
  k2: number;
}

export const CABLES: Cable[] = [
  {
    id: 'rg6',
    label: 'RG-6 (75 Ω, o cabo de antena e de TV a cabo)',
    impedance: 75,
    k1: 0.6,
    k2: 0.004,
  },
  { id: 'rg59', label: 'RG-59 (75 Ω, mais fino)', impedance: 75, k1: 0.95, k2: 0.006 },
  { id: 'rg58', label: 'RG-58 (50 Ω, de rádio, não de TV)', impedance: 50, k1: 1.45, k2: 0.012 },
];

/** Attenuation (dB per 100 m) of a cable at f (Hz). */
export function attenuationPer100m(cable: Cable, f: number): number {
  const mhz = f / 1e6;
  return cable.k1 * Math.sqrt(mhz) + cable.k2 * mhz;
}

export const cableLoss = (cable: Cable, f: number, length: number) =>
  (attenuationPer100m(cable, f) * length) / 100;

/** Reflection coefficient, standing wave ratio and mismatch loss. */
export const reflection = (zl: number, z0: number) => (zl - z0) / (zl + z0);
export function swr(zl: number, z0: number): number {
  const g = Math.abs(reflection(zl, z0));
  return (1 + g) / (1 - g);
}
export const mismatchLossDb = (zl: number, z0: number) =>
  -10 * Math.log10(1 - reflection(zl, z0) ** 2);

/** Centre frequency (Hz) of a Brazilian UHF TV channel (14 to 51, 6 MHz each). */
export const channelFrequency = (ch: number) => (470 + 6 * (ch - 14) + 3) * 1e6;

export const PLACES = [
  { id: 'perto', label: 'Na cidade, a 5 km das torres', level: 72 },
  { id: 'medio', label: 'Bairro afastado, a 25 km', level: 56 },
  { id: 'longe', label: 'Zona rural, a 60 km', level: 43 },
] as const;

export const ANTENNAS = [
  { id: 'interna', label: 'Antena interna, perto da TV', gain: -8 },
  { id: 'yagi', label: 'Yagi de 10 elementos no telhado', gain: 8 },
  { id: 'yagi-grande', label: 'Yagi de 20 elementos no telhado', gain: 12 },
] as const;

export const SPLITTERS = [
  { n: 1, label: 'Sem divisor', loss: 0 },
  { n: 2, label: 'Divisor para 2 TVs', loss: 3.5 },
  { n: 4, label: 'Divisor para 4 TVs', loss: 7.5 },
] as const;

/** Loss of one F connector, well made or badly made (braid touching, short pin). */
export const CONNECTOR_GOOD = 0.3;
export const CONNECTOR_BAD = 3;
/** Gain of a mast amplifier (dB). */
export const AMP_GAIN = 20;

/** Typical thresholds of an ISDB-Tb tuner (dBµV). */
export const MIN_LEVEL = 35;
export const GOOD_LEVEL = 45;
export const OVERLOAD_LEVEL = 85;

export interface Installation {
  place: (typeof PLACES)[number]['id'];
  antenna: (typeof ANTENNAS)[number]['id'];
  cable: string;
  length: number;
  channel: number;
  splitter: 1 | 2 | 4;
  badConnectors: boolean;
  amplifier: boolean;
}

export interface Budget {
  steps: { label: string; db: number }[];
  level: number;
  status: 'sem-sinal' | 'instavel' | 'bom' | 'saturado';
}

export function budget(i: Installation): Budget {
  const f = channelFrequency(i.channel);
  const place = PLACES.find((p) => p.id === i.place)!;
  const antenna = ANTENNAS.find((a) => a.id === i.antenna)!;
  const cable = CABLES.find((c) => c.id === i.cable)!;
  const splitter = SPLITTERS.find((s) => s.n === i.splitter)!;
  const steps: Budget['steps'] = [
    { label: 'Sinal no local (antena de referência)', db: place.level },
    { label: antenna.label, db: antenna.gain },
  ];
  if (i.amplifier) steps.push({ label: 'Amplificador no mastro', db: AMP_GAIN });
  steps.push({
    label: `${i.length} m de ${cable.id.toUpperCase()} no canal ${i.channel}`,
    db: -cableLoss(cable, f, i.length),
  });
  steps.push({
    label: i.badConnectors ? 'Dois conectores mal feitos' : 'Dois conectores bem feitos',
    db: -2 * (i.badConnectors ? CONNECTOR_BAD : CONNECTOR_GOOD),
  });
  if (cable.impedance !== 75)
    steps.push({ label: 'Descasamento 50 Ω → 75 Ω', db: -mismatchLossDb(75, cable.impedance) });
  if (splitter.loss > 0) steps.push({ label: splitter.label, db: -splitter.loss });
  const level = steps.reduce((s, x) => s + x.db, 0);
  const status =
    level > OVERLOAD_LEVEL
      ? 'saturado'
      : level >= GOOD_LEVEL
        ? 'bom'
        : level >= MIN_LEVEL
          ? 'instavel'
          : 'sem-sinal';
  return { steps, level, status };
}
