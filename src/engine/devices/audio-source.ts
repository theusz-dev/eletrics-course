import { defineDevice, num, str } from '../device';
import { clipAt, type ClipId } from '../models/audio-clips';

/**
 * Audio player output (a phone, a music player): a test tone or a short
 * synthesized clip, behind an output resistance. `amplitude` is the peak
 * voltage with no load. Pin a is the signal, b the common (sleeve).
 */
export default defineDevice({
  info: {
    type: 'audio-source',
    label: 'Fonte de áudio',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'sinal' },
      { name: 'b', offset: [0, 0], label: 'comum' },
    ],
    params: {
      signal: {
        default: 'tom',
        label: 'Som',
        options: [
          { value: 'tom', label: 'Tom puro' },
          { value: 'melodia', label: 'Melodia' },
          { value: 'voz', label: 'Voz (a, e, i, o, u)' },
          { value: 'bateria', label: 'Bateria' },
        ],
      },
      amplitude: { default: 1, label: 'Amplitude (pico)', unit: 'V', min: 0 },
      frequency: { default: 440, label: 'Frequência do tom', unit: 'Hz', min: 1, max: 20000 },
      rout: { default: 1, label: 'Resistência de saída', unit: 'Ω', min: 0.001 },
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
    const value = (t: number) => {
      const signal = str(params, 'signal');
      const wave =
        signal === 'tom'
          ? Math.sin(2 * Math.PI * num(params, 'frequency') * t)
          : clipAt(signal as ClipId, t);
      return num(params, 'amplitude') * wave;
    };
    return {
      stamp(m, step) {
        const v = step.mode === 'dc' ? 0 : value(step.t) * step.nl.sourceScale;
        m.branch(br, a, b, v, num(params, 'rout'));
      },
      // Carries the test signal of a sweep; no mains phasor in the quasi-static analysis.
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
