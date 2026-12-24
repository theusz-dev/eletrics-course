import { defineDevice, num, TWO_PINS } from '../device';

/**
 * A consumer of the car (a module, the radio, a lamp left on) seen only as the
 * resistance it presents to the battery. Its symbol shows no value, so a
 * diagnosis exercise can hide which consumer is drawing too much.
 */
export default defineDevice({
  info: {
    type: 'car-load',
    label: 'Consumidor do carro',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      resistance: { default: 1000, label: 'Resistência equivalente', unit: 'Ω', min: 0.1 },
    },
    readouts: ['current', 'voltage', 'power'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
    },
  },
  create({ params, pins: [a, b] }) {
    const g = () => 1 / num(params, 'resistance');
    let current = 0;
    return {
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(_step, x) {
        current = (x.v(a) - x.v(b)) * g();
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
    };
  },
});
