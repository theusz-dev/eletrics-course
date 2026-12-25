import { defineDevice, num } from '../device';
import { formatSI } from '../messages';
import { DiodeCore } from '../models/diode';
import { relax } from '../models/filters';
import { VT } from '../models/junction';
import type { ParamValue } from '../contract';

/** Collector-emitter voltage below which the phototransistor saturates (V). */
const V_SAT = 0.1;
/** Infrared LED: forward voltage at 20 mA, ideality and series resistance. */
const LED_VF = 1.2;
const LED_N = 2;
const LED_RS = 3;
/** The LED burns when its filtered current reaches this multiple of the maximum. */
const K_BURN = 2.5;
/** Distance (mm) at which the light reflected into the phototransistor peaks. */
export const BEST_DISTANCE = 2.5;

/**
 * Share of the peak coupling reached at `d` mm: the LED and the
 * phototransistor look slightly sideways, so their beams only overlap from
 * about 1 mm; past the peak the reflected light falls roughly with d^1,6.
 */
export function distanceFactor(d: number): number {
  if (d <= 0) return 0;
  if (d <= BEST_DISTANCE) {
    const u = d / BEST_DISTANCE;
    return u * u * (3 - 2 * u);
  }
  return Math.pow(BEST_DISTANCE / d, 1.6);
}

const coupling = (params: Record<string, ParamValue>) =>
  num(params, 'peakCtr') * num(params, 'reflectance') * distanceFactor(num(params, 'distance'));

/**
 * Reflective infrared sensor (the kind on line-follower bars and obstacle
 * modules): an infrared LED and a phototransistor side by side, looking at
 * the same spot of the floor. The collector current is the LED current
 * times a coupling that depends on how much the surface reflects and how far
 * it is, plus the current from ambient infrared (sunlight). Typical values:
 * about 1 mA of collector current with 10 mA in the LED over white paper at
 * a few millimetres, and a few percent of that over black tape.
 */
export default defineDevice({
  info: {
    type: 'reflective-sensor',
    label: 'Sensor infravermelho refletivo',
    terminals: 'fixed',
    pins: [
      { name: 'a', offset: [-3, -1], label: 'ânodo do LED infravermelho' },
      { name: 'k', offset: [-3, 1], label: 'cátodo do LED infravermelho' },
      { name: 'c', offset: [3, -1], label: 'coletor do fototransistor' },
      { name: 'e', offset: [3, 1], label: 'emissor do fototransistor' },
    ],
    params: {
      reflectance: {
        default: 0.9,
        label: 'Superfície embaixo do sensor (refletância)',
        min: 0,
        max: 1,
        options: [
          { value: 0.9, label: 'Papel branco' },
          { value: 0.45, label: 'Cinza' },
          { value: 0.2, label: 'Madeira escura' },
          { value: 0.05, label: 'Fita isolante preta' },
        ],
      },
      distance: { default: 3, label: 'Altura do sensor sobre o chão', unit: 'mm', min: 0, max: 40 },
      ambient: {
        default: 0,
        label: 'Corrente causada pela luz ambiente (infravermelho do sol)',
        unit: 'A',
        min: 0,
      },
      peakCtr: {
        default: 0.15,
        label: 'Acoplamento máximo (papel ideal na melhor altura)',
        min: 0,
      },
      imax: { default: 0.06, label: 'Corrente máxima do LED', unit: 'A', min: 1e-3 },
    },
    readouts: ['ledCurrent', 'ic', 'vce', 'burned', 'reflectance', 'distance'],
    readoutInfo: {
      ledCurrent: { label: 'Corrente no LED infravermelho', unit: 'A' },
      ic: { label: 'Corrente do fototransistor', unit: 'A' },
      vce: { label: 'Tensão coletor-emissor', unit: 'V' },
      burned: { label: 'LED queimado' },
      reflectance: { label: 'Refletância da superfície' },
      distance: { label: 'Altura sobre o chão', unit: 'mm' },
    },
  },
  create({ id, params, pins: [a, k, c, e], node }) {
    const led = new DiodeCore(a, k, node);
    led.configure({
      is: 0.02 / Math.expm1((LED_VF - 0.02 * LED_RS) / (LED_N * VT)),
      n: LED_N,
      rs: LED_RS,
      bv: 5,
      ibv: 1e-5,
    });
    let heat = 0;
    let ic = 0;
    /** Saturation of the output (0…1) and its slope, for vce ≥ 0; tiny reverse leakage. */
    const saturation = (vce: number) => {
      if (vce <= 0) return { f: (vce / V_SAT) * 1e-3, df: 1e-3 / V_SAT };
      const t = Math.tanh(vce / V_SAT);
      return { f: t, df: (1 - t * t) / V_SAT };
    };
    return {
      nonlinear: true,
      beginSolve: () => led.begin(),
      stamp(m, step, x) {
        const lin = led.stamp(m, step.nl, x);
        const ctr = coupling(params);
        const iAmb = num(params, 'ambient');
        const iLed = lin ? Math.max(0, lin.i) : 0;
        const gLed = lin && lin.i > 0 ? lin.g : 0;
        const vce = x.v(c) - x.v(e);
        const s = saturation(vce);
        // Ic = CTR·I_LED(v_led)·f(vce), linearized in v_led (at the junction) and vce.
        const dLed = ctr * gLed * s.f;
        const dVce = ctr * iLed * s.df;
        m.transconductance(c, e, led.mid, k, dLed);
        m.transconductance(c, e, c, e, dVce);
        m.transconductance(c, e, c, e, iAmb * s.df);
        m.current(
          c,
          e,
          (ctr * iLed + iAmb) * s.f - dLed * (lin?.v ?? 0) - (dVce + iAmb * s.df) * vce,
        );
        // Keeps the output defined when the LED is off.
        m.conductance(c, e, 1e-9);
      },
      stampAc(m, _ctx, op) {
        led.stampAc(m, op);
        const vj = op.v(led.mid) - op.v(k);
        const j = led.junction.at(vj);
        const s = saturation(op.v(c) - op.v(e));
        const ctr = coupling(params);
        m.transconductance(c, e, led.mid, k, j.i > 0 ? ctr * j.g * s.f : 0);
        m.admittance(c, e, (ctr * Math.max(0, j.i) + num(params, 'ambient')) * s.df + 1e-9);
      },
      update(step, x, ctx) {
        led.update(x, ctx.commit);
        const vce = x.v(c) - x.v(e);
        ic =
          (coupling(params) * Math.max(0, led.current) + num(params, 'ambient')) *
            saturation(vce).f +
          1e-9 * vce;
        if (!ctx.commit || led.failure) return;
        heat = relax(heat, led.current ** 2, step.dt, 0.1);
        const imax = num(params, 'imax');
        if (heat >= (K_BURN * imax) ** 2) {
          led.failure = 'open';
          ctx.emit(
            'damaged',
            `O LED infravermelho do sensor ${id} queimou: corrente de ${formatSI(Math.abs(led.current), 'A')}, máximo ${formatSI(imax, 'A')}.`,
          );
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        out[0] = led.current;
        out[1] = -led.current;
        out[2] = ic;
        out[3] = -ic;
      },
      readouts(x, out) {
        out('ledCurrent', led.current);
        out('ic', ic);
        out('vce', x.v(c) - x.v(e));
        out('burned', led.failure === 'open');
        out('reflectance', num(params, 'reflectance'));
        out('distance', num(params, 'distance'));
      },
      reset() {
        led.reset();
        heat = ic = 0;
      },
    };
  },
});
