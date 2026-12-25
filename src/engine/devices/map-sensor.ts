import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

/** Linear, ratiometric to the 5 V supply: 10 % of it at 20 kPa, 92 % at 105 kPa. */
export function mapFraction(kpa: number): number {
  return 0.1 + ((kpa - 20) * 0.82) / 85;
}
/** Atmosphere at sea level (kPa). */
const ATMOSPHERE = 101;
const R_OUT = 100;

/**
 * Manifold absolute pressure sensor: a silicon membrane and its amplifier,
 * giving a voltage proportional to the pressure in the intake manifold and to
 * its own supply. A typical curve for teaching, not a datasheet.
 */
export default defineDevice({
  info: {
    type: 'map-sensor',
    label: 'Sensor MAP (pressão do coletor)',
    terminals: 'fixed',
    pins: [
      { name: 'vcc', offset: [0, -3], label: 'alimentação (5 V)' },
      { name: 'sig', offset: [4, 0], label: 'sinal' },
      { name: 'gnd', offset: [0, 3], label: 'massa' },
    ],
    params: {
      pressure: {
        default: 35,
        label: 'Pressão absoluta no coletor',
        unit: 'kPa',
        min: 20,
        max: 105,
      },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'mangueira', label: 'Tomada de vácuo solta' },
          { value: 'aberto', label: 'Fio de sinal interrompido' },
        ],
      },
    },
    readouts: ['pressure'],
    readoutInfo: { pressure: { label: 'Pressão que o sensor sente', unit: 'kPa' } },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [vcc, sig, gnd], branch }) {
    const br = branch();
    let i = 0;
    const felt = () =>
      str(params, 'fault') === 'mangueira' ? ATMOSPHERE : num(params, 'pressure');
    return {
      stamp(m) {
        // V(sig) − V(gnd) − r·I = k·(V(vcc) − V(gnd))
        const k = mapFraction(felt());
        m.branch(br, sig, gnd, 0, str(params, 'fault') === 'aberto' ? R_OPEN : R_OUT);
        m.add(br, vcc, -k);
        m.add(br, gnd, k);
      },
      update(_step, x) {
        i = x.x[br]!;
      },
      pinCurrents(_x, out) {
        out[0] = 0;
        out[1] = i;
        out[2] = -i;
      },
      readouts(_x, out) {
        out('pressure', felt());
      },
      reset() {
        i = 0;
      },
    };
  },
});
