import { acSquared, defineDevice, num, str, TWO_PINS } from '../device';
import { formatSI } from '../messages';
import { R_OPEN } from '../models/constants';
import { relax } from '../models/filters';

/** Resistance of the closed disc and its heater (Ω). */
const R_CLOSED = 0.05;
/** The disc snaps back when its heating falls to this fraction of the trip value. */
const RESET = 0.35;

/**
 * Overload protector clipped to a refrigerator compressor: a bimetal disc
 * heated by the current. It opens in seconds with the locked-rotor current,
 * never at the running current, and closes again by itself after a minute or
 * so. That is the "click" of a compressor that tries to start and gives up.
 */
export default defineDevice({
  info: {
    type: 'overload-protector',
    label: 'Protetor térmico do compressor',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      rating: { default: 1.9, label: 'Maior corrente sem abrir', unit: 'A', min: 0.05 },
      tau: { default: 25, label: 'Constante de tempo do disco', unit: 's', min: 0.1 },
      fault: {
        default: 'none',
        label: 'Defeito',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'open', label: 'Aberto (não fecha)' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'closed', 'heat', 'trips'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão entre os terminais', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      closed: { label: 'Fechado' },
      heat: { label: 'Aquecimento do disco (1 = abre)' },
      trips: { label: 'Vezes que abriu' },
    },
  },
  create({ id, params, pins: [a, b] }) {
    let heat = 0;
    let tripped = false;
    let trips = 0;
    let current = 0;
    const closed = () => !tripped && str(params, 'fault') !== 'open';
    const g = () => 1 / (closed() ? R_CLOSED : R_OPEN);
    return {
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(step, x, ctx) {
        current = g() * (x.v(a) - x.v(b));
        if (!ctx.commit || step.dt <= 0) return;
        const squared = current * current + acSquared(step, 0);
        heat = relax(heat, squared / num(params, 'rating') ** 2, step.dt, num(params, 'tau'));
        if (!tripped && heat >= 1) {
          tripped = true;
          trips++;
          ctx.emit(
            'warning',
            `O protetor térmico ${id} abriu com ${formatSI(Math.sqrt(squared), 'A')}. Ele fecha sozinho quando esfriar.`,
          );
          ctx.discontinuity();
        } else if (tripped && heat <= RESET) {
          tripped = false;
          ctx.emit('info', `O protetor térmico ${id} esfriou e fechou de novo.`);
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('closed', closed());
        out('heat', heat);
        out('trips', trips);
      },
      reset() {
        heat = trips = current = 0;
        tripped = false;
      },
    };
  },
});
