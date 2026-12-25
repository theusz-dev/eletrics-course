/**
 * Lesson 21.5: what a current transformer on the panel reads, circuit by
 * circuit, and the burden resistor that turns its current into a voltage.
 * Resistive loads and 220 V are assumed (power = 220 V × current).
 */
export const TENSAO = 220;
/** Turns ratio of a 100 A : 50 mA current transformer. */
export const RELACAO = 2000;

export interface Circuito {
  id: string;
  nome: string;
  /** Typical power (W). */
  potencia: number;
  /** Typical hours of use per day. */
  horas: number;
}

export const CIRCUITOS: Circuito[] = [
  { id: 'chuveiro', nome: 'Chuveiro', potencia: 5500, horas: 0.7 },
  { id: 'ar', nome: 'Ar-condicionado', potencia: 1100, horas: 6 },
  { id: 'forno', nome: 'Forno elétrico', potencia: 1750, horas: 0.5 },
  { id: 'geladeira', nome: 'Geladeira (motor ligado)', potencia: 150, horas: 9 },
  { id: 'luz', nome: 'Iluminação e aparelhos ligados', potencia: 250, horas: 8 },
];

export type Alicate = 'fase' | 'fase-e-neutro';

export const potenciaTotal = (ligados: string[]) =>
  CIRCUITOS.filter((c) => ligados.includes(c.id)).reduce((s, c) => s + c.potencia, 0);

/** Current the transformer reads (A): the two wires together cancel out. */
export const correnteLida = (ligados: string[], alicate: Alicate) =>
  alicate === 'fase' ? potenciaTotal(ligados) / TENSAO : 0;

/** Secondary current (A rms) and peak voltage on the burden resistor (V). */
export const picoNoResistor = (primaria: number, resistor: number) =>
  (primaria / RELACAO) * Math.SQRT2 * resistor;

/** Energy of one circuit in a 30-day month (kWh). */
export const kwhPorMes = (c: Circuito) => (c.potencia * c.horas * 30) / 1000;
