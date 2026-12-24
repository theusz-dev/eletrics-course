import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

const R_TRACK = 4000;
/** Mechanical stops: the wiper never reaches the ends of the track. */
const CLOSED = 0.1;
const OPEN = 0.9;
/** Worn stretch of the track, where the wiper loses contact (pedal position). */
export const WORN_FROM = 0.25;
export const WORN_TO = 0.35;
/** Automatic pedal: rest, press, release (s). */
const REST = 0.5;
const PRESS = 1.5;

/** Pedal position (0…1) of the automatic movement at time t. */
export function pedalAt(t: number): number {
  const p = t % (REST + 2 * PRESS);
  if (p < REST) return 0;
  return p < REST + PRESS ? (p - REST) / PRESS : 1 - (p - REST - PRESS) / PRESS;
}

/**
 * Throttle position sensor: a potentiometer fed with 5 V, its wiper turned by
 * the throttle shaft, giving about 0,5 V closed and 4,5 V fully open. A worn
 * track opens the wiper over a short stretch and the signal drops.
 */
export default defineDevice({
  info: {
    type: 'throttle-sensor',
    label: 'Sensor de posição da borboleta',
    terminals: 'fixed',
    pins: [
      { name: 'vcc', offset: [0, -3], label: 'alimentação (5 V)' },
      { name: 'sig', offset: [4, 0], label: 'sinal (cursor)' },
      { name: 'gnd', offset: [0, 3], label: 'massa' },
    ],
    params: {
      position: { default: 0, label: 'Abertura da borboleta (0 a 1)', min: 0, max: 1 },
      motion: {
        default: 'manual',
        label: 'Quem mexe no acelerador',
        options: [
          { value: 'manual', label: 'Você, pelo controle' },
          { value: 'pedal', label: 'Sobe e desce sozinho' },
        ],
      },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'trilha-gasta', label: 'Trilha gasta' },
          { value: 'aberto', label: 'Fio de sinal interrompido' },
        ],
      },
    },
    readouts: ['opening'],
    readoutInfo: { opening: { label: 'Abertura da borboleta (0 a 1)' } },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [vcc, sig, gnd], node }) {
    const wiper = node();
    let t = 0;
    let gTop = 0;
    let gBottom = 0;
    let gOut = 0;
    let lost = false;
    let opening = 0;
    const positionAt = (time: number) =>
      str(params, 'motion') === 'pedal' ? pedalAt(time) : num(params, 'position');
    return {
      stamp(m, step) {
        const pos = positionAt(step.t);
        const f = CLOSED + (OPEN - CLOSED) * pos;
        const fault = str(params, 'fault');
        const worn = fault === 'trilha-gasta' && pos > WORN_FROM && pos < WORN_TO;
        gBottom = 1 / (R_TRACK * f);
        gTop = 1 / (R_TRACK * (1 - f));
        gOut = fault === 'aberto' || worn ? 1 / R_OPEN : 1;
        m.conductance(vcc, wiper, gTop);
        m.conductance(wiper, gnd, gBottom);
        m.conductance(wiper, sig, gOut);
      },
      update(step, _x, ctx) {
        opening = positionAt(step.t);
        if (!ctx.commit) return;
        t = step.t;
        const isLost = gOut < 1e-3;
        if (isLost !== lost) ctx.discontinuity();
        lost = isLost;
      },
      pinCurrents(x, out) {
        const top = gTop * (x.v(vcc) - x.v(wiper));
        const s = gOut * (x.v(sig) - x.v(wiper));
        out[0] = top;
        out[1] = s;
        out[2] = -top - s;
      },
      readouts(_x, out) {
        out('opening', str(params, 'motion') === 'pedal' ? opening : positionAt(t));
      },
      reset() {
        t = opening = 0;
        lost = false;
      },
    };
  },
});
