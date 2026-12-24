import { defineDevice, num } from '../device';
import { formatSI } from '../messages';

/** Insulation of the return input (Ω): it only looks at the voltage. */
const R_SENSE = 10e6;
/** Between pulses the output rests on the secondary winding (Ω). */
const R_REST = 2000;
/** The pulse is over when the stored charge falls below this fraction. */
const PULSE_END = 0.01;

/**
 * Security-fence energizer. Every `interval` it releases the energy stored in
 * a capacitor as one short high-voltage pulse on `out`, and looks for the
 * pulse at the other end of the fence, on `ret`. A pulse that does not come
 * back (cut wire, wire to earth, someone holding it) sets the alarm.
 *
 * Simplified: the capacitor, referred to the high-voltage side of the
 * transformer, behind the resistance of the winding, plus the internal load
 * that ends the pulse when nothing touches the fence.
 */
export default defineDevice({
  info: {
    type: 'fence-energizer',
    label: 'Eletrificador de cerca',
    terminals: 'fixed',
    pins: [
      { name: 'out', offset: [5, -2], label: 'saída de alta tensão' },
      { name: 'ret', offset: [5, 0], label: 'retorno de alta tensão' },
      { name: 'gnd', offset: [5, 2], label: 'aterramento' },
    ],
    params: {
      voltage: { default: 9000, label: 'Pico sem carga', unit: 'V', min: 100, max: 15000 },
      energy: { default: 0.5, label: 'Energia por pulso', unit: 'J', min: 0.01, max: 5 },
      resistance: { default: 2000, label: 'Resistência interna', unit: 'Ω', min: 10, max: 1e5 },
      bleed: { default: 20000, label: 'Carga interna', unit: 'Ω', min: 1000, max: 1e6 },
      interval: { default: 1.2, label: 'Intervalo entre pulsos', unit: 's', min: 1e-3, max: 10 },
      start: { default: 5e-5, label: 'Instante do primeiro pulso', unit: 's', min: 0 },
      threshold: { default: 0.4, label: 'Retorno mínimo (fração do pico)', min: 0.05, max: 0.95 },
    },
    readouts: ['peak', 'returnPeak', 'peakCurrent', 'delivered', 'pulses', 'alarm'],
    readoutInfo: {
      peak: { label: 'Pico na saída (último pulso)', unit: 'V' },
      returnPeak: { label: 'Pico que voltou (último pulso)', unit: 'V' },
      peakCurrent: { label: 'Pico de corrente (último pulso)', unit: 'A' },
      delivered: { label: 'Energia entregue à cerca (último pulso)', unit: 'J' },
      pulses: { label: 'Pulsos' },
      alarm: { label: 'Alarme da cerca' },
    },
  },
  referencePin: 'gnd',
  analyses: ['transient'],
  create({ params, pins: [out, ret, gnd] }) {
    let charge = 0; // Voltage left in the store (V, high-voltage side).
    let firing = false;
    let nextAt = num(params, 'start');
    let pulses = 0;
    let alarm = false;
    let live = { peak: 0, ret: 0, current: 0, joules: 0 };
    let last = { ...live };
    let current = 0;
    let sense = 0;
    const cap = () => (2 * num(params, 'energy')) / num(params, 'voltage') ** 2;
    const g = () => 1 / (firing ? num(params, 'resistance') : R_REST);
    const gBleed = () => 1 / num(params, 'bleed');

    const finish = (emit: (message: string) => void) => {
      firing = false;
      charge = 0;
      last = live;
      const missing = last.ret < num(params, 'threshold') * num(params, 'voltage');
      if (missing && !alarm)
        emit(
          `O eletrificador disparou o alarme: o pulso voltou com ${formatSI(last.ret, 'V')}, pouco para uma cerca inteira.`,
        );
      alarm = missing;
    };

    return {
      stamp(m, step) {
        m.conductance(out, gnd, g() + gBleed());
        if (firing) m.current(gnd, out, charge * g() * step.nl.sourceScale);
        m.conductance(ret, gnd, 1 / R_SENSE);
      },
      update(step, x, ctx) {
        const v = x.v(out) - x.v(gnd);
        const source = ((firing ? charge : 0) - v) * g();
        current = source - v * gBleed();
        sense = (x.v(ret) - x.v(gnd)) / R_SENSE;
        if (!ctx.commit || step.dt <= 0) return;
        if (firing) {
          live.peak = Math.max(live.peak, v);
          live.ret = Math.max(live.ret, x.v(ret) - x.v(gnd));
          live.current = Math.max(live.current, current);
          live.joules += v * current * step.dt;
          charge -= (source * step.dt) / cap();
          if (charge < PULSE_END * num(params, 'voltage')) {
            finish((message) => ctx.emit('warning', message));
            ctx.discontinuity();
          }
        }
        if (step.t >= nextAt - step.dt / 2) {
          if (firing) finish((message) => ctx.emit('warning', message));
          firing = true;
          charge = num(params, 'voltage');
          live = { peak: 0, ret: 0, current: 0, joules: 0 };
          pulses += 1;
          nextAt += num(params, 'interval');
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, pins) {
        pins[0] = -current;
        pins[1] = sense;
        pins[2] = current - sense;
      },
      readouts(_x, put) {
        put('peak', last.peak);
        put('returnPeak', last.ret);
        put('peakCurrent', last.current);
        put('delivered', last.joules);
        put('pulses', pulses);
        put('alarm', alarm);
      },
      reset() {
        charge = current = sense = pulses = 0;
        firing = alarm = false;
        nextAt = num(params, 'start');
        live = { peak: 0, ret: 0, current: 0, joules: 0 };
        last = { ...live };
      },
    };
  },
});
