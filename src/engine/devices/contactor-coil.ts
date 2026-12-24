import { acSquared, defineDevice, num, TWO_PINS } from '../device';
import { formatSI } from '../messages';
import { R_OPEN } from '../models/constants';
import type { Actuator } from '../models/mechanics';

/** The armature pulls in above this fraction of the rated voltage and drops out below the next. */
const PULL_IN = 0.8;
const DROP_OUT = 0.45;
/** Time the armature takes to move (s). */
const TRAVEL = 0.015;
/** Sustained voltage above this fraction of the rating burns the coil, after BURN_TIME (s). */
const OVER_VOLTAGE = 1.5;
const BURN_TIME = 3;

/**
 * Coil of a contactor (A1-A2). The contacts are separate `linked-contact`
 * elements that follow it, so power and control diagrams can be drawn apart.
 * Modelled as the resistance that takes the holding power at the rated
 * voltage (inrush and reactance are left out).
 */
export default defineDevice({
  info: {
    type: 'contactor-coil',
    label: 'Bobina de contator',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      coilVoltage: { default: 220, label: 'Tensão nominal da bobina', unit: 'V', min: 1 },
      holdPower: { default: 8, label: 'Consumo da bobina atracada', unit: 'W', min: 0.1 },
    },
    readouts: ['current', 'voltage', 'power', 'closed', 'burned'],
    readoutInfo: {
      current: { label: 'Corrente na bobina', unit: 'A' },
      voltage: { label: 'Tensão na bobina', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      closed: { label: 'Contator atracado' },
      burned: { label: 'Bobina queimada' },
    },
  },
  create({ id, params, pins: [a, b] }) {
    let travel = 0;
    let energized = false;
    let overTime = 0;
    let burned = false;
    let current = 0;
    const g = () =>
      burned ? 1 / R_OPEN : num(params, 'holdPower') / num(params, 'coilVoltage') ** 2;
    const actuator: Actuator = {
      get active() {
        return travel >= 1;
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
        const g0 = num(params, 'holdPower') / rated ** 2;
        const i = Math.sqrt(current * current + acSquared(step, 0));
        const volts = burned ? 0 : i / g0;
        if (!energized && volts >= PULL_IN * rated) energized = true;
        else if (energized && volts <= DROP_OUT * rated) energized = false;
        overTime = volts > OVER_VOLTAGE * rated ? overTime + step.dt : 0;
        if (!burned && overTime >= BURN_TIME) {
          burned = true;
          energized = false;
          ctx.emit(
            'damaged',
            `A bobina do contator ${id} queimou: recebeu ${formatSI(volts, 'V')}, e ela é de ${formatSI(rated, 'V')}.`,
          );
          ctx.discontinuity();
        }
        const before = travel >= 1;
        const delta = step.dt / TRAVEL;
        travel = energized ? Math.min(1, travel + delta) : Math.max(0, travel - delta);
        if (before !== travel >= 1) ctx.discontinuity();
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('closed', travel >= 1);
        out('burned', burned);
      },
      reset() {
        travel = overTime = current = 0;
        energized = burned = false;
      },
    };
  },
});
