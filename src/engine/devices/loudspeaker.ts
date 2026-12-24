import { acSquared, defineDevice, num } from '../device';
import { formatSI } from '../messages';
import { AMBIENT_C, R_OPEN } from '../models/constants';
import { Average, relax } from '../models/filters';
import { pressureAt1m, speakerImpedance, speakerSpec, splOf } from '../models/loudspeaker';

/** Rise of the voice coil at the rated power (K), and the one that destroys it. */
const RISE_AT_RATING = 120;
const RISE_BURN = 3 * RISE_AT_RATING;
/** Thermal time constant of a small voice coil (s). */
const COIL_TAU = 4;
/** Cone travel to each side before the coil leaves the gap or hits the plate (m). */
const X_MAX = 0.004;

/**
 * Loudspeaker: coil resistance and inductance plus the back-EMF of the cone,
 * so its impedance peaks at the resonance and rises in the treble. The coil
 * heats with the average power and opens when it burns. Eliminating the cone
 * from the discretized equations leaves a resistance and a voltage in series,
 * so it adds no unknown to the circuit.
 */
export default defineDevice({
  info: {
    type: 'loudspeaker',
    label: 'Alto-falante',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'positivo (+)' },
      { name: 'b', offset: [0, 0], label: 'negativo (−)' },
    ],
    params: {
      impedance: { default: 8, label: 'Impedância nominal', unit: 'Ω', min: 1, max: 100 },
      power: { default: 10, label: 'Potência nominal', unit: 'W', min: 0.05 },
      resonance: {
        default: 90,
        label: 'Frequência de ressonância',
        unit: 'Hz',
        min: 10,
        max: 2000,
      },
    },
    readouts: [
      'current',
      'voltage',
      'power',
      'averagePower',
      'position',
      'spl',
      'temperature',
      'burned',
    ],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência instantânea', unit: 'W' },
      averagePower: { label: 'Potência média', unit: 'W' },
      position: { label: 'Deslocamento do cone', unit: 'm' },
      spl: { label: 'Nível de som a 1 m', unit: 'dB' },
      temperature: { label: 'Temperatura da bobina', unit: '°C' },
      burned: { label: 'Queimado (bobina aberta)' },
    },
  },
  create({ id, params, pins: [a, b] }) {
    let spec = speakerSpec(num(params, 'impedance'), num(params, 'resonance'));
    // Accepted state: current, its derivative, cone velocity, acceleration and position.
    let i0 = 0;
    let di0 = 0;
    let u0 = 0;
    let a0 = 0;
    let x0 = 0;
    let current = 0;
    let rise = 0;
    let burned = false;
    let hot = false;
    let travelWarned = false;
    const average = new Average(0.05);
    const loudness = new Average(0.05);

    /** v = r·i + e, and the cone velocity u = k·i + w, for the step being solved. */
    const companion = (step: { mode: string; dt: number; method: string }) => {
      if (step.mode === 'dc' || step.dt <= 0)
        return { r: spec.re, e: 0, h: 0, k: 0, w: 0, uh: 0, xh: 0 };
      const trap = step.method !== 'be';
      const h = trap ? step.dt / 2 : step.dt;
      const uh = u0 + (trap ? h * a0 : 0);
      const xh = x0 + (trap ? h * u0 : 0);
      const d = spec.mass + h * spec.losses + (h * h) / spec.compliance;
      const k = (h * spec.bl) / d;
      const w = uh - (h * (spec.losses * uh + (xh + h * uh) / spec.compliance)) / d;
      return {
        r: spec.re + spec.le / h + spec.bl * k,
        e: spec.bl * w - spec.le * (i0 / h + (trap ? di0 : 0)),
        h,
        k,
        w,
        uh,
        xh,
      };
    };

    return {
      stamp(m, step) {
        if (burned) {
          m.conductance(a, b, 1 / R_OPEN);
          return;
        }
        const c = companion(step);
        m.conductance(a, b, 1 / c.r);
        m.current(a, b, -c.e / c.r);
      },
      stampAc(m, { omega }) {
        if (burned) {
          m.admittance(a, b, 1 / R_OPEN);
          return;
        }
        const [re, im] = speakerImpedance(spec, omega);
        const d = re * re + im * im;
        m.admittance(a, b, re / d, -im / d);
      },
      update(step, x, ctx) {
        const v = x.v(a) - x.v(b);
        const c = companion(step);
        current = burned ? v / R_OPEN : (v - c.e) / c.r;
        if (!ctx.commit) return;
        if (step.mode === 'dc') {
          i0 = current;
          di0 = u0 = a0 = 0;
          x0 = burned ? 0 : spec.bl * current * spec.compliance;
        } else if (step.dt > 0) {
          const coil = burned ? 0 : current;
          const trap = step.method !== 'be';
          di0 = burned ? 0 : (coil - i0) / c.h - (trap ? di0 : 0);
          const u = c.k * coil + c.w;
          a0 = (u - c.uh) / c.h;
          x0 = c.xh + c.h * u;
          u0 = u;
          i0 = coil;
          loudness.update(pressureAt1m(a0) ** 2, step.dt);
        }
        if (step.dt <= 0 || burned) return;
        const watts = (current * current + acSquared(step, 0)) * spec.re;
        average.update(watts, step.dt);
        const rating = num(params, 'power');
        rise = relax(rise, (watts / rating) * RISE_AT_RATING, step.dt, COIL_TAU);
        const limit = `${formatSI(average.value, 'W')}, máximo ${formatSI(rating, 'W')}`;
        if (rise > RISE_BURN) {
          burned = true;
          ctx.emit('damaged', `O alto-falante ${id} queimou: a bobina dissipava ${limit}.`);
          ctx.discontinuity();
        } else if (!hot && rise > 1.3 * RISE_AT_RATING) {
          hot = true;
          ctx.emit('warning', `A bobina do alto-falante ${id} está esquentando demais: ${limit}.`);
        } else if (hot && rise < RISE_AT_RATING) hot = false;
        const travel = Math.abs(x0);
        if (!travelWarned && travel > X_MAX) {
          travelWarned = true;
          ctx.emit(
            'warning',
            `O cone do alto-falante ${id} passou do curso: deslocou ${formatSI(travel, 'm')} e o som sai distorcido.`,
          );
        }
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('averagePower', average.value);
        out('position', x0);
        out('spl', Math.max(0, splOf(Math.sqrt(loudness.value))));
        out('temperature', AMBIENT_C + rise);
        out('burned', burned);
      },
      paramChanged() {
        spec = speakerSpec(num(params, 'impedance'), num(params, 'resonance'));
      },
      reset() {
        i0 = di0 = u0 = a0 = x0 = current = rise = 0;
        burned = hot = travelWarned = false;
        average.reset();
        loudness.reset();
      },
    };
  },
});
