import { defineDevice, str, bool } from '../device';
import { R_OPEN } from '../models/constants';

const R_HOT = 1000;
/** Crossings per second in closed loop: healthy and lazy (aged) sensor. */
const F_GOOD = 1.5;
const F_LAZY = 0.4;

/**
 * Narrow-band (zirconia) oxygen sensor in the exhaust: a small voltage source
 * that shows about 0,1 V with a lean mixture and 0,9 V with a rich one, only
 * once hot. Cold, it is practically open and the computer sees its own bias
 * voltage. In closed loop the computer swings the mixture, so the signal
 * swings too; an aged sensor swings slowly and less.
 */
export default defineDevice({
  info: {
    type: 'lambda-sensor',
    label: 'Sonda lambda (banda estreita)',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'sinal (+)' },
      { name: 'b', offset: [0, 0], label: 'massa (−)' },
    ],
    params: {
      mixture: {
        default: 'malha-fechada',
        label: 'Mistura',
        options: [
          { value: 'malha-fechada', label: 'Central corrigindo (malha fechada)' },
          { value: 'pobre', label: 'Presa pobre (entrada de ar falso)' },
          { value: 'rica', label: 'Presa rica (excesso de combustível)' },
        ],
      },
      fault: {
        default: 'nenhum',
        label: 'Estado da sonda',
        options: [
          { value: 'nenhum', label: 'Boa' },
          { value: 'preguicosa', label: 'Envelhecida (lenta)' },
          { value: 'morta', label: 'Sem resposta (interrompida)' },
        ],
      },
      hot: { default: true, label: 'Sonda aquecida' },
    },
    readouts: ['current', 'voltage', 'power'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão do sinal', unit: 'V' },
      power: { label: 'Potência fornecida', unit: 'W' },
    },
  },
  referencePin: 'b',
  source: true,
  analyses: ['dc', 'transient'],
  create({ params, pins: [a, b], branch }) {
    const br = branch();
    let i = 0;
    const emf = (t: number) => {
      const mixture = str(params, 'mixture');
      const lazy = str(params, 'fault') === 'preguicosa';
      if (mixture === 'pobre') return lazy ? 0.3 : 0.1;
      if (mixture === 'rica') return lazy ? 0.65 : 0.85;
      const wave = Math.tanh(4 * Math.sin(2 * Math.PI * (lazy ? F_LAZY : F_GOOD) * t));
      return 0.48 + (lazy ? 0.15 : 0.38) * wave;
    };
    return {
      stamp(m, step) {
        const silent = !bool(params, 'hot') || str(params, 'fault') === 'morta';
        m.branch(br, a, b, emf(step.t), silent ? R_OPEN : R_HOT);
      },
      update(_step, x) {
        i = x.x[br]!;
      },
      pinCurrents(_x, out) {
        out[0] = i;
        out[1] = -i;
      },
      reset() {
        i = 0;
      },
    };
  },
});
