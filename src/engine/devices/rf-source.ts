import { defineDevice, num } from '../device';

/**
 * A radio signal as an antenna delivers it, behind the antenna's own
 * resistance: an unmodulated carrier, an AM or FM station, or the medium-wave
 * band with three AM stations at once (the crystal-radio lessons). `amplitude`
 * is the peak of the carrier with no load. Pin a is the antenna, b the ground.
 *
 *   portadora: A·sin(2π·fc·t)
 *   am:        A·(1 + m·sin(2π·fa·t))·sin(2π·fc·t)
 *   fm:        A·sin(2π·fc·t + (Δf/fa)·sin(2π·fa·t))
 *   estacoes:  the sum of BAND, each one AM at its own tone and level
 */

export interface BandStation {
  /** Carrier (Hz). */
  frequency: number;
  /** Audio tone (Hz). */
  tone: number;
  /** Carrier level relative to `amplitude`. */
  level: number;
  /** Modulation depth. */
  depth: number;
  label: string;
}

/** Three medium-wave stations, far enough apart for a simple tuned circuit. */
export const BAND: BandStation[] = [
  { frequency: 640e3, tone: 400, level: 1, depth: 0.6, label: 'Rádio A (640 kHz, tom de 400 Hz)' },
  {
    frequency: 1000e3,
    tone: 1000,
    level: 0.7,
    depth: 0.6,
    label: 'Rádio B (1.000 kHz, tom de 1 kHz)',
  },
  {
    frequency: 1400e3,
    tone: 2000,
    level: 0.85,
    depth: 0.6,
    label: 'Rádio C (1.400 kHz, tom de 2 kHz)',
  },
];

const TAU = 2 * Math.PI;

export function rfWave(params: Record<string, number | string | boolean>, t: number): number {
  const p = (name: string) => Number(params[name]);
  const a = p('amplitude');
  const fc = p('frequency');
  const fa = p('tone');
  switch (String(params.signal)) {
    case 'am':
      return a * (1 + p('depth') * Math.sin(TAU * fa * t)) * Math.sin(TAU * fc * t);
    case 'fm':
      return a * Math.sin(TAU * fc * t + (p('deviation') / fa) * Math.sin(TAU * fa * t));
    case 'estacoes': {
      let v = 0;
      for (const s of BAND)
        v += s.level * (1 + s.depth * Math.sin(TAU * s.tone * t)) * Math.sin(TAU * s.frequency * t);
      return a * v;
    }
    default:
      return a * Math.sin(TAU * fc * t);
  }
}

export default defineDevice({
  info: {
    type: 'rf-source',
    label: 'Sinal de rádio (antena)',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'antena' },
      { name: 'b', offset: [0, 0], label: 'terra' },
    ],
    params: {
      signal: {
        default: 'am',
        label: 'Sinal',
        options: [
          { value: 'portadora', label: 'Portadora pura' },
          { value: 'am', label: 'Uma estação AM' },
          { value: 'fm', label: 'Uma estação FM' },
          { value: 'estacoes', label: 'Ondas médias: três estações AM' },
        ],
      },
      amplitude: { default: 0.5, label: 'Amplitude da portadora (pico)', unit: 'V', min: 0 },
      frequency: {
        default: 1e6,
        label: 'Frequência da portadora',
        unit: 'Hz',
        min: 1e3,
        max: 3e9,
      },
      tone: { default: 1000, label: 'Tom do áudio', unit: 'Hz', min: 10, max: 20000 },
      depth: { default: 0.6, label: 'Índice de modulação AM', min: 0, max: 1.5 },
      deviation: { default: 5000, label: 'Desvio de frequência FM', unit: 'Hz', min: 0 },
      rout: { default: 1000, label: 'Resistência da antena', unit: 'Ω', min: 0.001 },
    },
    readouts: ['current', 'voltage', 'power'],
    readoutInfo: {
      current: { label: 'Corrente fornecida', unit: 'A' },
      voltage: { label: 'Tensão instantânea', unit: 'V' },
      power: { label: 'Potência fornecida', unit: 'W' },
    },
  },
  referencePin: 'b',
  source: true,
  create({ params, pins: [a, b], branch }) {
    const br = branch();
    return {
      stamp(m, step) {
        const v = step.mode === 'dc' ? 0 : rfWave(params, step.t) * step.nl.sourceScale;
        m.branch(br, a, b, v, num(params, 'rout'));
      },
      // In a sweep, the source under test carries 1 V behind its resistance.
      stampAc(m, ctx) {
        m.branch(br, a, b, ctx.source === ctx.id ? 1 : 0, 0, num(params, 'rout'));
      },
      pinCurrents(x, out) {
        out[0] = x.x[br];
        out[1] = -x.x[br];
      },
    };
  },
});
