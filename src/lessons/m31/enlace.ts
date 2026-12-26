/**
 * Lesson 31.5: will the satellite's downlink close? The usual budget in
 * decibels: transmitter, antennas, free-space loss over the slant range, 3 dB
 * of polarisation, pointing and atmosphere, and the noise of a receiver with
 * a typical 500 K system temperature. The link works when the energy per bit
 * over the noise density (Eb/N0) passes 10 dB, typical of simple modulations
 * with light coding. All figures are typical, not of a given satellite.
 */
import { slantRange } from './orbita';

/** Boltzmann's constant in dBm/(K·Hz): 10·log10(1,38e-23 W/K) + 30. */
export const BOLTZMANN_DBM = -198.6;
export const SYSTEM_TEMPERATURE_K = 500;
export const REQUIRED_EBN0_DB = 10;
export const EXTRA_LOSS_DB = 3;

export const fspl = (dKm: number, fMHz: number) =>
  20 * Math.log10(dKm) + 20 * Math.log10(fMHz) + 32.44;

export const dbm = (watts: number) => 10 * Math.log10(watts * 1000);

/** Gain (dBi) of a dish of a given diameter at a frequency, 55 % efficiency. */
export const dishGain = (diameterM: number, fMHz: number) => {
  const lambda = 299.792458 / fMHz;
  return 10 * Math.log10(0.55 * ((Math.PI * diameterM) / lambda) ** 2);
};

export const BANDS = [
  { id: 'uhf', label: 'UHF, 437 MHz (radioamador)', fMHz: 437 },
  { id: 's', label: 'Banda S, 2,2 GHz', fMHz: 2200 },
  { id: 'x', label: 'Banda X, 8,2 GHz', fMHz: 8200 },
] as const;

export const SAT_ANTENNAS = [
  { id: 'dipolo', label: 'Dipolo de fita métrica (0 dBi)', gainDbi: 0 },
  { id: 'patch', label: 'Antena de placa (patch, 7 dBi)', gainDbi: 7 },
] as const;

export const STATIONS = [
  { id: 'vertical', label: 'Antena vertical simples', dish: 0, gainDbi: 0 },
  { id: 'yagi', label: 'Yagi cruzada apontada (13 dBi)', dish: 0, gainDbi: 13 },
  { id: 'parabolica', label: 'Parabólica de 3 m apontada', dish: 3, gainDbi: 0 },
] as const;

export const RATES = [1200, 9600, 100e3, 1e6, 10e6] as const;

export type BandId = (typeof BANDS)[number]['id'];
export type SatAntennaId = (typeof SAT_ANTENNAS)[number]['id'];
export type StationId = (typeof STATIONS)[number]['id'];

export interface Downlink {
  band: BandId;
  satAntenna: SatAntennaId;
  station: StationId;
  txW: number;
  hKm: number;
  elevationDeg: number;
  rateBps: number;
}

export interface DownlinkResult {
  rangeKm: number;
  pathLoss: number;
  stationGain: number;
  received: number;
  noiseDensity: number;
  ebn0: number;
  margin: number;
  ok: boolean;
}

export function stationGain(station: StationId, fMHz: number): number {
  const s = STATIONS.find((x) => x.id === station)!;
  return s.dish ? dishGain(s.dish, fMHz) : s.gainDbi;
}

export function downlink(l: Downlink): DownlinkResult {
  const f = BANDS.find((b) => b.id === l.band)!.fMHz;
  const gt = SAT_ANTENNAS.find((a) => a.id === l.satAntenna)!.gainDbi;
  const gr = stationGain(l.station, f);
  const rangeKm = slantRange(l.hKm, l.elevationDeg);
  const pathLoss = fspl(rangeKm, f);
  const received = dbm(l.txW) + gt + gr - pathLoss - EXTRA_LOSS_DB;
  const noiseDensity = BOLTZMANN_DBM + 10 * Math.log10(SYSTEM_TEMPERATURE_K);
  const ebn0 = received - noiseDensity - 10 * Math.log10(l.rateBps);
  const margin = ebn0 - REQUIRED_EBN0_DB;
  return {
    rangeKm,
    pathLoss,
    stationGain: gr,
    received,
    noiseDensity,
    ebn0,
    margin,
    ok: margin >= 3,
  };
}
