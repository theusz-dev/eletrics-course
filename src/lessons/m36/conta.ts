/**
 * Lesson 36.9: the residential electricity bill (grupo B1). Values are
 * typical and change by distributor, state and year, as the lesson says:
 * - tariff (TE + TUSD) without taxes: R$ 0,80/kWh, a typical value;
 * - minimum billed (custo de disponibilidade): 30, 50 or 100 kWh for single,
 *   two and three-phase connections;
 * - tariff flags (bandeiras) of 2025, per 100 kWh: yellow R$ 1,885, red 1
 *   R$ 4,463 and red 2 R$ 7,877;
 * - ICMS 18 % and PIS/COFINS 5 %, both charged "por dentro" (they are part
 *   of their own base, so the bill is divided by 1 − rates);
 * - public lighting contribution (CIP), a fixed typical R$ 15.
 * The split of what is left among generation, transmission, distribution
 * and charges follows the typical shares published by the distributors'
 * association (Abradee): 30, 10, 26 and 15.
 */

export const TARIFF = 0.8;
export const ICMS = 0.18;
export const PIS_COFINS = 0.05;
export const CIP = 15;

export const CONNECTIONS = [
  { id: 'mono', label: 'Monofásica', minimum: 30 },
  { id: 'bi', label: 'Bifásica', minimum: 50 },
  { id: 'tri', label: 'Trifásica', minimum: 100 },
] as const;
export type Connection = (typeof CONNECTIONS)[number]['id'];

export const FLAGS = [
  { id: 'verde', label: 'Verde', per100: 0 },
  { id: 'amarela', label: 'Amarela', per100: 1.885 },
  { id: 'vermelha1', label: 'Vermelha, patamar 1', per100: 4.463 },
  { id: 'vermelha2', label: 'Vermelha, patamar 2', per100: 7.877 },
] as const;
export type Flag = (typeof FLAGS)[number]['id'];

export const SHARES = {
  energia: 30,
  transmissao: 10,
  distribuicao: 26,
  encargos: 15,
} as const;

export interface BillInput {
  /** Previous and current meter readings (kWh). */
  previous: number;
  current: number;
  connection: Connection;
  flag: Flag;
}

export interface Bill {
  consumption: number;
  billed: number;
  /** Energy at the tariff, without taxes (R$). */
  energy: number;
  /** Extra of the flag, without taxes (R$). */
  flag: number;
  /** ICMS and PIS/COFINS (R$). */
  taxes: number;
  cip: number;
  total: number;
  /** Total without the CIP, split by destination (R$). */
  split: Record<keyof typeof SHARES | 'tributos', number>;
}

export function bill(i: BillInput): Bill {
  const consumption = Math.max(0, i.current - i.previous);
  const minimum = CONNECTIONS.find((c) => c.id === i.connection)!.minimum;
  const billed = Math.max(consumption, minimum);
  const energy = billed * TARIFF;
  const flag = (billed * FLAGS.find((f) => f.id === i.flag)!.per100) / 100;
  const base = energy + flag;
  const withTaxes = base / (1 - ICMS - PIS_COFINS);
  const taxes = withTaxes - base;
  const sum = SHARES.energia + SHARES.transmissao + SHARES.distribuicao + SHARES.encargos;
  const part = (k: keyof typeof SHARES) => (base * SHARES[k]) / sum;
  return {
    consumption,
    billed,
    energy,
    flag,
    taxes,
    cip: CIP,
    total: withTaxes + CIP,
    split: {
      energia: part('energia'),
      transmissao: part('transmissao'),
      distribuicao: part('distribuicao'),
      encargos: part('encargos'),
      tributos: taxes,
    },
  };
}

/** Cost of running an appliance (R$), at the average price per kWh of a bill. */
export const runningCost = (watts: number, hours: number, pricePerKwh: number) =>
  (watts / 1000) * hours * pricePerKwh;

/** Average price per kWh actually paid, taxes and flag included, without the CIP. */
export const pricePerKwh = (b: Bill) => (b.total - b.cip) / b.billed;
