import { acSquared, defineDevice, num, TWO_PINS } from '../device';
import { formatSI } from '../messages';
import type { Actuator } from '../models/mechanics';

/** The supply is seen above this fraction of the rated voltage and lost below the next. */
const PULL_IN = 0.8;
const DROP_OUT = 0.45;

/**
 * On-delay timer relay (A1-A2): after `delay` seconds powered, it moves its
 * contacts (`linked-contact` elements with `of` = this id: 15-16 NF, 15-18
 * NA). Losing the supply brings them back at once and zeroes the count.
 */
export default defineDevice({
  info: {
    type: 'timer-relay',
    label: 'Relé temporizador (retardo na energização)',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      coilVoltage: { default: 220, label: 'Tensão nominal de alimentação', unit: 'V', min: 1 },
      delay: { default: 5, label: 'Tempo ajustado', unit: 's', min: 0 },
      holdPower: { default: 2, label: 'Consumo do temporizador', unit: 'W', min: 0.1 },
    },
    readouts: ['current', 'voltage', 'power', 'energized', 'elapsed', 'done'],
    readoutInfo: {
      current: { label: 'Corrente de alimentação', unit: 'A' },
      voltage: { label: 'Tensão de alimentação', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      energized: { label: 'Alimentado' },
      elapsed: { label: 'Tempo contado', unit: 's' },
      done: { label: 'Tempo vencido (contatos mudaram)' },
    },
  },
  create({ id, params, pins: [a, b] }) {
    let energized = false;
    let elapsed = 0;
    let done = false;
    let current = 0;
    const g = () => num(params, 'holdPower') / num(params, 'coilVoltage') ** 2;
    const actuator: Actuator = {
      get active() {
        return done;
      },
    };
    return {
      exposes: { actuator },
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(step, x, ctx) {
        current = g() * (x.v(a) - x.v(b));
        if (!ctx.commit || step.dt <= 0) return;
        const rated = num(params, 'coilVoltage');
        const volts = Math.sqrt(current * current + acSquared(step, 0)) / g();
        const was = energized;
        if (!energized && volts >= PULL_IN * rated) energized = true;
        else if (energized && volts <= DROP_OUT * rated) energized = false;
        // The count starts on the step after the supply appears.
        elapsed = energized ? (was ? elapsed + step.dt : 0) : 0;
        const delay = num(params, 'delay');
        const now = energized && elapsed >= delay - step.dt * 1e-6;
        if (now !== done) {
          done = now;
          if (now)
            ctx.emit(
              'info',
              `O temporizador ${id} completou ${formatSI(delay, 's')} e mudou os contatos.`,
            );
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('energized', energized);
        out('elapsed', Math.min(elapsed, num(params, 'delay')));
        out('done', done);
      },
      reset() {
        energized = done = false;
        elapsed = current = 0;
      },
    };
  },
});
