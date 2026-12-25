import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

/** Turns of the secondary for each turn of the primary. */
const RATIO = 100;
/** Highest voltage a good coil can reach with a full charge (V), and the current that gives it. */
const V_MAX = 35000;
const I_FULL = 6;
/** Limits of a coil with shorted turns and of a plug covered in soot (V). */
const V_SHORTED = 8000;
const V_FOULED = 5000;
/** Voltage that jumps each millimetre of gap inside a compressed cylinder (V), typical. */
const V_PER_MM = 12000;
/** Voltage that keeps the spark burning (V). */
const V_BURN = 1500;
/** Below this primary voltage the driver is clamping: the current was cut (V). */
const V_KICK = -100;
const R_HV = 1000;

/**
 * Ignition coil with its spark plug. The primary is an inductor charged while
 * the computer's transistor conducts. When the current is cut, the voltage
 * rises until the gap breaks down; the stored energy ½·L·I² then burns in the
 * spark for a time t = L·n·I / V_burn, during which the primary shows the
 * burn voltage divided by the turns ratio. A simplified model: no leakage
 * inductance and no ringing. Typical values, not a datasheet.
 */
export default defineDevice({
  info: {
    type: 'ignition-coil',
    label: 'Bobina de ignição com vela',
    terminals: 'fixed',
    pins: [
      { name: 't15', offset: [-3, -2], label: 'terminal 15 (+12 V)' },
      { name: 't1', offset: [-3, 2], label: 'terminal 1 (comando da central)' },
      { name: 't4', offset: [3, -2], label: 'terminal 4 (alta tensão, à vela)' },
      { name: 'case', offset: [3, 2], label: 'massa (motor)' },
    ],
    params: {
      inductance: { default: 0.005, label: 'Indutância do primário', unit: 'H', min: 1e-4 },
      resistance: { default: 0.7, label: 'Resistência do primário', unit: 'Ω', min: 0.1 },
      gap: { default: 1, label: 'Folga da vela', unit: 'mm', min: 0.3, max: 3 },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'vela-gasta', label: 'Vela gasta (folga grande)' },
          { value: 'vela-suja', label: 'Vela suja de fuligem' },
          { value: 'espiras-em-curto', label: 'Bobina com espiras em curto' },
        ],
      },
    },
    readouts: [
      'current',
      'secondaryVoltage',
      'peakCurrent',
      'needed',
      'sparking',
      'sparks',
      'misfires',
      'sparkTime',
      'energy',
    ],
    readoutInfo: {
      current: { label: 'Corrente no primário', unit: 'A' },
      secondaryVoltage: { label: 'Tensão na vela', unit: 'V' },
      peakCurrent: { label: 'Corrente no instante do corte', unit: 'A' },
      needed: { label: 'Tensão para saltar a faísca', unit: 'V' },
      sparking: { label: 'Faísca acesa' },
      sparks: { label: 'Faíscas' },
      misfires: { label: 'Falhas de faísca' },
      sparkTime: { label: 'Duração da última faísca', unit: 'ms' },
      energy: { label: 'Energia guardada no último corte', unit: 'J' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [t15, t1, t4, cs], branch }) {
    const br = branch();
    const hv = branch();
    let prev = 0;
    let i = 0;
    let iHv = 0;
    /** Secondary voltage to apply in the next step. */
    let vs = 0;
    /** Time left of the spark (s); 0 when there is none. */
    let burning = 0;
    /** The current was cut and the spark did not happen: waiting for the clamp to end. */
    let missed = false;
    let peak = 0;
    let sparks = 0;
    let misfires = 0;
    let sparkTime = 0;
    let energy = 0;

    const fault = () => str(params, 'fault');
    const needed = () => num(params, 'gap') * (fault() === 'vela-gasta' ? 1.8 : 1) * V_PER_MM;
    const available = (amps: number) => {
      const v = V_MAX * Math.min(1, amps / I_FULL);
      if (fault() === 'espiras-em-curto') return Math.min(v, V_SHORTED);
      return fault() === 'vela-suja' ? Math.min(v, V_FOULED) : v;
    };
    return {
      stamp(m, step) {
        const r = num(params, 'resistance');
        if (step.mode === 'dc') m.branch(br, t15, t1, 0, r);
        else if (burning > 0) m.branch(br, t15, t1, -V_BURN / RATIO, 1);
        else {
          const k = num(params, 'inductance') / (step.dt > 0 ? step.dt : 1e-9);
          m.branch(br, t15, t1, -k * prev, r + k);
        }
        m.branch(hv, t4, cs, vs, fault() === 'vela-suja' && vs === 0 ? R_OPEN : R_HV);
      },
      update(step, x, ctx) {
        i = x.x[br]!;
        iHv = x.x[hv]!;
        if (!ctx.commit || step.mode === 'dc' || step.dt <= 0) return;
        const vp = x.v(t15) - x.v(t1);
        if (burning > 0) {
          // A new charge cuts the spark short.
          burning = Math.abs(i) > 0.5 ? 0 : Math.max(0, burning - step.dt);
          vs = burning > 0 ? V_BURN : 0;
          if (burning === 0) ctx.discontinuity();
          prev = burning > 0 ? 0 : i;
          return;
        }
        if (vp < V_KICK && !missed) {
          peak = prev;
          const l = num(params, 'inductance');
          energy = 0.5 * l * peak * peak;
          if (available(peak) >= needed()) {
            sparks++;
            burning = (l * RATIO * peak) / V_BURN;
            sparkTime = burning;
            vs = needed();
            prev = 0;
            ctx.discontinuity();
            return;
          }
          misfires++;
          missed = true;
        }
        // No spark: the secondary follows the primary kick, as far as it can.
        if (vp > V_KICK) missed = false;
        vs = vp < V_KICK ? Math.min(available(peak), -vp * RATIO) : 0;
        prev = i;
      },
      pinCurrents(_x, out) {
        out[0] = i;
        out[1] = -i;
        out[2] = iHv;
        out[3] = -iHv;
      },
      readouts(x, out) {
        out('current', i);
        out('secondaryVoltage', x.v(t4) - x.v(cs));
        out('peakCurrent', peak);
        out('needed', needed());
        out('sparking', burning > 0);
        out('sparks', sparks);
        out('misfires', misfires);
        out('sparkTime', sparkTime * 1000);
        out('energy', energy);
      },
      reset() {
        prev = i = iHv = vs = burning = peak = sparks = misfires = sparkTime = energy = 0;
        missed = false;
      },
    };
  },
});
