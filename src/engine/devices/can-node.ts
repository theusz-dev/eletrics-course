import { bool, defineDevice, num, str } from '../device';

/** Level both lines rest at when the bus is recessive (V). */
const COMMON_MODE = 2.5;
/** Receiver bias resistance of each line, powered (Ω): weak, so only terminators pull the pair together. */
const R_BIAS = 25e3;
/** Leakage of each line of an unpowered module (Ω). */
const R_UNPOWERED = 50e3;
/**
 * Dominant driver, a voltage behind a resistance on each line: across the two
 * 120 Ω terminators (60 Ω) it gives CANH = 3,5 V and CANL = 1,5 V.
 */
const R_DRIVER = 20;
const V_HIGH = 3.5 + (2 / 60) * R_DRIVER;
const V_LOW = 1.5 - (2 / 60) * R_DRIVER;
/** Differential voltage above which a receiver reads a dominant bit (V). */
const DOMINANT = 0.9;

/** Whether the bit on the wire at time t is dominant: a "0" of the pattern, repeated. */
export function dominantAt(t: number, pattern: string, bitrate: number): boolean {
  if (pattern.length === 0) return false;
  const k = Math.floor(t * bitrate + 1e-6) % pattern.length;
  return pattern[k] === '0';
}

/**
 * A module on a high-speed CAN bus, seen through its transceiver: it biases
 * both lines to 2,5 V and, while sending, drives CANH up and CANL down for
 * each dominant bit (a logic 0); a recessive bit is left to the terminators.
 * Teaching model: no protocol, no current limit.
 */
export default defineDevice({
  info: {
    type: 'can-node',
    label: 'Módulo com transceptor CAN',
    terminals: 'fixed',
    pins: [
      { name: 'canh', offset: [3, -2], label: 'CAN High (CANH)' },
      { name: 'canl', offset: [3, 2], label: 'CAN Low (CANL)' },
      { name: 'gnd', offset: [0, 4], label: 'massa' },
    ],
    params: {
      powered: { default: true, label: 'Módulo alimentado' },
      sending: { default: false, label: 'Transmitindo' },
      pattern: { default: '0101101000110010', label: 'Bits enviados (repetidos)' },
      bitrate: { default: 500000, label: 'Taxa de bits', unit: 'bit/s', min: 1e3, max: 1e6 },
    },
    readouts: ['canh', 'canl', 'differential', 'dominant'],
    readoutInfo: {
      canh: { label: 'Tensão no CANH', unit: 'V' },
      canl: { label: 'Tensão no CANL', unit: 'V' },
      differential: { label: 'Diferença CANH − CANL', unit: 'V' },
      dominant: { label: 'Lê bit dominante (0)' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [h, l, gnd] }) {
    const level = (t: number) => dominantAt(t, str(params, 'pattern'), num(params, 'bitrate'));
    let bit = level(0);
    const driving = () => bool(params, 'powered') && bool(params, 'sending') && bit;
    const bias = () => 1 / (bool(params, 'powered') ? R_BIAS : R_UNPOWERED);
    const rest = () => (bool(params, 'powered') ? COMMON_MODE : 0);
    /** Current leaving the module into a line at voltage v (to ground). */
    const out = (v: number, drive: number) =>
      (rest() - v) * bias() + (driving() ? (drive - v) / R_DRIVER : 0);
    return {
      stamp(m, step) {
        const scale = step.nl.sourceScale;
        const g = bias() + (driving() ? 1 / R_DRIVER : 0);
        for (const [pin, drive] of [
          [h, V_HIGH],
          [l, V_LOW],
        ] as const) {
          m.conductance(pin, gnd, g);
          const i = rest() * bias() + (driving() ? drive / R_DRIVER : 0);
          m.current(gnd, pin, i * scale);
        }
      },
      update(step, _x, ctx) {
        if (!ctx.commit) return;
        const next = level(step.t);
        if (next === bit) return;
        const before = driving();
        bit = next;
        if (before !== driving()) ctx.discontinuity();
      },
      pinCurrents(x, o) {
        const ih = -out(x.v(h) - x.v(gnd), V_HIGH);
        const il = -out(x.v(l) - x.v(gnd), V_LOW);
        o[0] = ih;
        o[1] = il;
        o[2] = -ih - il;
      },
      readouts(x, o) {
        const vh = x.v(h) - x.v(gnd);
        const vl = x.v(l) - x.v(gnd);
        o('canh', vh);
        o('canl', vl);
        o('differential', vh - vl);
        o('dominant', vh - vl > DOMINANT);
      },
      reset() {
        bit = level(0);
      },
    };
  },
});
