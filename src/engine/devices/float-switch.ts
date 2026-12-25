import { bool, defineDevice, TWO_PINS } from '../device';
import { R_CLOSED, R_OPEN } from '../models/constants';

/** Float switch: a dry contact moved by the liquid level, NA or NF. */
export default defineDevice({
  info: {
    type: 'float-switch',
    label: 'Chave-boia',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      raised: { default: false, label: 'Nível alto (boia levantada)' },
      normallyClosed: { default: false, label: 'Normalmente fechado (NF)' },
    },
    readouts: ['current', 'voltage', 'raised', 'closed'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão entre os contatos', unit: 'V' },
      raised: { label: 'Boia levantada' },
      closed: { label: 'Contato fechado' },
    },
  },
  create({ params, pins: [a, b] }) {
    const closed = () => bool(params, 'raised') !== bool(params, 'normallyClosed');
    const g = () => 1 / (closed() ? R_CLOSED : R_OPEN);
    return {
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      pinCurrents(x, out) {
        out[0] = g() * (x.v(a) - x.v(b));
        out[1] = -out[0];
      },
      readouts(_x, out) {
        out('raised', bool(params, 'raised'));
        out('closed', closed());
      },
    };
  },
});
