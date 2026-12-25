import { bool, defineDevice, str } from '../device';
import { R_CLOSED, R_OPEN } from '../models/constants';

/**
 * Emergency stop mushroom button with two NF contacts (11-12 and 21-22), one
 * per safety channel. It stays in when pressed (the toggle is the latch). The
 * simulated defects break one channel so the safety relay can be seen reacting.
 */
export default defineDevice({
  info: {
    type: 'emergency-stop',
    label: 'Botão de emergência (2 contatos NF)',
    terminals: 'fixed',
    pins: [
      { name: 't11', offset: [-10, 3], label: '11' },
      { name: 't12', offset: [-4, 3], label: '12' },
      { name: 't21', offset: [4, 3], label: '21' },
      { name: 't22', offset: [10, 3], label: '22' },
    ],
    params: {
      pressed: { default: false, label: 'Apertado (travado)' },
      defect: {
        default: 'nenhum',
        label: 'Defeito simulado',
        options: [
          { value: 'nenhum', label: 'Sem defeito' },
          { value: 'colado', label: 'Contato 21-22 colado' },
          { value: 'partido', label: 'Fio do canal 1 partido' },
        ],
      },
    },
    readouts: ['pressed', 'closed1', 'closed2'],
    readoutInfo: {
      pressed: { label: 'Apertado' },
      closed1: { label: 'Canal 1 fechado' },
      closed2: { label: 'Canal 2 fechado' },
    },
  },
  create({ params, pins: [t11, t12, t21, t22] }) {
    const closed1 = () => !bool(params, 'pressed') && str(params, 'defect') !== 'partido';
    const closed2 = () => !bool(params, 'pressed') || str(params, 'defect') === 'colado';
    const g = (closed: boolean) => 1 / (closed ? R_CLOSED : R_OPEN);
    return {
      stamp(m) {
        m.conductance(t11!, t12!, g(closed1()));
        m.conductance(t21!, t22!, g(closed2()));
      },
      stampAc(m) {
        m.admittance(t11!, t12!, g(closed1()));
        m.admittance(t21!, t22!, g(closed2()));
      },
      pinCurrents(x, out) {
        out[0] = g(closed1()) * (x.v(t11!) - x.v(t12!));
        out[1] = -out[0];
        out[2] = g(closed2()) * (x.v(t21!) - x.v(t22!));
        out[3] = -out[2];
      },
      readouts(_x, out) {
        out('pressed', bool(params, 'pressed'));
        out('closed1', closed1());
        out('closed2', closed2());
      },
    };
  },
});
