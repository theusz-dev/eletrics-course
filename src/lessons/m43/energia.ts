/**
 * Lesson 43.8: the energy budget of a battery Wi-Fi sensor with deep sleep.
 * Typical ESP32-class figures; the datasheet and a current measurement of
 * your own board are the real ones.
 */

export type Board = 'dev' | 'propria';
export type Battery = 'aa' | '18650' | 'cr2032';

export const BOARDS: Record<Board, { name: string; sleepUa: number }> = {
  dev: {
    name: 'Placa de desenvolvimento (regulador comum e conversor USB sempre ligados)',
    sleepUa: 6000,
  },
  propria: {
    name: 'Placa própria (regulador de baixa corrente quiescente, sensor desligado)',
    sleepUa: 12,
  },
};

export const BATTERIES: Record<Battery, { name: string; mah: number; peakOk: boolean }> = {
  aa: { name: 'Duas pilhas AA de lítio (3.000 mAh)', mah: 3000, peakOk: true },
  '18650': { name: 'Uma célula 18650 de íon-lítio (2.600 mAh)', mah: 2600, peakOk: true },
  cr2032: { name: 'Uma bateria de moeda CR2032 (220 mAh)', mah: 220, peakOk: false },
};

export const USABLE = 0.8;

export interface EnergyPlan {
  board: Board;
  battery: Battery;
  intervalS: number;
  /** Readings per upload (the rest wait in RTC memory). */
  batch: number;
  fastConnect: boolean; // static IP, saved channel and BSSID
  tlsResume: boolean; // TLS session resumption
}

export interface EnergyPhase {
  name: string;
  ms: number;
  ma: number;
  /** Charge per reading period, in µC (µA·s). */
  perPeriodUc: number;
}

export function phases(p: EnergyPlan): EnergyPhase[] {
  const rows: [string, number, number, number][] = [
    ['Acordar, iniciar e ler o sensor', 150, 40, 1],
    ['Conectar ao Wi-Fi', p.fastConnect ? 800 : 3000, 110, p.batch],
    ['TLS e conexão MQTT', p.tlsResume ? 400 : 1500, 90, p.batch],
    ['Publicar e esperar a confirmação', 100 + 20 * p.batch, 110, p.batch],
  ];
  return rows.map(([name, ms, ma, every]) => ({
    name,
    ms,
    ma,
    perPeriodUc: ((ms / 1000) * ma * 1000) / every,
  }));
}

export function budget(p: EnergyPlan): {
  phases: EnergyPhase[];
  sleepUc: number;
  avgUa: number;
  days: number;
  activeShare: number;
} {
  const ph = phases(p);
  const active = ph.reduce((s, x) => s + x.perPeriodUc, 0);
  const sleepUc = BOARDS[p.board].sleepUa * p.intervalS;
  const avgUa = (active + sleepUc) / p.intervalS;
  const days = (BATTERIES[p.battery].mah * USABLE * 1000) / avgUa / 24;
  return {
    phases: ph,
    sleepUc,
    avgUa: Math.round(avgUa * 10) / 10,
    days: Math.round(days),
    activeShare: active / (active + sleepUc),
  };
}

export const ENERGY_DEFAULT: EnergyPlan = {
  board: 'dev',
  battery: 'aa',
  intervalS: 300,
  batch: 1,
  fastConnect: false,
  tlsResume: false,
};
