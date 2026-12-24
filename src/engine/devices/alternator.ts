import { bool, defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';
import { DiodeCore } from '../models/diode';
import { relax } from '../models/filters';

/** Claw-pole rotor of a typical car alternator: 12 poles. */
export const POLE_PAIRS = 6;
/** Peak flux linkage of a phase at full field (V·s): sets the speed where charging begins. */
const FLUX = 0.01;
/** The bridge turns phase current into 3/π of direct current; the rated one is quoted at 6.000 rpm. */
const AC_TO_DC = 3 / Math.PI;
const RATED_MARGIN = 1.1;
/** Winding resistance of a 90 A machine (Ω); it scales with the inverse of the rating. */
const PHASE_R = 0.03;
/** Press-fit rectifier diodes: about 0,9 V at 50 A. */
const DIODE = { is: 1e-9, n: 1.4, rs: 0.0015 };
const DIODE_DROP = 0.9;
/** Full field for this error between the set point and the terminal (V): the regulator's droop. */
const DROOP = 0.25;
/** The regulator reads the terminal through a filter, so it does not chase the ripple (s). */
const SENSE_TAU = 0.002;
/** Inside of the lamp terminal, to the case or to B+ (Ω). */
const R_LAMP_TERMINAL = 5;
/** Lamp terminal voltage that wakes the regulator (V). */
const WAKE = 0.3;
/** Peak phase voltage that tells the regulator the rotor is turning (V, at full field). */
const TURNING = 5;
/** A slipping belt turns the pulley at this fraction of its speed. */
const BELT_SLIP = 0.6;
/**
 * Output left with a failed diode, against a healthy bridge, for the average
 * model (measured on the waveform model: devices.test alternator.test.ts).
 */
export const FAULT_OUTPUT = { 'diodo-aberto': 0.66, 'diodo-curto': 0.5 } as const;

export type AlternatorFault =
  'nenhum' | 'diodo-aberto' | 'diodo-curto' | 'sem-campo' | 'campo-total' | 'correia';

/**
 * Greatest direct current of a machine with a diode bridge into a (nearly)
 * constant voltage. With continuous conduction the bridge looks like a
 * resistance to each phase, whose voltage has a fundamental of (2/π)·(V +
 * 2·Vd) in phase with the current: E² = (V1 + R·I)² + (ωL·I)². At high speed
 * E and ωL grow together, so the current flattens at Ψ/L: the machine limits itself.
 */
export function outputCurrent(
  omega: number,
  field: number,
  v: number,
  l: number,
  r: number,
): number {
  const e = omega * FLUX * field;
  const v1 = (2 / Math.PI) * (Math.max(v, 0) + 2 * DIODE_DROP);
  if (e <= v1) return 0;
  const x = omega * l;
  const z2 = r * r + x * x;
  const i = (-v1 * r + Math.sqrt(v1 * v1 * r * r + z2 * (e * e - v1 * v1))) / z2;
  return AC_TO_DC * i;
}

/**
 * Car alternator with its rectifier and regulator. The rotor is an
 * electromagnet: the regulator sets its current (the field, 0 to 1) to hold
 * B+ at the set point, whatever the speed and the load.
 *
 * Two levels of detail with the same parameters. In the transient analysis
 * the three phases are real: a sinusoidal EMF behind the leakage inductance
 * and resistance of each winding, in star, into six diodes, so B+ shows the
 * six pulses per electrical turn and a failed diode shows its gap. In the DC
 * analysis (seconds of car time) the bridge is its average (`outputCurrent`).
 *
 * The lamp terminal (L, or D+) is the dashboard lamp's way to ground while
 * there is no charge, and goes to B+ when there is, so the lamp sees no
 * voltage and goes out. With `excitation: 'lampada'` the regulator only wakes
 * up through that lamp, as in the classic circuit. Typical figures of a 90 A
 * machine (about half the rating at idle).
 */
export default defineDevice({
  info: {
    type: 'alternator',
    label: 'Alternador',
    terminals: 'fixed',
    pins: [
      { name: 'bplus', offset: [0, -4], label: 'B+ (saída para a bateria)' },
      { name: 'lamp', offset: [-4, -1], label: 'L ou D+ (lâmpada do painel)' },
      { name: 'case', offset: [0, 4], label: 'carcaça (massa)' },
    ],
    params: {
      engineRpm: {
        default: 850,
        label: 'Rotação do motor a combustão',
        unit: 'rpm',
        min: 0,
        max: 8000,
      },
      pulley: { default: 2.7, label: 'Relação entre as polias', min: 0.5, max: 5 },
      rated: { default: 90, label: 'Corrente nominal', unit: 'A', min: 10, max: 400 },
      setpoint: {
        default: 14.2,
        label: 'Tensão pedida ao regulador',
        unit: 'V',
        min: 10,
        max: 16,
      },
      excitation: {
        default: 'interna',
        label: 'Como o regulador acorda',
        options: [
          { value: 'interna', label: 'Sozinho, quando o rotor gira' },
          { value: 'lampada', label: 'Pela lâmpada do painel' },
        ],
      },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'diodo-aberto', label: 'Um diodo aberto' },
          { value: 'diodo-curto', label: 'Um diodo em curto' },
          { value: 'sem-campo', label: 'Escovas gastas (sem campo)' },
          { value: 'campo-total', label: 'Regulador travado no máximo' },
          { value: 'correia', label: 'Correia patinando' },
        ],
      },
      fieldTime: {
        default: 0.1,
        label: 'Constante de tempo do rotor',
        unit: 's',
        min: 1e-4,
        max: 1,
      },
      connected: { default: true, label: 'Cabo do B+ ligado' },
    },
    readouts: ['current', 'voltage', 'field', 'rpm', 'charging', 'frequency', 'maxCurrent'],
    readoutInfo: {
      current: { label: 'Corrente fornecida pelo B+', unit: 'A' },
      voltage: { label: 'Tensão no B+', unit: 'V' },
      field: { label: 'Campo do rotor (0 a 1)' },
      rpm: { label: 'Rotação do alternador', unit: 'rpm' },
      charging: { label: 'Gerando' },
      frequency: { label: 'Frequência de cada fase', unit: 'Hz' },
      maxCurrent: { label: 'Corrente máxima nesta rotação', unit: 'A' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ params, pins: [bp, lamp, cs], branch, node, analysis }) {
    const waves = analysis === 'transient';
    // Waveform model: phase nodes, star point, winding currents and the bridge.
    const phases = waves ? [node(), node(), node()] : [];
    const star = waves ? node() : -1;
    const brs = waves ? [branch(), branch(), branch()] : [];
    const out = node(); // cathodes of the bridge, before the B+ stud
    const high = phases.map((p) => new DiodeCore(p, out, node));
    const low = phases.map((p) => new DiodeCore(cs, p, node));
    const diodes = [...high, ...low];
    for (const d of diodes) d.configure(DIODE);
    // Average model: the bridge current as a branch.
    const avg = waves ? -1 : branch();

    let field = 0;
    let angle = 0;
    let sensed = 0;
    let charging = false;
    let i0 = [0, 0, 0];
    let iOut = 0;
    /** Bridge voltage of the last Newton iterate and of the last step (average model). */
    let vIter = 0;
    let vDone = 0;
    let cap = 2;
    let dvLast = 0;

    const fault = () => str(params, 'fault') as AlternatorFault;
    const rpm = () =>
      num(params, 'engineRpm') * num(params, 'pulley') * (fault() === 'correia' ? BELT_SLIP : 1);
    const omega = () => ((rpm() * 2 * Math.PI) / 60) * POLE_PAIRS;
    const inductance = () => (AC_TO_DC * FLUX) / (num(params, 'rated') * RATED_MARGIN);
    const resistance = () => PHASE_R * (90 / num(params, 'rated'));
    const share = () => {
      const f = fault();
      return f === 'diodo-aberto' || f === 'diodo-curto' ? FAULT_OUTPUT[f] : 1;
    };
    const limit = (v: number, f = 1) =>
      share() * outputCurrent(omega(), f, v, inductance(), resistance());
    const gOut = () => (bool(params, 'connected') ? 1e4 : 1 / R_OPEN);
    const gLamp = 1 / R_LAMP_TERMINAL;
    const setFailures = () => {
      const f = fault();
      diodes.forEach((d) => (d.failure = undefined));
      if (high[0])
        high[0].failure = f === 'diodo-aberto' ? 'open' : f === 'diodo-curto' ? 'short' : undefined;
    };
    setFailures();
    /** EMF of phase k at a rotor angle (electrical). */
    const emf = (k: number, theta: number) =>
      omega() * FLUX * field * Math.sin(theta - (k * 2 * Math.PI) / 3);

    return {
      nonlinear: true,
      beginSolve: () => {
        vIter = vDone;
        cap = 2;
        dvLast = 0;
        diodes.forEach((d) => d.begin());
      },
      stamp(m, step, x) {
        m.conductance(out, bp, gOut());
        m.conductance(lamp, charging ? bp : cs, gLamp);
        if (waves) {
          const theta = angle + omega() * step.dt;
          const k = step.dt > 0 ? inductance() / step.dt : 1e6;
          // Star → phase: V(star) − V(phase) + e = R·i + L·di/dt (backward Euler damps the
          // ringing the trapezoidal rule leaves at every commutation).
          brs.forEach((b, j) =>
            m.branch(
              b,
              star,
              phases[j]!,
              -emf(j, theta) * step.nl.sourceScale - k * i0[j]!,
              resistance() + k,
            ),
          );
          for (const d of diodes) d.stamp(m, step.nl, x);
          return;
        }
        // Average: a current from the case to the output that follows the voltage.
        // Bounded Newton step, halved each time it turns back: the current curve
        // has a kink at cut-off that plain Newton would jump across forever.
        let v = x.v(out) - x.v(cs);
        const dv = v - vIter;
        if (dv * dvLast < 0) cap /= 2;
        else if (dv * dvLast > 0) cap = Math.min(2, cap * 1.6);
        dvLast = dv;
        if (Math.abs(dv) > cap) {
          v = vIter + Math.sign(dv) * cap;
          step.nl.limited = true;
        }
        vIter = v;
        const h = 1e-3;
        const scale = step.nl.sourceScale;
        const i = scale * limit(v, field);
        const g = Math.min(0, (scale * limit(v + h, field) - i) / h);
        m.add(out, avg, -1);
        m.add(cs, avg, 1);
        // I − g·V = i − g·v
        m.add(avg, avg, 1);
        m.add(avg, out, -g);
        m.add(avg, cs, g);
        m.addRhs(avg, i - g * v);
      },
      update(step, x, ctx) {
        for (const d of diodes) d.update(x, ctx.commit);
        iOut = gOut() * (x.v(out) - x.v(bp));
        if (!ctx.commit || step.dt <= 0) return;
        const dt = step.dt;
        i0 = brs.map((b) => x.x[b]!);
        angle = (angle + omega() * dt) % (2 * Math.PI);
        const v = x.v(out) - x.v(cs);
        vDone = v;
        sensed = waves ? relax(sensed, v, dt, SENSE_TAU) : v;

        const turning = omega() * FLUX > TURNING;
        const lampLive = x.v(lamp) - x.v(cs) > WAKE;
        const awake = str(params, 'excitation') === 'interna' || lampLive || charging;
        const f = fault();
        const wanted =
          f === 'sem-campo' || !turning || !awake
            ? 0
            : f === 'campo-total'
              ? 1
              : Math.min(1, Math.max(0, (num(params, 'setpoint') + DROOP / 2 - sensed) / DROOP));
        field = relax(field, wanted, dt, num(params, 'fieldTime'));
        // The regulator calls it charging while the phases could reach the battery.
        const now = turning && awake && f !== 'sem-campo' && limit(sensed) > 0;
        if (now !== charging) {
          charging = now;
          ctx.discontinuity();
        }
      },
      pinCurrents(x, o) {
        const iLamp = gLamp * (x.v(lamp) - x.v(charging ? bp : cs));
        o[0] = -iOut - (charging ? iLamp : 0);
        o[1] = iLamp;
        o[2] = iOut - (charging ? 0 : iLamp);
      },
      readouts(x, o) {
        o('current', iOut);
        o('voltage', x.v(bp) - x.v(cs));
        o('field', field);
        o('rpm', rpm());
        o('charging', charging);
        o('frequency', omega() / (2 * Math.PI));
        o('maxCurrent', limit(x.v(bp) - x.v(cs)));
      },
      paramChanged(name) {
        if (name === 'fault') setFailures();
      },
      reset() {
        for (const d of diodes) d.reset();
        setFailures();
        field = angle = sensed = iOut = vIter = vDone = 0;
        i0 = [0, 0, 0];
        charging = false;
      },
    };
  },
});
