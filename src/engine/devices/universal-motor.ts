import { defineDevice, num, str, TWO_PINS } from '../device';
import { AMBIENT_C, R_OPEN } from '../models/constants';
import { implicitStep, type Shaft } from '../models/mechanics';

/** Series resistance added by brushes worn to the end of their springs (Ω). */
const R_WORN = 14;
/** Sparking at the commutator, 0 to 1, at rated current: good and worn brushes. */
const SPARK = { good: 0.08, worn: 0.9 };
/** Below this speed an energized motor is stalled (rad/s). */
const STALL = 5;

/**
 * Universal (AC series) motor, as in blenders, drills and vacuum cleaners:
 * field and armature in series through the brushes. The torque goes with the
 * square of the current and the back EMF with current times speed, so for
 * phasors it is an impedance R + k·ω + jX whose real part grows with the
 * speed: unloaded it runs away until friction and air stop it, stalled it
 * draws a large current. `field` multiplies the field turns: the tapped
 * winding behind the speed keys of a blender (more turns, slower).
 */
export default defineDevice({
  info: {
    type: 'universal-motor',
    label: 'Motor universal',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      resistance: { default: 9, label: 'Resistência total', unit: 'Ω', min: 0.1 },
      inductance: { default: 0.03, label: 'Indutância total', unit: 'H', min: 1e-5 },
      k: { default: 0.012, label: 'Constante do motor', unit: 'N·m/A²', min: 1e-5 },
      field: { default: 1, label: 'Espiras do campo (1 = velocidade máxima)', min: 0.5, max: 4 },
      inertia: { default: 8e-5, label: 'Inércia do rotor e da carga', unit: 'kg·m²', min: 1e-7 },
      friction: { default: 0.01, label: 'Atrito dos mancais', unit: 'N·m', min: 0 },
      windage: {
        default: 1.4e-8,
        label: 'Arrasto do ar na ventoinha (cresce com ω²)',
        unit: 'N·m·s²',
        min: 0,
      },
      fanLoad: {
        default: 0,
        label: 'Carga que cresce com ω² (líquido no copo)',
        unit: 'N·m·s²',
        min: 0,
      },
      load: { default: 0, label: 'Carga constante no eixo', unit: 'N·m', min: 0 },
      brushes: {
        default: 'good',
        label: 'Escovas',
        options: [
          { value: 'good', label: 'Boas' },
          { value: 'worn', label: 'Gastas' },
          { value: 'gone', label: 'Sem contato' },
        ],
      },
      heatCapacity: { default: 180, label: 'Capacidade térmica', unit: 'J/K', min: 1 },
      loss: { default: 2.6, label: 'Perda de calor, girando', unit: 'W/K', min: 0.01 },
    },
    readouts: [
      'current',
      'voltage',
      'power',
      'rpm',
      'torque',
      'shaftPower',
      'temperature',
      'sparks',
      'stalled',
      'field',
    ],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência elétrica', unit: 'W' },
      rpm: { label: 'Rotação', unit: 'rpm' },
      torque: { label: 'Torque do motor', unit: 'N·m' },
      shaftPower: { label: 'Potência no eixo', unit: 'W' },
      temperature: { label: 'Temperatura do enrolamento', unit: '°C' },
      sparks: { label: 'Faísca nas escovas (0 a 1)' },
      stalled: { label: 'Travado (energizado e parado)' },
      field: { label: 'Espiras do campo em uso' },
    },
  },
  analyses: ['dc', 'quasi-static'],
  create({ params, pins: [a, b] }) {
    let current = 0;
    let squared = 0;
    let volts2 = 0;
    let torque = 0;
    let temperature = AMBIENT_C;
    let reactance = 0;
    const shaft: Shaft = {
      speed: 0,
      get inertia() {
        return num(params, 'inertia');
      },
      torqueAt: (w) => torqueAt(w),
      get coulomb() {
        return num(params, 'friction');
      },
      viscous: 0,
      driven: false,
    };
    const brushes = () => str(params, 'brushes');
    const k = () => num(params, 'k') * num(params, 'field');
    // About half of the resistance and most of the inductance are in the field.
    const series = () =>
      brushes() === 'gone'
        ? R_OPEN
        : num(params, 'resistance') * (0.5 + 0.5 * num(params, 'field')) +
          (brushes() === 'worn' ? R_WORN : 0);
    const inductance = () => num(params, 'inductance') * num(params, 'field') ** 2;
    const real = (w: number) => Math.max(series() + k() * w, 0.1);
    /** Torque at speed w with the terminal voltage of the last solve held. */
    function torqueAt(w: number) {
      return (k() * volts2) / (real(w) ** 2 + reactance ** 2);
    }
    return {
      exposes: {
        shaft,
        heat: {
          get temperature() {
            return temperature;
          },
        },
      },
      stamp(m) {
        m.conductance(a, b, 1 / real(shaft.speed));
      },
      stampAc(m, ctx) {
        reactance = ctx.omega * inductance();
        const r = real(shaft.speed);
        const d = r * r + reactance * reactance;
        m.admittance(a, b, r / d, -reactance / d);
      },
      update(step, x, ctx) {
        const dc = x.v(a) - x.v(b);
        current = dc / real(shaft.speed);
        const ac = step.ac;
        if (!ac) reactance = 0;
        const re = ac ? ac.re(a) - ac.re(b) : 0;
        const im = ac ? ac.im(a) - ac.im(b) : 0;
        volts2 = dc * dc + re * re + im * im;
        const z2 = real(shaft.speed) ** 2 + reactance ** 2;
        squared = volts2 / z2;
        torque = k() * squared;
        if (!ctx.commit || step.dt <= 0) return;
        const heat = squared * series();
        shaft.speed = implicitStep(
          shaft.speed,
          shaft.inertia,
          step.dt,
          (w) => torqueAt(w) - (num(params, 'windage') + num(params, 'fanLoad')) * w * Math.abs(w),
          () => num(params, 'friction') + num(params, 'load'),
          3000,
        );
        // The fan on the shaft cools the winding; stopped, it barely loses heat.
        const g = num(params, 'loss') * (0.15 + 0.85 * Math.min(1, shaft.speed / 800));
        const c = num(params, 'heatCapacity') / step.dt;
        temperature = (c * temperature + heat + g * ctx.ambient) / (c + g);
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        const worn = brushes() === 'worn';
        const running = squared > 0.01 && shaft.speed > STALL;
        out('rpm', (shaft.speed * 30) / Math.PI);
        out('torque', torque);
        out('shaftPower', torque * shaft.speed);
        out('temperature', temperature);
        out(
          'sparks',
          running ? Math.min(1, worn ? SPARK.worn : SPARK.good * Math.sqrt(squared)) : 0,
        );
        out('field', num(params, 'field'));
        out('stalled', squared > 0.5 && shaft.speed < STALL);
      },
      reset() {
        shaft.speed = 0;
        current = squared = volts2 = torque = reactance = 0;
        temperature = AMBIENT_C;
      },
    };
  },
});
