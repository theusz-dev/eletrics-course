import { defineDevice, num } from '../device';

/** Sharpness of the knee where the output meets the supply. */
const KNEE = 8;

/**
 * Generic integrated power amplifier module (not a manufacturer's part): high
 * input resistance, a voltage gain, a low output resistance and an output that
 * swings around the ground pin until it flattens near half the supply. The
 * coupling capacitors are considered inside the module, and the supply current
 * is not modelled.
 */
export default defineDevice({
  info: {
    type: 'power-amp',
    label: 'Amplificador integrado',
    terminals: 'fixed',
    pins: [
      { name: 'in', offset: [-3, 0], label: 'entrada' },
      { name: 'out', offset: [3, 0], label: 'saída' },
      { name: 'gnd', offset: [0, 3], label: 'terra' },
    ],
    params: {
      gain: { default: 20, label: 'Ganho de tensão', min: 1, max: 200 },
      vcc: { default: 12, label: 'Alimentação', unit: 'V', min: 3, max: 36 },
      rin: { default: 50e3, label: 'Resistência de entrada', unit: 'Ω', min: 100 },
      rout: { default: 0.2, label: 'Resistência de saída', unit: 'Ω', min: 0.01 },
    },
    readouts: ['vout', 'iout', 'clipping'],
    readoutInfo: {
      vout: { label: 'Tensão de saída', unit: 'V' },
      iout: { label: 'Corrente de saída', unit: 'A' },
      clipping: { label: 'Ceifando' },
    },
  },
  create({ params, pins: [input, output, ground], branch }) {
    const br = branch();
    let iout = 0;
    let drive = 0;
    /** Largest output to each side: half the supply less the drop in the output stage. */
    const swing = () => num(params, 'vcc') / 2 - 0.8;
    const transfer = (vin: number) => {
      const half = swing();
      const g = num(params, 'gain');
      const r = Math.abs((g * vin) / half) ** KNEE;
      return { v: (g * vin) / (1 + r) ** (1 / KNEE), slope: g / (1 + r) ** (1 + 1 / KNEE) };
    };
    return {
      nonlinear: true,
      stamp(m, _step, x) {
        m.conductance(input, ground, 1 / num(params, 'rin'));
        // V(out) − V(gnd) − rout·I = f(V(in) − V(gnd)), linearized at the last iterate.
        const vin = x.v(input) - x.v(ground);
        const { v, slope } = transfer(vin);
        m.branch(br, output, ground, v - slope * vin, num(params, 'rout'));
        m.add(br, input, -slope);
        m.add(br, ground, slope);
      },
      stampAc(m, _ctx, op) {
        m.admittance(input, ground, 1 / num(params, 'rin'), 0);
        const { slope } = transfer(op.v(input) - op.v(ground));
        m.branch(br, output, ground, 0, 0, num(params, 'rout'));
        m.add(br, input, -slope);
        m.add(br, ground, slope);
      },
      update(_step, x) {
        iout = -x.x[br];
        drive = x.v(input) - x.v(ground);
      },
      pinCurrents(x, out) {
        const iin = (x.v(input) - x.v(ground)) / num(params, 'rin');
        out[0] = iin;
        out[1] = -iout;
        out[2] = iout - iin;
      },
      readouts(x, out) {
        out('vout', x.v(output) - x.v(ground));
        out('iout', iout);
        out('clipping', Math.abs(num(params, 'gain') * drive) > 0.95 * swing());
      },
      reset() {
        iout = drive = 0;
      },
    };
  },
});
