import { acSquared, defineDevice, num, str, TWO_PINS } from '../device';
import { AMBIENT_C, R_OPEN } from '../models/constants';

/** Temperature where the ceramic switches from conductor to near insulator (°C). */
const SWITCH_C = 120;
/** Degrees over which the resistance grows by e above the switch temperature. */
const SLOPE = 5;
/** Heat stored (J/K) and lost to the air (W/K): 3 W keep it hot, minutes to cool. */
const CAPACITY = 1.5;
const LOSS = 0.03;
/** Most the resistance multiplies above the cold value. */
const MAX_RATIO = 1e4;

/**
 * PTC starting relay of a refrigerator compressor: a ceramic disc in series
 * with the start winding. Cold, it conducts; the starting current heats it
 * past 120 °C in under a second and its resistance jumps, which takes the
 * start winding out. A few watts keep it hot while the compressor runs, and
 * after a stop it needs a minute or two to cool before it can start again.
 */
export default defineDevice({
  info: {
    type: 'ptc-starter',
    label: 'Relé de partida PTC',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      resistance: { default: 15, label: 'Resistência a frio', unit: 'Ω', min: 0.1 },
      fault: {
        default: 'none',
        label: 'Defeito',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'open', label: 'Aberto (pastilha quebrada)' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'resistance', 'temperature', 'hot'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      resistance: { label: 'Resistência', unit: 'Ω' },
      temperature: { label: 'Temperatura da pastilha', unit: '°C' },
      hot: { label: 'Quente (partida desligada)' },
    },
  },
  create({ params, pins: [a, b] }) {
    let temperature = AMBIENT_C;
    let current = 0;
    const at = (t: number) =>
      num(params, 'resistance') * Math.min(MAX_RATIO, Math.exp(Math.max(0, t - SWITCH_C) / SLOPE));
    const resistance = () => (str(params, 'fault') === 'open' ? R_OPEN : at(temperature));
    return {
      stamp(m) {
        m.conductance(a, b, 1 / resistance());
      },
      stampAc(m) {
        m.admittance(a, b, 1 / resistance());
      },
      update(step, x, ctx) {
        const r = resistance();
        current = (x.v(a) - x.v(b)) / r;
        if (!ctx.commit || step.dt <= 0) return;
        const volts2 = (current * current + acSquared(step, 0)) * r * r;
        // Implicit step with the voltage held: the power falls as it heats, so the root is unique.
        const f = (t: number) =>
          (CAPACITY * (t - temperature)) / step.dt +
          LOSS * (t - ctx.ambient) -
          (str(params, 'fault') === 'open' ? 0 : volts2 / at(t));
        let lo = Math.min(temperature, ctx.ambient);
        let hi = Math.max(temperature, SWITCH_C) + 200;
        for (let i = 0; i < 40; i++) {
          const mid = (lo + hi) / 2;
          if (f(mid) > 0) hi = mid;
          else lo = mid;
        }
        temperature = (lo + hi) / 2;
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('resistance', resistance());
        out('temperature', temperature);
        out('hot', temperature > SWITCH_C);
      },
      reset() {
        temperature = AMBIENT_C;
        current = 0;
      },
    };
  },
});
