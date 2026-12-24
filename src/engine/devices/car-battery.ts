import { defineDevice, num } from '../device';
import { AMBIENT_C } from '../models/constants';

/** Open-circuit voltage of a rested flooded battery: 11,9 V empty, 12,65 V full (typical). */
const OCV_EMPTY = 11.9;
const OCV_FULL = 12.65;
/**
 * The CCA rating fixes the resistance: at −18 °C a full battery that delivers
 * its CCA must still show 7,2 V, so R(−18 °C) = (12,65 − 7,2) / CCA. At 25 °C
 * it is about 55 % of that, the typical ratio of battery testers (R ≈ 3/CCA).
 */
const R_CCA_COLD = OCV_FULL - 7.2;
const R_CCA_WARM = 4;
const T_COLD = -18;
const COLD_SLOPE = Math.log(R_CCA_COLD / R_CCA_WARM) / (AMBIENT_C - T_COLD);
/** Share of the discharge resistance that answers at once (the rest is polarization). */
const OHMIC_SHARE = 0.65;
/** Polarization capacitance (F). Small on purpose: the voltage settles in seconds, not hours. */
const C_POL = 2;
/** Terminal voltage where the charge acceptance is quoted, and where gassing starts (V). */
const V_ACCEPT = 14.4;
const V_GASSING = 14.6;
/** Slope of the voltage once every extra ampere only splits water (Ω). */
const R_GASSING = 0.05;
/** Above this for a while the battery boils. */
const V_OVERCHARGE = 15.2;
const OVERCHARGE_TIME = 2;

export function openCircuitVoltage(soc: number): number {
  return OCV_EMPTY + (OCV_FULL - OCV_EMPTY) * soc;
}

/** Discharge resistance (Ω) of a battery of real (aged) CCA at a state of charge and temperature. */
export function dischargeResistance(cca: number, soc: number, celsius: number): number {
  const cold = Math.exp(COLD_SLOPE * (AMBIENT_C - celsius));
  const empty = (1 + 0.06 / (soc + 0.02)) / (1 + 0.06 / 1.02);
  return (R_CCA_WARM / cca) * cold * (2 - soc) * empty;
}

/** Current a battery accepts at 14,4 V (A): a trickle when full, tens of amperes when low. */
export function acceptance(capacity: number, soc: number): number {
  return capacity * (0.02 + 0.6 * (1 - soc));
}

/**
 * 12 V lead-acid starting battery: open-circuit voltage from the state of
 * charge, a series resistance from the CCA rating, and a polarization voltage
 * (a capacitance with a resistance across it). The plain `battery` is an EMF
 * with one resistance, which on charge would swallow hundreds of amperes from
 * an alternator; here the polarization resistance is much higher on charge
 * and grows as the battery fills, so a full battery tapers to about an
 * ampere. Fast ripple sees only the series resistance. Teaching model with
 * typical values, not a datasheet.
 */
export default defineDevice({
  info: {
    type: 'car-battery',
    label: 'Bateria automotiva 12 V',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'polo positivo (+)' },
      { name: 'b', offset: [0, 0], label: 'polo negativo (−)' },
    ],
    params: {
      cca: {
        default: 450,
        label: 'Corrente de partida a frio (CCA)',
        unit: 'A',
        min: 50,
        max: 2000,
      },
      capacity: { default: 60, label: 'Capacidade', unit: 'Ah', min: 1, max: 300 },
      soc: { default: 1, label: 'Carga inicial (0 a 1)', min: 0, max: 1 },
      health: {
        default: 1,
        label: 'Saúde (fração do CCA que ainda entrega)',
        min: 0.02,
        max: 1,
      },
      temperature: {
        default: AMBIENT_C,
        label: 'Temperatura da bateria',
        unit: '°C',
        min: -30,
        max: 60,
      },
      timeFactor: {
        default: 1,
        label: 'Aceleração do tempo na conta da carga',
        min: 1,
        max: 1e6,
      },
    },
    readouts: ['current', 'voltage', 'power', 'soc', 'restVoltage', 'overcharging'],
    readoutInfo: {
      current: { label: 'Corrente fornecida (negativa: carregando)', unit: 'A' },
      voltage: { label: 'Tensão nos polos', unit: 'V' },
      power: { label: 'Potência fornecida', unit: 'W' },
      soc: { label: 'Estado de carga (0 a 1)' },
      restVoltage: { label: 'Tensão em repouso', unit: 'V' },
      overcharging: { label: 'Sobrecarga (fervendo)' },
    },
  },
  referencePin: 'b',
  source: true,
  create({ id, params, pins: [a, b], branch }) {
    const br = branch(); // charging current, a → b inside the battery
    let soc = num(params, 'soc');
    let vp0 = 0; // polarization voltage at the last step (> 0 on charge)
    let vp = 0;
    let i = 0;
    let overTime = 0;
    let overcharging = false;

    const rDischarge = () =>
      dischargeResistance(
        num(params, 'cca') * num(params, 'health'),
        soc,
        num(params, 'temperature'),
      );
    const rSeries = () => rDischarge() * OHMIC_SHARE;
    /** Polarization branch at one voltage: i = g·vp + i0. */
    const polarization = (v: number): { g: number; i0: number } => {
      if (v <= 0) return { g: 1 / (rDischarge() * (1 - OHMIC_SHARE)), i0: 0 };
      const ocv = openCircuitVoltage(soc);
      const g = acceptance(num(params, 'capacity') * num(params, 'health'), soc) / (V_ACCEPT - ocv);
      const knee = V_GASSING - ocv;
      if (v <= knee) return { g, i0: 0 };
      return { g: g + 1 / R_GASSING, i0: -knee / R_GASSING };
    };
    /** Polarization voltage for a charging current, by region (each is linear). */
    const solve = (current: number, dt: number) => {
      const gc = dt > 0 ? C_POL / dt : 0;
      const drive = current + gc * vp0;
      let region = polarization(drive);
      let v = (drive - region.i0) / (gc + region.g);
      if (drive > 0) {
        region = polarization(v);
        v = (drive - region.i0) / (gc + region.g);
      }
      return { v, slope: 1 / (gc + region.g) };
    };

    return {
      nonlinear: true,
      stamp(m, step, x) {
        const now = x.x[br];
        const p = solve(now, step.dt);
        // V(a) − V(b) − (Rs + dvp/di)·i = OCV + (vp − i·dvp/di)
        const e = openCircuitVoltage(soc) + p.v - p.slope * now;
        m.branch(br, a, b, e * step.nl.sourceScale, rSeries() + p.slope);
      },
      stampAc(m, ctx) {
        m.branch(br, a, b, ctx.source === ctx.id ? 1 : 0, 0, rSeries());
      },
      update(step, x, ctx) {
        i = x.x[br];
        vp = solve(i, step.dt).v;
        if (!ctx.commit || step.dt <= 0) return;
        vp0 = vp;
        const ah = (i * step.dt * num(params, 'timeFactor')) / 3600;
        soc = Math.min(1, Math.max(0, soc + ah / num(params, 'capacity')));
        const v = x.v(a) - x.v(b);
        overTime = v > V_OVERCHARGE ? overTime + step.dt : 0;
        const over = overTime > OVERCHARGE_TIME;
        if (over && !overcharging)
          ctx.emit(
            'warning',
            `A bateria ${id} está em sobrecarga: acima de 15,2 V ela ferve, perde água e solta hidrogênio.`,
          );
        overcharging = over;
      },
      pinCurrents(_x, out) {
        out[0] = i;
        out[1] = -i;
      },
      readouts(_x, out) {
        out('soc', soc);
        out('restVoltage', openCircuitVoltage(soc));
        out('overcharging', overcharging);
      },
      paramChanged(name) {
        if (name === 'soc') {
          soc = num(params, 'soc');
          vp0 = 0;
        }
      },
      reset() {
        soc = num(params, 'soc');
        vp0 = vp = i = overTime = 0;
        overcharging = false;
      },
    };
  },
});
