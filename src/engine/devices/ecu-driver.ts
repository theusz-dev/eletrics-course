import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

const R_ON = 0.05;
/** Slope of the voltage once the transistor clamps (Ω). */
const R_CLAMP = 1;
/** Delay before the first pulse, so the trace starts at rest (s). */
export const FIRST_PULSE = 0.002;

/**
 * Output transistor of the engine computer, switching a coil to ground once
 * every two crankshaft turns (one cylinder of a four-stroke engine). When it
 * turns off, the coil pushes the voltage up and the transistor's protection
 * holds it at the clamp voltage.
 */
export default defineDevice({
  info: {
    type: 'ecu-driver',
    label: 'Saída da central (transistor)',
    terminals: 'fixed',
    pins: [
      { name: 'out', offset: [0, -3], label: 'saída (liga a carga à massa)' },
      { name: 'gnd', offset: [0, 3], label: 'massa' },
    ],
    params: {
      rpm: { default: 850, label: 'Rotação do motor', unit: 'rpm', min: 0, max: 8000 },
      pulse: { default: 3, label: 'Tempo ligado', unit: 'ms', min: 0, max: 30 },
      clamp: { default: 60, label: 'Tensão de proteção', unit: 'V', min: 20, max: 500 },
      fault: {
        default: 'nenhum',
        label: 'Comando',
        options: [
          { value: 'nenhum', label: 'Normal' },
          { value: 'sem-comando', label: 'Sem comando (não liga)' },
        ],
      },
    },
    readouts: ['on', 'voltage', 'current', 'frequency', 'duty'],
    readoutInfo: {
      on: { label: 'Transistor conduzindo' },
      voltage: { label: 'Tensão na saída', unit: 'V' },
      current: { label: 'Corrente na saída', unit: 'A' },
      frequency: { label: 'Pulsos por segundo', unit: 'Hz' },
      duty: { label: 'Ciclo de trabalho (0 a 1)' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [out, gnd] }) {
    let on = false;
    let i = 0;
    const period = () => 120 / num(params, 'rpm');
    const onAt = (t: number) => {
      if (num(params, 'rpm') <= 0 || str(params, 'fault') === 'sem-comando') return false;
      const s = t - FIRST_PULSE;
      return s >= 0 && s % period() < num(params, 'pulse') / 1000;
    };
    const law = (v: number) => {
      if (on) return { i: v / R_ON, g: 1 / R_ON };
      const limit = num(params, 'clamp');
      return v > limit
        ? { i: (v - limit) / R_CLAMP + limit / R_OPEN, g: 1 / R_CLAMP }
        : { i: v / R_OPEN, g: 1 / R_OPEN };
    };
    return {
      nonlinear: true,
      stamp(m, step, x) {
        on = step.mode === 'tran' && onAt(step.t);
        const v = x.v(out) - x.v(gnd);
        const l = law(v);
        m.linearized(out, gnd, v, l.i, l.g);
      },
      update(step, x, ctx) {
        const was = on;
        i = law(x.v(out) - x.v(gnd)).i;
        if (ctx.commit && step.mode === 'tran' && onAt(step.t + step.dt) !== was)
          ctx.discontinuity();
      },
      pinCurrents(_x, o) {
        o[0] = i;
        o[1] = -i;
      },
      readouts(x, o) {
        o('on', on);
        o('voltage', x.v(out) - x.v(gnd));
        o('current', i);
        o('frequency', num(params, 'rpm') / 120);
        o('duty', Math.min(1, num(params, 'pulse') / 1000 / period()));
      },
      reset() {
        on = false;
        i = 0;
      },
    };
  },
});
