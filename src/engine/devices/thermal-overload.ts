import { acSquared, bool, defineDevice, num } from '../device';
import { formatSI } from '../messages';
import { relax } from '../models/filters';
import type { Actuator } from '../models/mechanics';

/** Resistance of each heater in series with a phase (Ω). */
const R_HEATER = 0.02;
/**
 * Thermal time constant (s): with the trip point at 1,05 × the setting, a
 * locked motor (about 7,2 × the setting) trips in 7 s, as trip class 10 asks,
 * and 1,5 × trips in under 4 minutes.
 */
const TAU = 325;
/** Heat (in units of setting²) at which it trips, and below which it can be reset. */
const TRIP_AT = 1.05 ** 2;
const RESET_AT = 0.7;
/** With a phase missing the differential mechanism trips sooner: extra heat factor. */
const UNBALANCE = 1.3;
/** A phase below this fraction of the largest one counts as missing. */
const MISSING = 0.3;

/**
 * Three-phase thermal overload relay: a bimetal and heater in series with
 * each phase. It does not open the phases; it moves the 95-96 (NF) and 97-98
 * (NA) contacts (`linked-contact` elements with `of` = this id), which the
 * control circuit uses to drop the contactor. Manual reset, only after cooling.
 */
export default defineDevice({
  info: {
    type: 'thermal-overload',
    label: 'Relé térmico',
    terminals: 'fixed',
    pins: [
      { name: 'l1', offset: [-5, -2], label: '1/L1' },
      { name: 'l2', offset: [0, -2], label: '3/L2' },
      { name: 'l3', offset: [5, -2], label: '5/L3' },
      { name: 't1', offset: [-5, 2], label: '2/T1' },
      { name: 't2', offset: [0, 2], label: '4/T2' },
      { name: 't3', offset: [5, 2], label: '6/T3' },
    ],
    params: {
      setting: { default: 3, label: 'Corrente ajustada', unit: 'A', min: 0.1 },
      timeScale: { default: 1, label: 'Aceleração do tempo térmico', min: 1, max: 100 },
      reset: { default: false, label: 'Botão de rearme apertado' },
    },
    readouts: ['current', 'heat', 'tripped'],
    readoutInfo: {
      current: { label: 'Corrente (a maior das fases)', unit: 'A' },
      heat: { label: 'Aquecimento dos bimetais (1 = desarma)' },
      tripped: { label: 'Desarmado' },
    },
  },
  create({ id, params, pins, branch }) {
    const [l1, l2, l3, t1, t2, t3] = pins as [number, number, number, number, number, number];
    const paths = [
      [l1, t1],
      [l2, t2],
      [l3, t3],
    ] as const;
    const br = [branch(), branch(), branch()] as const;
    const iDc = [0, 0, 0];
    let max = 0;
    let heat = 0;
    let tripped = false;
    const actuator: Actuator = {
      get active() {
        return tripped;
      },
    };
    return {
      exposes: { actuator },
      stamp(m) {
        paths.forEach(([p, n], k) => m.branch(br[k]!, p, n, 0, R_HEATER));
      },
      stampAc(m) {
        paths.forEach(([p, n], k) => m.branch(br[k]!, p, n, 0, 0, R_HEATER, 0));
      },
      update(step, x, ctx) {
        for (let k = 0; k < 3; k++) iDc[k] = x.x[br[k]!]!;
        const rms = iDc.map((i, k) => Math.sqrt(i * i + acSquared(step, k)));
        max = Math.max(...rms);
        if (!ctx.commit || step.dt <= 0) return;
        const setting = num(params, 'setting');
        const unbalanced = max > 0.5 * setting && Math.min(...rms) < MISSING * max;
        const target = (max / setting) ** 2 * (unbalanced ? UNBALANCE : 1);
        heat = relax(heat, target, step.dt * num(params, 'timeScale'), TAU);
        if (!tripped && heat >= TRIP_AT) {
          tripped = true;
          ctx.emit(
            'tripped',
            unbalanced
              ? `O relé térmico ${id} desarmou: falta uma fase e as outras passaram a puxar ${formatSI(max, 'A')}.`
              : `O relé térmico ${id} desarmou por sobrecarga: ${formatSI(max, 'A')}, ajustado em ${formatSI(setting, 'A')}.`,
          );
          ctx.discontinuity();
        } else if (tripped && bool(params, 'reset') && heat < RESET_AT) {
          tripped = false;
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        for (let k = 0; k < 3; k++) {
          out[k] = iDc[k]!;
          out[k + 3] = -iDc[k]!;
        }
      },
      readouts(_x, out) {
        out('current', max);
        out('heat', Math.min(1, heat / TRIP_AT));
        out('tripped', tripped);
      },
      reset() {
        iDc.fill(0);
        max = heat = 0;
        tripped = false;
      },
    };
  },
});
