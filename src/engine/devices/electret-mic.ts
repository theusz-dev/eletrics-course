import { defineDevice, num, str } from '../device';
import { clipAt, type ClipId } from '../models/audio-clips';

/** Current the capsule draws in silence (A) and the voltage its transistor needs (V). */
const BIAS = 0.25e-3;
const V_KNEE = 0.5;

/**
 * Electret microphone capsule: a diaphragm and a small FET that draws a nearly
 * constant current, modulated by the sound. It needs a bias resistor to turn
 * that current into voltage. `level` is the peak of the current signal.
 */
export default defineDevice({
  info: {
    type: 'electret-mic',
    label: 'Microfone de eletreto',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'sinal (+)' },
      { name: 'b', offset: [0, 0], label: 'carcaça (−)' },
    ],
    params: {
      signal: {
        default: 'voz',
        label: 'O que o microfone ouve',
        options: [
          { value: 'silencio', label: 'Silêncio' },
          { value: 'tom', label: 'Tom puro' },
          { value: 'melodia', label: 'Melodia' },
          { value: 'voz', label: 'Voz (a, e, i, o, u)' },
          { value: 'bateria', label: 'Bateria' },
        ],
      },
      level: { default: 5e-6, label: 'Sinal de corrente (pico)', unit: 'A', min: 0, max: 2e-4 },
      frequency: { default: 440, label: 'Frequência do tom', unit: 'Hz', min: 20, max: 20000 },
    },
    readouts: ['current', 'voltage', 'power'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
    },
  },
  create({ params, pins: [a, b] }) {
    let current = 0;
    const source = (t: number) => {
      const signal = str(params, 'signal');
      if (signal === 'silencio') return BIAS;
      const wave =
        signal === 'tom'
          ? Math.sin(2 * Math.PI * num(params, 'frequency') * t)
          : clipAt(signal as ClipId, t);
      return BIAS + num(params, 'level') * wave;
    };
    /** i = I(t)·tanh(v / knee): a current source once it has some voltage across it. */
    const curve = (v: number, t: number) => {
      const s = Math.tanh(v / V_KNEE);
      const i = source(t);
      return { i: i * s, g: (i * (1 - s * s)) / V_KNEE };
    };
    return {
      nonlinear: true,
      stamp(m, step, x) {
        const v = x.v(a) - x.v(b);
        const c = curve(v, step.mode === 'dc' ? 0 : step.t);
        m.linearized(a, b, v, c.i, c.g);
      },
      stampAc(m, _ctx, op) {
        m.admittance(a, b, curve(op.v(a) - op.v(b), 0).g, 0);
      },
      update(step, x) {
        current = curve(x.v(a) - x.v(b), step.mode === 'dc' ? 0 : step.t).i;
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      reset() {
        current = 0;
      },
    };
  },
});
