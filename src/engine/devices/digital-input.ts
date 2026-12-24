import { defineDevice, TWO_PINS } from '../device';

/** Input resistance (Ω): about 5 mA at 24 V, a typical PLC input. */
const R_INPUT = 4700;
/** The input reads 1 above ON volts and 0 below OFF volts (typical values). */
const ON = 15;
const OFF = 5;

/**
 * One 24 V digital input of a PLC: terminal `a` and the input common `b`. The
 * optocoupler has two LEDs in antiparallel, so it reads either polarity,
 * which is what lets the same card serve PNP and NPN sensors.
 */
export default defineDevice({
  info: {
    type: 'digital-input',
    label: 'Entrada digital de CLP (24 V)',
    terminals: 'two',
    pins: TWO_PINS,
    params: {},
    readouts: ['current', 'voltage', 'power', 'on'],
    readoutInfo: {
      current: { label: 'Corrente na entrada', unit: 'A' },
      voltage: { label: 'Tensão entre borne e comum', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      on: { label: 'Entrada em 1' },
    },
  },
  create({ pins: [a, b] }) {
    let on = false;
    return {
      stamp(m) {
        m.conductance(a, b, 1 / R_INPUT);
      },
      stampAc(m) {
        m.admittance(a, b, 1 / R_INPUT);
      },
      update(_step, x) {
        const v = Math.abs(x.v(a) - x.v(b));
        if (v >= ON) on = true;
        else if (v <= OFF) on = false;
      },
      pinCurrents(x, out) {
        out[0] = (x.v(a) - x.v(b)) / R_INPUT;
        out[1] = -out[0];
      },
      readouts(_x, out) {
        out('on', on);
      },
      reset() {
        on = false;
      },
    };
  },
});
