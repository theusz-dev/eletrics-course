import { defineDevice } from '../device';
import type { Actuator } from '../models/mechanics';

/** Lowest supply between A1 and A2 at which the relay works (V). */
const MIN_SUPPLY = 19;
/** The two channels may disagree for this long before the relay latches a fault (s). */
const DISCREPANCY = 0.5;
/** Output resistance of the test outputs, input resistance, own consumption (Ω). */
const R_SOURCE = 10;
const R_INPUT = 2400;
const R_SELF = 288;

/**
 * Two-channel safety relay with monitored manual reset. S11 and S21 feed the
 * channels, S12 and S22 read them back; Y1-Y2 is the reset loop (button in
 * series with the NF mirror contacts of the contactors). Its safety outputs
 * are `linked-contact` elements with `of` = this id.
 *
 * Teaching model: it only arms when the reset loop closes and opens again
 * with both channels closed; it drops as soon as either channel opens; if the
 * channels disagree for DISCREPANCY it latches a fault, cleared only when
 * both channels are seen open together. Test pulses against short circuits
 * between channels are not modelled.
 */
export default defineDevice({
  info: {
    type: 'safety-relay',
    label: 'Relé de segurança (2 canais)',
    terminals: 'fixed',
    pins: [
      { name: 's11', offset: [-10, -6], label: 'S11' },
      { name: 's12', offset: [-4, -6], label: 'S12' },
      { name: 's21', offset: [4, -6], label: 'S21' },
      { name: 's22', offset: [10, -6], label: 'S22' },
      { name: 'a1', offset: [-10, 6], label: 'A1 (+24 V)' },
      { name: 'a2', offset: [-4, 6], label: 'A2 (0 V)' },
      { name: 'y1', offset: [4, 6], label: 'Y1 (rearme)' },
      { name: 'y2', offset: [10, 6], label: 'Y2 (rearme)' },
    ],
    params: {},
    readouts: ['powered', 'channel1', 'channel2', 'armed', 'fault'],
    readoutInfo: {
      powered: { label: 'Alimentado' },
      channel1: { label: 'Canal 1 fechado' },
      channel2: { label: 'Canal 2 fechado' },
      armed: { label: 'Saídas de segurança ligadas' },
      fault: { label: 'Falha de canal' },
    },
  },
  create({ id, pins }) {
    const [, s12, , s22, a1, a2, , y2] = pins as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    let powered = false;
    let channel1 = false;
    let channel2 = false;
    let loop = false;
    let armed = false;
    let fault = false;
    /** After a drop, both channels must be seen open before a new reset. */
    let needBoth = false;
    let disagree = 0;
    const actuator: Actuator = {
      get active() {
        return armed;
      },
    };
    // Resistive paths as pairs of pin indexes (order of `info.pins`) and a conductance.
    const [S11, S12, S21, S22, A1, A2, Y1, Y2] = [0, 1, 2, 3, 4, 5, 6, 7];
    const paths: readonly (readonly [number, number, number])[] = [
      [A1, A2, 1 / R_SELF],
      [A1, S11, 1 / R_SOURCE],
      [A1, S21, 1 / R_SOURCE],
      [A1, Y1, 1 / R_SOURCE],
      [S12, A2, 1 / R_INPUT],
      [S22, A2, 1 / R_INPUT],
      [Y2, A2, 1 / R_INPUT],
    ];
    return {
      exposes: { actuator },
      stamp(m) {
        for (const [p, n, g] of paths) m.conductance(pins[p]!, pins[n]!, g);
      },
      stampAc(m) {
        for (const [p, n, g] of paths) m.admittance(pins[p]!, pins[n]!, g);
      },
      update(step, x, ctx) {
        if (!ctx.commit || step.dt <= 0) return;
        const supply = x.v(a1) - x.v(a2);
        const high = (node: number) => x.v(node) - x.v(a2) > 0.5 * supply;
        powered = supply >= MIN_SUPPLY;
        channel1 = powered && high(s12);
        channel2 = powered && high(s22);
        const was = armed;
        const loopNow = powered && high(y2);
        if (!powered) {
          armed = fault = needBoth = false;
          disagree = 0;
        } else {
          disagree = channel1 !== channel2 ? disagree + step.dt : 0;
          if (!fault && disagree >= DISCREPANCY) {
            fault = needBoth = true;
            ctx.emit(
              'tripped',
              `O relé de segurança ${id} acusou falha: o canal ${channel1 ? 2 : 1} abriu e o canal ${channel1 ? 1 : 2} continuou fechado.`,
            );
          }
          if (armed && !(channel1 && channel2)) {
            armed = false;
            needBoth = true;
          }
          if (!channel1 && !channel2) fault = needBoth = false;
          // Falling edge: a reset button stuck closed never arms the relay.
          if (loop && !loopNow && channel1 && channel2 && !fault && !needBoth) armed = true;
        }
        loop = loopNow;
        if (armed !== was) ctx.discontinuity();
      },
      pinCurrents(x, out) {
        out.fill(0);
        for (const [p, n, g] of paths) {
          const i = g * (x.v(pins[p]!) - x.v(pins[n]!));
          out[p]! += i;
          out[n]! -= i;
        }
      },
      readouts(_x, out) {
        out('powered', powered);
        out('channel1', channel1);
        out('channel2', channel2);
        out('armed', armed);
        out('fault', fault);
      },
      reset() {
        powered = channel1 = channel2 = loop = armed = fault = needBoth = false;
        disagree = 0;
      },
    };
  },
});
