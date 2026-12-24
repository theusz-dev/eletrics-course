import { bool, defineDevice, num } from '../device';
import { reportHeating } from '../messages';
import { R_OPEN } from '../models/constants';
import { relax } from '../models/filters';
import { ResistiveHeating } from '../models/heating';

/** Pull-in winding (terminal 50 → motor) and hold-in winding (terminal 50 → case) (Ω). */
const R_PULL = 0.35;
const R_HOLD = 1.1;
/** Sum of the two winding currents that moves the plunger from rest (A): about 7,5 V. */
const PULL_IN = 27;
/** Once home, the plunger only lets go below this (A): about 5,5 V on the hold-in winding. */
const DROP_OUT = 5;
/** Plunger travel time, out and back (s). */
const TRAVEL_IN = 0.03;
const TRAVEL_BACK = 0.025;
/** Load torque fades to zero around standstill, so it never drives the engine (rad/s). */
const SMOOTHING = 0.2;
/** Compression strokes: the drag swings by this fraction, twice per crankshaft turn. */
const COMPRESSION = 0.55;
/** Free-running drag of the starter once the engine overruns it (N·m at the crankshaft). */
const FREE_DRAG = 6;
/** The engine must be turned above its starting speed for this long to fire (s). */
const FIRE_TIME = 0.5;
const IDLE_RPM = 850;
const HEAT_TAU = 20;
const RPM = 60 / (2 * Math.PI);

/**
 * Car starter motor with its solenoid and the engine it turns.
 *
 * Solenoid: the pull-in winding (to the motor terminal) and the hold-in
 * winding (to the case) push the plunger together; at the end of its travel
 * it closes the main contact, which shorts the pull-in winding and leaves
 * only the hold-in one. Nothing else is scripted: with a weak battery the
 * motor pulls the voltage down, the hold-in winding lets go, the voltage
 * recovers and the plunger comes back, which is the "tec-tec-tec" of a flat
 * battery. When the key is released the two windings are in series between
 * the motor terminal and the case, their fields cancel, and the plunger returns.
 *
 * Motor: permanent magnets with the gear ratio folded in, so torque, speed
 * and Ke are those of the crankshaft (about 1,1 kW at 200 rpm). The drag of
 * the engine rises and falls with each compression. With `fires`, the engine
 * starts after half a second above `startRpm`; the freewheel then lets the
 * starter spin alone. Typical figures of a small four-cylinder engine.
 */
export default defineDevice({
  info: {
    type: 'starter-motor',
    label: 'Motor de partida',
    terminals: 'fixed',
    pins: [
      { name: 't30', offset: [0, -4], label: 'terminal 30 (cabo grosso da bateria)' },
      { name: 't50', offset: [-4, -1], label: 'terminal 50 (comando da chave)' },
      { name: 'case', offset: [0, 4], label: 'carcaça (massa)' },
    ],
    params: {
      resistance: { default: 0.02, label: 'Resistência do motor', unit: 'Ω', min: 1e-3 },
      ke: {
        default: 0.35,
        label: 'Constante Ke, vista no virabrequim',
        unit: 'V·s/rad',
        min: 1e-3,
      },
      inertia: {
        default: 0.25,
        label: 'Inércia do motor a combustão e do volante',
        unit: 'kg·m²',
        min: 1e-3,
      },
      load: { default: 65, label: 'Torque médio para girar o motor', unit: 'N·m', min: 0 },
      contactResistance: {
        default: 0.0005,
        label: 'Resistência do contato do solenoide',
        unit: 'Ω',
        min: 1e-5,
      },
      ratedCurrent: { default: 105, label: 'Corrente em uso contínuo', unit: 'A', min: 1 },
      startRpm: { default: 120, label: 'Rotação mínima para pegar', unit: 'rpm', min: 1 },
      fires: { default: true, label: 'O motor a combustão pega' },
    },
    readouts: [
      'current',
      'motorVoltage',
      'solenoidCurrent',
      'engaged',
      'clicks',
      'rpm',
      'torque',
      'started',
      'temperature',
      'burned',
    ],
    readoutInfo: {
      current: { label: 'Corrente no cabo grosso (terminal 30)', unit: 'A' },
      motorVoltage: { label: 'Tensão no motor', unit: 'V' },
      solenoidCurrent: { label: 'Corrente no terminal 50', unit: 'A' },
      engaged: { label: 'Contato do solenoide fechado' },
      clicks: { label: 'Batidas do solenoide' },
      rpm: { label: 'Rotação do motor a combustão', unit: 'rpm' },
      torque: { label: 'Torque no virabrequim', unit: 'N·m' },
      started: { label: 'O motor pegou' },
      temperature: { label: 'Temperatura do enrolamento', unit: '°C' },
      burned: { label: 'Queimado (enrolamento aberto)' },
    },
  },
  analyses: ['dc', 'transient'],
  create({ id, params, pins: [t30, t50, cs], branch, node }) {
    const mt = node(); // motor terminal, after the main contact
    const br = branch(); // motor current mt → case
    const w = branch(); // speed at the crankshaft (rad/s)
    const heat = new ResistiveHeating(
      () => num(params, 'resistance') * num(params, 'ratedCurrent') ** 2,
      HEAT_TAU,
    );
    let plunger = 0;
    let engaged = false;
    let energized = false;
    let clicks = 0;
    let angle = 0;
    let w0 = 0;
    let started = false;
    let engineRpm = 0;
    let fireTime = 0;
    let i = 0;
    let iMain = 0;
    let iPull = 0;
    let iHold = 0;

    const r = () => (heat.burned ? R_OPEN : num(params, 'resistance'));
    const gContact = () => (engaged ? 1 / num(params, 'contactResistance') : 1 / R_OPEN);
    const drag = (omega: number) => {
      const mean = started ? FREE_DRAG : num(params, 'load');
      const peak = started ? mean : mean * (1 + COMPRESSION * Math.sin(2 * angle));
      const t = Math.tanh(omega / SMOOTHING);
      return { torque: peak * t, slope: (peak * (1 - t * t)) / SMOOTHING };
    };
    /** Past the freewheel, only the armature turns. */
    const inertia = () => num(params, 'inertia') * (started ? 0.2 : 1);

    return {
      nonlinear: true,
      stamp(m, step, x) {
        const ke = num(params, 'ke');
        m.conductance(t30, mt, gContact());
        m.conductance(t50, mt, 1 / R_PULL);
        m.conductance(t50, cs, 1 / R_HOLD);
        m.branch(br, mt, cs, 0, r());
        m.add(br, w, -ke);
        // J·dω/dt = Ke·i − drag(ω), backward Euler (also in DC: time advances there too).
        const k = step.dt > 0 ? inertia() / step.dt : 1e9;
        const d = drag(x.x[w]);
        m.add(w, w, k + d.slope);
        m.add(w, br, -ke);
        m.addRhs(w, k * w0 - (d.torque - d.slope * x.x[w]));
      },
      update(step, x, ctx) {
        i = x.x[br];
        const vm = x.v(mt);
        iMain = gContact() * (x.v(t30) - vm);
        iPull = (x.v(t50) - vm) / R_PULL;
        iHold = (x.v(t50) - x.v(cs)) / R_HOLD;
        if (!ctx.commit || step.dt <= 0) return;
        const dt = step.dt;
        w0 = x.x[w];
        angle = (angle + w0 * dt) % (2 * Math.PI);

        // Plunger: both windings together, against the return spring.
        const pull = Math.abs(iPull + iHold);
        const wasEnergized = energized;
        energized = energized ? pull > DROP_OUT : pull > PULL_IN;
        if (energized && !wasEnergized && plunger === 0 && started) {
          // A new attempt: the engine was switched off in between.
          started = false;
          fireTime = engineRpm = 0;
        }
        plunger = Math.min(
          1,
          Math.max(0, plunger + (energized ? dt / TRAVEL_IN : -dt / TRAVEL_BACK)),
        );
        const contact = engaged ? plunger > 0.5 : plunger >= 1;
        if (contact !== engaged) {
          engaged = contact;
          if (contact) clicks++;
          ctx.discontinuity();
        }

        // Engine: fires after turning fast enough for a while.
        const rpm = w0 * RPM;
        if (!started) {
          engineRpm = Math.max(0, rpm);
          fireTime = rpm > num(params, 'startRpm') ? fireTime + dt : 0;
          if (bool(params, 'fires') && fireTime > FIRE_TIME) {
            started = true;
            ctx.emit('info', 'O motor pegou. Solte a chave.');
          }
        } else {
          engineRpm = relax(engineRpm, IDLE_RPM, dt, 0.25);
        }
        reportHeating(
          ctx,
          heat.step(r() * i * i, dt),
          `O motor de partida ${id}`,
          heat.power,
          num(params, 'resistance') * num(params, 'ratedCurrent') ** 2,
          'e o enrolamento abriu',
        );
      },
      pinCurrents(_x, out) {
        out[0] = iMain;
        out[1] = iPull + iHold;
        out[2] = -iMain - iPull - iHold;
      },
      readouts(x, out) {
        out('current', iMain);
        out('motorVoltage', x.v(mt) - x.v(cs));
        out('solenoidCurrent', iPull + iHold);
        out('engaged', engaged);
        out('clicks', clicks);
        out('rpm', engineRpm);
        out('torque', num(params, 'ke') * i);
        out('started', started);
        out('temperature', heat.temperature);
        out('burned', heat.burned);
      },
      reset() {
        heat.reset();
        plunger = clicks = angle = w0 = engineRpm = fireTime = 0;
        i = iMain = iPull = iHold = 0;
        engaged = energized = started = false;
      },
    };
  },
});
