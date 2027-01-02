/**
 * Lesson 49.7: energy budget of a class A LoRaWAN sensor. Typical currents of
 * an SX126x-class radio and a low-power microcontroller; the charge of each
 * phase per cycle, the average current and the battery life.
 */
import { LORAWAN_OVERHEAD, tempoDeSimbolo, tempoNoAr, type SF } from './lora';

export const I_TX: Record<14 | 20, number> = { 14: 0.045, 20: 0.118 };
export const I_RX = 0.005;
export const I_MCU = 0.004;
export const PERDA_ACK = 0.1;

export const BATERIAS = [
  {
    id: 'aa',
    nome: '2 pilhas AA de lítio (3.000 mAh)',
    mah: 3000,
    autoDescarga: 0.01,
    validade: 15,
  },
  {
    id: 'er14505',
    nome: 'Célula de lítio-cloreto de tionila AA (2.600 mAh)',
    mah: 2600,
    autoDescarga: 0.01,
    validade: 15,
  },
  {
    id: 'cr2032',
    nome: 'Bateria de moeda CR2032 (220 mAh)',
    mah: 220,
    autoDescarga: 0.01,
    validade: 10,
  },
] as const;

export type BateriaId = (typeof BATERIAS)[number]['id'];

export interface Escolhas {
  intervaloMin: number;
  sf: SF;
  bytes: number;
  confirmada: boolean;
  potencia: 14 | 20;
  /** Sleep current in µA (MCU + radio + regulator + sensor off). */
  sonoUa: number;
  /** Sensor on for this many ms per reading, at 1,5 mA. */
  sensorMs: number;
  bateria: BateriaId;
}

export const PADRAO: Escolhas = {
  intervaloMin: 15,
  sf: 7,
  bytes: 4,
  confirmada: false,
  potencia: 14,
  sonoUa: 3,
  sensorMs: 100,
  bateria: 'aa',
};

export interface Orcamento {
  toa: number;
  /** Charge per cycle in µC (µA·s) by phase. */
  carga: { tx: number; rx: number; ativo: number; sono: number };
  mediaUa: number;
  anos: number;
  /** Airtime per day in seconds (the TTN community limit is 30 s). */
  arPorDia: number;
  /** 'validade': the chemistry ages before the charge runs out. */
  limitadoPor: 'carga' | 'validade';
}

export function calcular(e: Escolhas): Orcamento {
  const ciclo = e.intervaloMin * 60;
  const toa = tempoNoAr({ sf: e.sf, bw: 125, pl: e.bytes + LORAWAN_OVERHEAD });
  const ts = tempoDeSimbolo(e.sf, 125);
  // No downlink: each window (RX1 at the uplink SF, RX2 at SF12/500 kHz) stays open
  // for about 6 symbols looking for a preamble.
  const rxVazio = 6 * ts + 6 * tempoDeSimbolo(12, 500);
  // Confirmed: RX1 receives the ACK (an empty 13-byte frame). About 1 in 10 ACKs is
  // lost in a real network, and each loss costs a retransmission with empty windows.
  const tentativas = e.confirmada ? 1 / (1 - PERDA_ACK) : 1;
  const rx = e.confirmada
    ? tempoNoAr({ sf: e.sf, bw: 125, pl: LORAWAN_OVERHEAD }) + 6 * ts + (tentativas - 1) * rxVazio
    : rxVazio;
  const acordado = 0.03 + e.sensorMs / 1000 + toa + rx;
  const sensorCarga = (e.sensorMs / 1000) * 1500; // 1,5 mA
  const carga = {
    tx: tentativas * toa * I_TX[e.potencia] * 1e6,
    rx: rx * I_RX * 1e6,
    // MCU awake 30 ms around the radio plus the reading; between TX and RX it sleeps.
    ativo: (0.03 + e.sensorMs / 1000) * I_MCU * 1e6 + sensorCarga,
    sono: Math.max(0, ciclo - acordado) * e.sonoUa,
  };
  const total = carga.tx + carga.rx + carga.ativo + carga.sono;
  const mediaUa = total / ciclo;
  const bat = BATERIAS.find((b) => b.id === e.bateria)!;
  const util = bat.mah * 0.85; // cutoff voltage and cold
  // mAh per year: the load (µA × 8.766 h / 1.000) plus the self-discharge.
  const consumoAno = mediaUa * 8.766;
  const autoAno = bat.mah * bat.autoDescarga;
  const pelaCarga = util / (consumoAno + autoAno);
  const anos = Math.min(pelaCarga, bat.validade);
  const limitadoPor = pelaCarga > bat.validade ? 'validade' : 'carga';
  return {
    toa,
    carga,
    mediaUa,
    anos,
    arPorDia: tentativas * toa * (86400 / ciclo),
    limitadoPor,
  };
}
