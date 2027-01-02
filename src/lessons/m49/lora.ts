/**
 * Lessons 49.5 and 49.7: LoRa time on air (Semtech AN1200.13 formula),
 * receiver sensitivity and a link budget with the Okumura-Hata model
 * (gateway antenna at 30 m, device at 1,5 m), valid from 1 to 20 km.
 */

export type SF = 7 | 8 | 9 | 10 | 11 | 12;
export type BW = 125 | 250 | 500;

export const SFS: SF[] = [7, 8, 9, 10, 11, 12];

/** Demodulation SNR limit per SF (SX127x/SX126x datasheets), in dB. */
export const SNR_MIN: Record<SF, number> = {
  7: -7.5,
  8: -10,
  9: -12.5,
  10: -15,
  11: -17.5,
  12: -20,
};

export interface Quadro {
  sf: SF;
  bw: BW;
  /** PHY payload in bytes (LoRaWAN: application bytes + 13). */
  pl: number;
  /** Coding rate 4/(4 + cr), cr from 1 to 4. LoRaWAN uses 1 (4/5). */
  cr?: number;
  preambulo?: number;
  cabecalho?: boolean;
  crc?: boolean;
}

/** Bytes that LoRaWAN adds around the application payload. */
export const LORAWAN_OVERHEAD = 13;

export function tempoDeSimbolo(sf: SF, bw: BW): number {
  return 2 ** sf / (bw * 1000);
}

/** Low data rate optimization: on when the symbol is longer than 16 ms. */
export function ldro(sf: SF, bw: BW): boolean {
  return tempoDeSimbolo(sf, bw) > 0.016;
}

export function simbolosDeCarga(q: Quadro): number {
  const { sf, bw, pl, cr = 1, cabecalho = true, crc = true } = q;
  const de = ldro(sf, bw) ? 1 : 0;
  const ih = cabecalho ? 0 : 1;
  const num = 8 * pl - 4 * sf + 28 + 16 * (crc ? 1 : 0) - 20 * ih;
  return 8 + Math.max(Math.ceil(num / (4 * (sf - 2 * de))) * (cr + 4), 0);
}

/** Time on air in seconds. */
export function tempoNoAr(q: Quadro): number {
  const ts = tempoDeSimbolo(q.sf, q.bw);
  const pre = ((q.preambulo ?? 8) + 4.25) * ts;
  return pre + simbolosDeCarga(q) * ts;
}

/** Useful bit rate in bit/s. */
export function taxaDeBits(sf: SF, bw: BW, cr = 1): number {
  return ((sf * (bw * 1000)) / 2 ** sf) * (4 / (4 + cr));
}

/** Sensitivity in dBm: thermal noise + bandwidth + noise figure + SNR limit. */
export function sensibilidade(sf: SF, bw: BW, nf = 6): number {
  return -174 + 10 * Math.log10(bw * 1000) + nf + SNR_MIN[sf];
}

export type Ambiente = 'urbano' | 'suburbano' | 'rural';

export const AMBIENTES: { id: Ambiente; nome: string }[] = [
  { id: 'urbano', nome: 'Cidade com prédios' },
  { id: 'suburbano', nome: 'Bairro de casas' },
  { id: 'rural', nome: 'Campo aberto' },
];

const F_MHZ = 915;
const HB = 30;

/** Okumura-Hata path loss in dB at d km (small/medium city correction). */
export function perdaHata(dKm: number, amb: Ambiente): number {
  const lf = Math.log10(F_MHZ);
  const ahm = (1.1 * lf - 0.7) * 1.5 - (1.56 * lf - 0.8);
  const urb =
    69.55 +
    26.16 * lf -
    13.82 * Math.log10(HB) -
    ahm +
    (44.9 - 6.55 * Math.log10(HB)) * Math.log10(dKm);
  if (amb === 'urbano') return urb;
  if (amb === 'suburbano') return urb - 2 * Math.log10(F_MHZ / 28) ** 2 - 5.4;
  return urb - 4.78 * lf ** 2 + 18.33 * lf - 40.94;
}

export interface Enlace {
  sf: SF;
  bw: BW;
  potencia: number;
  ganhos: number;
  margem: number;
  ambiente: Ambiente;
}

/** Maximum path loss the link tolerates, in dB. */
export function orcamento(e: Enlace): number {
  return e.potencia + e.ganhos - sensibilidade(e.sf, e.bw) - e.margem;
}

/** Range in km where the Hata loss equals the budget (clamped to 0,1 to 50 km). */
export function alcance(e: Enlace): number {
  const l0 = perdaHata(1, e.ambiente);
  const inclinacao = 44.9 - 6.55 * Math.log10(HB);
  const d = 10 ** ((orcamento(e) - l0) / inclinacao);
  return Math.min(50, Math.max(0.1, d));
}

/** Frequency of a chirp over time, for drawing: symbol value v of 2^sf. */
export function chirp(v: number, sf: SF, pontos = 32): number[] {
  const n = 2 ** sf;
  return Array.from({ length: pontos + 1 }, (_, k) => ((v + (k / pontos) * n) % n) / n);
}
