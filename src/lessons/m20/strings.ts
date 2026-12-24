/**
 * Lesson 20.2: the curve of an array of panels, a number of equal strings in
 * parallel, and the checks against the inverter's limits. Panels are the
 * typical 330 W module of models/photovoltaic. A shadow along the bottom of
 * some panels of the first string reaches their three groups of cells, so
 * their bypass diodes take the current of the string. Unit-tested.
 */
import {
  STC,
  TYPICAL_MODULE,
  moduleVoltage,
  type PvConditions,
} from '../../engine/models/photovoltaic';

export interface ArrayConfig {
  /** Panels in series in each string. */
  series: number;
  /** Strings in parallel. */
  parallel: number;
  /** Irradiance (W/m²) and cell temperature (°C). */
  irradiance: number;
  temperature: number;
  /** Panels of the first string with a shadow along the bottom. */
  shaded: number;
  bypass: boolean;
}

export interface ArrayPoint {
  v: number;
  i: number;
  p: number;
}

export interface ArrayCurve {
  points: ArrayPoint[];
  mpp: ArrayPoint;
  voc: number;
  isc: number;
}

/** Fraction of the weakest cell in the shadow. */
const SHADE = 1;
const SAMPLES = 120;

function conditions(c: ArrayConfig, shadow: boolean): PvConditions {
  return {
    ...STC,
    irradiance: c.irradiance,
    temperature: c.temperature,
    shade: shadow ? SHADE : 0,
    shadedGroups: shadow ? TYPICAL_MODULE.groups : 0,
    bypass: c.bypass,
  };
}

/** Table of current (A) against voltage (V) of one string, from 0 A down to open circuit. */
function stringCurve(c: ArrayConfig, shaded: number) {
  const clean = conditions(c, false);
  const dirty = conditions(c, true);
  const top = TYPICAL_MODULE.isc * (c.irradiance / 1000) * 1.03;
  const at = (i: number) =>
    (c.series - shaded) * moduleVoltage(TYPICAL_MODULE, clean, i).v +
    (shaded ? shaded * moduleVoltage(TYPICAL_MODULE, dirty, i).v : 0);
  return Array.from({ length: SAMPLES + 1 }, (_, k) => {
    // Denser near the short circuit, where the voltage falls fast.
    const i = top * Math.sin(((SAMPLES - k) / SAMPLES) * (Math.PI / 2));
    return { i, v: at(i) };
  });
}

/** Current of a string at voltage `v` (its table has rising voltage and falling current). */
function currentAt(table: { i: number; v: number }[], v: number): number {
  if (v <= table[0]!.v) return table[0]!.i;
  for (let k = 1; k < table.length; k++) {
    const a = table[k - 1]!;
    const b = table[k]!;
    if (v <= b.v) return b.v === a.v ? b.i : a.i + ((b.i - a.i) * (v - a.v)) / (b.v - a.v);
  }
  return 0;
}

export function arrayCurve(c: ArrayConfig): ArrayCurve {
  const shaded = Math.min(c.shaded, c.series);
  const first = stringCurve(c, shaded);
  const others = c.parallel > 1 ? (shaded ? stringCurve(c, 0) : first) : first;
  const voc = Math.max(first[first.length - 1]!.v, others[others.length - 1]!.v);
  const total = (v: number) => currentAt(first, v) + (c.parallel - 1) * currentAt(others, v);
  const points: ArrayPoint[] = [];
  for (let k = 0; k <= 400; k++) {
    const v = (voc * k) / 400;
    const i = Math.max(0, total(v));
    points.push({ v, i, p: v * i });
  }
  let mpp = points[0]!;
  for (const q of points) if (q.p > mpp.p) mpp = q;
  return { points, mpp, voc, isc: points[0]!.i };
}

/** Limits of the example inverter (typical of a 3 kW string inverter). */
export const INVERTER = {
  /** Highest DC voltage at the input (V). */
  maxVoltage: 600,
  /** Range in which it finds the maximum power point (V). */
  mpptMin: 90,
  mpptMax: 500,
  /** Highest current of the input (A). */
  maxCurrent: 13,
};

export interface Verdict {
  tone: 'ok' | 'warn' | 'danger';
  label: string;
  note: string;
}

const volts = (v: number) => `${Math.round(v).toLocaleString('pt-BR')} V`;
const amps = (i: number) => `${i.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} A`;

/** Whether the array fits the inverter, on the coldest morning and in the hottest afternoon. */
export function checkInverter(c: ArrayConfig): Verdict {
  const cold = arrayCurve({ ...c, irradiance: 1000, temperature: 10, shaded: 0 });
  const hot = arrayCurve({ ...c, irradiance: 1000, temperature: 70, shaded: 0 });
  if (cold.voc > INVERTER.maxVoltage)
    return {
      tone: 'danger',
      label: 'Tensão acima do limite do inversor',
      note: `Numa manhã fria (células a 10 °C), a string chega a ${volts(cold.voc)} em aberto, acima dos ${volts(INVERTER.maxVoltage)} da entrada. Isso queima o inversor. Ponha menos painéis em série.`,
    };
  if (cold.isc > INVERTER.maxCurrent)
    return {
      tone: 'danger',
      label: 'Corrente acima do limite da entrada',
      note: `Em paralelo, a corrente soma ${amps(cold.isc)}, mais que os ${amps(INVERTER.maxCurrent)} desta entrada. Use outra entrada do inversor ou menos strings.`,
    };
  if (hot.mpp.v < INVERTER.mpptMin)
    return {
      tone: 'warn',
      label: 'Tensão baixa demais para o MPPT',
      note: `Numa tarde quente (células a 70 °C), o ponto de máxima potência fica em ${volts(hot.mpp.v)}, abaixo dos ${volts(INVERTER.mpptMin)} que o rastreador alcança. Ponha mais painéis em série.`,
    };
  return {
    tone: 'ok',
    label: 'Cabe no inversor',
    note: `Em aberto numa manhã fria: ${volts(cold.voc)}, abaixo de ${volts(INVERTER.maxVoltage)}. Numa tarde quente, o ponto de máxima potência fica em ${volts(hot.mpp.v)}, dentro da faixa do MPPT. Corrente: ${amps(cold.isc)}.`,
  };
}
