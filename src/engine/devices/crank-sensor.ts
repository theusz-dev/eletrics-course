import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

/** Common 60-2 trigger wheel: 60 tooth positions, two of them missing. */
const TEETH = 60;
const MISSING = 2;
/** Inductive: peak volts per rpm of the crankshaft (a few volts at idle). */
const VOLTS_PER_RPM = 0.004;
/** Winding resistance of an inductive pickup (Ω). */
const R_PICKUP = 500;
/** Output transistor of a Hall sensor when it conducts (Ω). */
const R_ON = 20;
/** Supply below which the Hall electronics stays off (V). */
const V_MIN = 4;

/**
 * Crankshaft speed sensor facing a 60-2 wheel. The inductive one is a coil on
 * a magnet: it makes its own alternating voltage, which grows with speed, and
 * ignores the supply pin. The Hall one is powered and switches its output to
 * ground at each tooth (the pull-up belongs to the engine computer). Typical
 * values, for teaching; not a datasheet.
 */
const definition = defineDevice({
  info: {
    type: 'crank-sensor',
    label: 'Sensor de rotação (virabrequim)',
    terminals: 'fixed',
    pins: [
      { name: 'vcc', offset: [0, -3], label: 'alimentação (só no Hall)' },
      { name: 'sig', offset: [4, 0], label: 'sinal' },
      { name: 'gnd', offset: [0, 3], label: 'massa' },
    ],
    params: {
      kind: {
        default: 'indutivo',
        label: 'Tipo de sensor',
        options: [
          { value: 'indutivo', label: 'Indutivo' },
          { value: 'hall', label: 'Efeito Hall' },
        ],
      },
      rpm: { default: 850, label: 'Rotação do motor', unit: 'rpm', min: 0, max: 8000 },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'entreferro', label: 'Sensor afastado da roda' },
          { value: 'dente', label: 'Dente quebrado na roda' },
          { value: 'aberto', label: 'Fio de sinal interrompido' },
        ],
      },
    },
    readouts: ['frequency', 'amplitude'],
    readoutInfo: {
      frequency: { label: 'Dentes por segundo', unit: 'Hz' },
      amplitude: { label: 'Pico gerado (indutivo)', unit: 'V' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins, branch }) {
    // The inductive sensor has two wires: no supply pin.
    const [sig, gnd] = pins.slice(-2) as [number, number];
    const vcc = pins.length > 2 ? pins[0]! : -1;
    const br = branch();
    /** Wheel position in turns (0…1), advanced on each accepted step. */
    let turns = 0;
    let iSig = 0;
    let hallOn = false;
    const fault = () => str(params, 'fault');
    const inductive = () => str(params, 'kind') === 'indutivo';
    const amplitude = () =>
      num(params, 'rpm') * VOLTS_PER_RPM * (fault() === 'entreferro' ? 0.2 : 1);
    const at = (dt: number) => (turns + (num(params, 'rpm') / 60) * dt) % 1;
    /** Position within the tooth (0…1), or -1 where there is no tooth. */
    const tooth = (t: number) => {
      const p = t * TEETH;
      const k = Math.floor(p);
      if (k >= TEETH - MISSING || (fault() === 'dente' && k === 20)) return -1;
      return p - k;
    };
    return {
      stamp(m, step, x) {
        const open = fault() === 'aberto';
        const p = tooth(at(step.dt));
        if (inductive()) {
          const e = p < 0 ? 0 : amplitude() * Math.sin(2 * Math.PI * p);
          m.branch(br, sig, gnd, e, open ? R_OPEN : R_PICKUP);
          return;
        }
        // Hall: an open-collector switch from the signal to ground. Too far
        // from the wheel it misses some teeth.
        const k = Math.floor(at(step.dt) * TEETH);
        const weak = fault() === 'entreferro' && k % 3 === 0;
        hallOn = !open && !weak && p >= 0 && p < 0.5 && x.v(vcc) - x.v(gnd) > V_MIN;
        m.branch(br, sig, gnd, 0, hallOn ? R_ON : R_OPEN);
      },
      update(step, x, ctx) {
        iSig = x.x[br]!;
        if (ctx.commit && step.dt > 0) turns = at(step.dt);
      },
      pinCurrents(_x, out) {
        const k = pins.length - 2;
        if (k) out[0] = 0;
        out[k] = iSig;
        out[k + 1] = -iSig;
      },
      readouts(_x, out) {
        out('frequency', (num(params, 'rpm') / 60) * TEETH);
        out('amplitude', inductive() ? amplitude() : 0);
      },
      reset() {
        turns = iSig = 0;
        hallOn = false;
      },
    };
  },
});

/** Three wires for the Hall sensor, two for the inductive one. */
export default defineDevice({
  ...definition,
  instance: (params) =>
    params.kind === 'hall'
      ? definition.info
      : { ...definition.info, pins: definition.info.pins.slice(1) },
});
