import { bool, defineDevice, str, TWO_PINS } from '../device';
import { R_CLOSED, R_OPEN } from '../models/constants';
import type { Actuator } from '../models/mechanics';

/**
 * A contact moved by another element: a main or auxiliary contact of a
 * contactor (`of: "K1"`), or the 95-96 / 97-98 of an overload relay
 * (`of: "FT1"`). `numbers` is what is printed next to it ("13-14").
 */
export default defineDevice({
  info: {
    type: 'linked-contact',
    label: 'Contato de contator ou relé',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      of: { default: '', label: 'Aparelho que move o contato (id)' },
      normallyClosed: { default: false, label: 'Normalmente fechado (NF)' },
      numbers: { default: '', label: 'Números dos bornes' },
    },
    readouts: ['current', 'voltage', 'power', 'closed'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão entre os contatos', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      closed: { label: 'Contato fechado' },
    },
  },
  links: { of: ['contactor-coil', 'thermal-overload', 'timer-relay', 'safety-relay'] },
  create({ params, pins: [a, b] }) {
    let actuator: Actuator | undefined;
    const sense = () => (actuator?.active ?? false) !== bool(params, 'normallyClosed');
    let closed = sense();
    let current = 0;
    const g = () => 1 / (closed ? R_CLOSED : R_OPEN);
    return {
      couple(find) {
        const name = str(params, 'of');
        if (!name) return undefined;
        actuator = find(name)?.exposes?.actuator;
        closed = sense();
        return actuator ? undefined : `"of" = "${name}" não move contatos`;
      },
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(_step, x, ctx) {
        current = g() * (x.v(a) - x.v(b));
        if (!ctx.commit) return;
        const now = sense();
        if (now !== closed) {
          closed = now;
          ctx.discontinuity();
        }
      },
      paramChanged() {
        closed = sense();
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('closed', closed);
      },
      reset() {
        closed = sense();
        current = 0;
      },
    };
  },
});
