import { defineDevice, num, str, TWO_PINS } from '../device';
import { formatNumber } from '../messages';
import { AMBIENT_C, R_OPEN } from '../models/constants';
import type { Heat } from '../models/mechanics';

/** Resistance of an intact thermal fuse (Ω). */
const R_GOOD = 0.01;

/**
 * Thermal fuse (thermal cut-off): opens once, for good, when the part it is
 * fixed to reaches `cutoff`. Current alone does not open it. It feels the
 * part named in `heater` (a heating element, or the winding of a motor);
 * alone, it follows `temperature`.
 */
export default defineDevice({
  info: {
    type: 'thermal-fuse',
    label: 'Fusível térmico',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      cutoff: { default: 240, label: 'Temperatura de abertura', unit: '°C', min: 40, max: 400 },
      heater: { default: '', label: 'Peça em que está preso (id)' },
      temperature: {
        default: AMBIENT_C,
        label: 'Temperatura (sem peça acoplada)',
        unit: '°C',
        min: -40,
        max: 500,
      },
    },
    readouts: ['current', 'voltage', 'power', 'blown', 'temperature'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão entre os terminais', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      blown: { label: 'Aberto' },
      temperature: { label: 'Temperatura no fusível', unit: '°C' },
    },
  },
  links: { heater: ['heating-element', 'ac-motor-1ph-cap', 'universal-motor'] },
  create({ id, params, pins: [a, b] }) {
    let heat: Heat | undefined;
    let blown = false;
    let current = 0;
    const temperature = () => heat?.temperature ?? num(params, 'temperature');
    const g = () => 1 / (blown ? R_OPEN : R_GOOD);
    return {
      couple(find) {
        const name = str(params, 'heater');
        if (!name) return undefined;
        heat = find(name)?.exposes?.heat;
        return heat ? undefined : `"heater" = "${name}" não é uma peça que esquenta`;
      },
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(_step, x, ctx) {
        current = g() * (x.v(a) - x.v(b));
        if (!ctx.commit || blown || temperature() < num(params, 'cutoff')) return;
        blown = true;
        ctx.emit(
          'damaged',
          `O fusível térmico ${id} abriu a ${formatNumber(temperature(), 3)} °C. Ele não fecha de novo: precisa ser trocado, depois de achar a causa do calor.`,
        );
        ctx.discontinuity();
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('blown', blown);
        out('temperature', temperature());
      },
      reset() {
        blown = false;
        current = 0;
      },
    };
  },
});
