import { defineDevice, str } from '../device';
import { R_CLOSED, R_OPEN } from '../models/constants';

/** Lowest supply at which the sensor works (V); typical catalogues say 10 to 30 V. */
const MIN_SUPPLY = 10;
/** What the sensor draws for its own electronics, as a resistance (Ω): 10 mA at 24 V. */
const R_SELF = 2400;

/** What each sensing principle notices, of the objects the bench offers. */
const SEES: Record<string, readonly string[]> = {
  indutivo: ['metal'],
  capacitivo: ['metal', 'papelao', 'agua'],
  optico: ['metal', 'papelao'],
};

/**
 * Three-wire 24 V sensor (inductive, capacitive or diffuse optical): brown is
 * +, blue is 0 V, black is the output. A PNP output switches black to brown,
 * an NPN output switches black to blue. Sensing distance is not modelled.
 */
export default defineDevice({
  info: {
    type: 'proximity-sensor',
    label: 'Sensor de 3 fios (24 V)',
    terminals: 'fixed',
    pins: [
      { name: 'brown', offset: [-6, -2], label: 'marrom (+)' },
      { name: 'blue', offset: [-6, 2], label: 'azul (0 V)' },
      { name: 'black', offset: [6, 0], label: 'preto (saída)' },
    ],
    params: {
      kind: {
        default: 'indutivo',
        label: 'Princípio do sensor',
        options: [
          { value: 'indutivo', label: 'Indutivo' },
          { value: 'capacitivo', label: 'Capacitivo' },
          { value: 'optico', label: 'Óptico' },
        ],
      },
      output: {
        default: 'pnp',
        label: 'Tipo de saída',
        options: [
          { value: 'pnp', label: 'PNP' },
          { value: 'npn', label: 'NPN' },
        ],
      },
      target: {
        default: 'nada',
        label: 'Objeto diante do sensor',
        options: [
          { value: 'nada', label: 'Nada' },
          { value: 'metal', label: 'Peça de metal' },
          { value: 'papelao', label: 'Caixa de papelão' },
          { value: 'agua', label: 'Água atrás de parede plástica' },
        ],
      },
    },
    readouts: ['current', 'powered', 'detecting'],
    readoutInfo: {
      current: { label: 'Corrente na saída', unit: 'A' },
      powered: { label: 'Alimentado' },
      detecting: { label: 'Detectando' },
    },
  },
  create({ params, pins: [brown, blue, black] }) {
    let powered = false;
    const sees = () => SEES[str(params, 'kind')]!.includes(str(params, 'target'));
    const pnp = () => str(params, 'output') === 'pnp';
    const rail = () => (pnp() ? brown! : blue!);
    const gOut = () => 1 / (powered && sees() ? R_CLOSED : R_OPEN);
    let current = 0;
    let self = 0;
    return {
      stamp(m) {
        m.conductance(brown!, blue!, 1 / R_SELF);
        m.conductance(rail(), black!, gOut());
      },
      stampAc(m) {
        m.admittance(brown!, blue!, 1 / R_SELF);
        m.admittance(rail(), black!, gOut());
      },
      update(_step, x, ctx) {
        current = gOut() * (x.v(rail()) - x.v(black!));
        self = (x.v(brown!) - x.v(blue!)) / R_SELF;
        const now = x.v(brown!) - x.v(blue!) >= MIN_SUPPLY;
        // Also on a refresh (t = 0), so a powered bench shows its outputs at once.
        if (now !== powered) {
          powered = now;
          if (ctx.commit) ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        out[0] = self + (pnp() ? current : 0);
        out[1] = -self + (pnp() ? 0 : current);
        out[2] = -current;
      },
      readouts(_x, out) {
        out('current', Math.abs(current));
        out('powered', powered);
        out('detecting', powered && sees());
      },
      reset() {
        powered = false;
        current = self = 0;
      },
    };
  },
});
