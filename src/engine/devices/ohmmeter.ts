import { defineDevice } from '../device';

/** Open-circuit voltage of the test (V): low, so no junction conducts. */
const V_TEST = 0.2;
/** Resistance behind the test voltage (Ω). */
const R_TEST = 100;
/** Above this the meter shows "OL" (Ω). */
const R_OVERLOAD = 2e6;

/**
 * Multimeter on the resistance scale: it applies a small voltage and divides
 * what it sees by the current that flows. Like the real one, it only works on
 * a circuit with no power; with a foreign voltage it reports `invalid`.
 */
export default defineDevice({
  info: {
    type: 'ohmmeter',
    label: 'Ohmímetro (multímetro em Ω)',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'ponta vermelha' },
      { name: 'b', offset: [0, 0], label: 'ponta preta' },
    ],
    params: {},
    readouts: ['resistance', 'overload', 'invalid'],
    readoutInfo: {
      resistance: { label: 'Resistência medida', unit: 'Ω' },
      overload: { label: 'Fora da escala (OL)' },
      invalid: { label: 'Há tensão no circuito' },
    },
  },
  create({ pins: [a, b] }) {
    const delivered = (v: number) => (V_TEST - v) / R_TEST;
    return {
      stamp(m, step) {
        m.conductance(a, b, 1 / R_TEST);
        m.current(b, a, (V_TEST / R_TEST) * step.nl.sourceScale);
      },
      pinCurrents(x, out) {
        const i = delivered(x.v(a) - x.v(b));
        out[0] = -i;
        out[1] = i;
      },
      readouts(x, out) {
        const v = x.v(a) - x.v(b);
        const i = delivered(v);
        const invalid = v < -1e-3 || v > V_TEST + 1e-3;
        const overload = !invalid && (i <= 0 || v / i > R_OVERLOAD);
        out('invalid', invalid);
        out('overload', overload);
        out('resistance', invalid ? 0 : overload ? R_OVERLOAD : Math.max(0, v / i));
      },
    };
  },
  analyses: ['dc', 'transient'],
});
