import { defineDevice, num, str, TWO_PINS } from '../device';
import { AMBIENT_C, R_OPEN } from '../models/constants';
import type { Heat } from '../models/mechanics';

/** Resistance of the closed contact (Ω). */
const R_CONTACT = 0.01;

/**
 * Bimetal thermostat (NC contact): opens when the part it is fixed to
 * reaches `setpoint` and closes again `hysteresis` degrees below, so the
 * temperature swings between the two. It feels the part named in `heater`;
 * alone, it follows `temperature`. Faults: contact welded closed (the part
 * overheats) or stuck open (nothing heats).
 */
export default defineDevice({
  info: {
    type: 'thermostat',
    label: 'Termostato',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      setpoint: { default: 150, label: 'Temperatura de abertura', unit: '°C', min: 0, max: 400 },
      hysteresis: {
        default: 15,
        label: 'Diferença para fechar de novo',
        unit: '°C',
        min: 0.5,
        max: 100,
      },
      heater: { default: '', label: 'Peça em que está preso (id)' },
      temperature: {
        default: AMBIENT_C,
        label: 'Temperatura (sem peça acoplada)',
        unit: '°C',
        min: -40,
        max: 500,
      },
      fault: {
        default: 'none',
        label: 'Defeito',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'welded', label: 'Contato colado (não abre)' },
          { value: 'open', label: 'Contato aberto (não fecha)' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'closed', 'temperature', 'setpoint'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão entre os terminais', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      closed: { label: 'Contato fechado' },
      temperature: { label: 'Temperatura no bimetal', unit: '°C' },
      setpoint: { label: 'Temperatura de abertura', unit: '°C' },
    },
  },
  links: { heater: ['heating-element', 'ac-motor-1ph-cap', 'universal-motor'] },
  create({ params, pins: [a, b] }) {
    let heat: Heat | undefined;
    /** Position of the bimetal, whatever the state of the contact. */
    let cool = true;
    let current = 0;
    const temperature = () => heat?.temperature ?? num(params, 'temperature');
    const sense = () => {
      const t = temperature();
      const limit = num(params, 'setpoint');
      if (t >= limit) return false;
      if (t <= limit - num(params, 'hysteresis')) return true;
      return cool;
    };
    const closed = () => {
      const fault = str(params, 'fault');
      return fault === 'welded' || (fault !== 'open' && cool);
    };
    const g = () => 1 / (closed() ? R_CONTACT : R_OPEN);
    cool = sense();
    return {
      couple(find) {
        const name = str(params, 'heater');
        if (!name) return undefined;
        heat = find(name)?.exposes?.heat;
        cool = sense();
        return heat ? undefined : `"heater" = "${name}" não é uma peça que esquenta`;
      },
      stamp(m) {
        m.conductance(a, b, g());
      },
      stampAc(m) {
        m.admittance(a, b, g());
      },
      update(_step, x, ctx) {
        current = g() * (x.v(a) - x.v(b));
        if (!ctx.commit) return;
        const now = sense();
        if (now !== cool) {
          cool = now;
          ctx.discontinuity();
        }
      },
      paramChanged() {
        cool = sense();
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('closed', closed());
        out('temperature', temperature());
        out('setpoint', num(params, 'setpoint'));
      },
      reset() {
        cool = true;
        cool = sense();
        current = 0;
      },
    };
  },
});
