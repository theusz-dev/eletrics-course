import { acSquared, defineDevice, num, str, TWO_PINS } from '../device';
import { AMBIENT_C, R_OPEN } from '../models/constants';
import { formatSI } from '../messages';
import { relax } from '../models/filters';

/** How far the nichrome wire runs above the part it heats, at rated power (°C). */
const WIRE_RISE = 450;
/** The wire melts and opens above this (°C); nichrome melts at about 1.400 °C. */
const WIRE_MAX = 1300;
/** Thermal time constant of the wire inside its insulation (s). */
const WIRE_TAU = 4;

/**
 * Heating element of an appliance (an iron, a sandwich maker, a coffee
 * maker) together with the metal part it heats: a resistor of V²/P ohms and
 * one thermal mass that loses heat to the air (`loss`) and to the work
 * (`load`: damp cloth, water, bread). A thermostat and a thermal fuse fixed
 * to that part read its temperature through `heater`. The wire itself runs
 * hotter than the part, in proportion to the power, and melts on a mains
 * voltage well above its own (a 127 V iron on 220 V takes three times the
 * power).
 */
export default defineDevice({
  info: {
    type: 'heating-element',
    label: 'Resistência de aquecimento',
    terminals: 'two',
    pins: TWO_PINS,
    params: {
      voltage: { default: 127, label: 'Tensão nominal', unit: 'V', min: 1, max: 500 },
      power: { default: 1200, label: 'Potência nominal', unit: 'W', min: 1, max: 20000 },
      heatCapacity: {
        default: 450,
        label: 'Capacidade térmica da peça aquecida',
        unit: 'J/K',
        min: 0.1,
      },
      loss: { default: 1.5, label: 'Perda de calor para o ar', unit: 'W/K', min: 0.001 },
      load: { default: 0, label: 'Calor levado pelo uso', unit: 'W/K', min: 0 },
      fault: {
        default: 'none',
        label: 'Defeito',
        options: [
          { value: 'none', label: 'Boa' },
          { value: 'open', label: 'Aberta (fio rompido)' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'resistance', 'temperature', 'burned'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      resistance: { label: 'Resistência', unit: 'Ω' },
      temperature: { label: 'Temperatura da peça aquecida', unit: '°C' },
      burned: { label: 'Queimada (fio rompido)' },
    },
  },
  create({ id, params, pins: [a, b] }) {
    let part = AMBIENT_C;
    let wireRise = 0;
    let burned = false;
    let current = 0;
    const resistance = () =>
      burned || str(params, 'fault') === 'open'
        ? R_OPEN
        : num(params, 'voltage') ** 2 / num(params, 'power');
    return {
      exposes: {
        heat: {
          get temperature() {
            return part;
          },
        },
      },
      stamp(m) {
        m.conductance(a, b, 1 / resistance());
      },
      stampAc(m) {
        m.admittance(a, b, 1 / resistance());
      },
      update(step, x, ctx) {
        const r = resistance();
        current = (x.v(a) - x.v(b)) / r;
        if (!ctx.commit) return;
        const watts = (current * current + acSquared(step, 0)) * r;
        const g = num(params, 'loss') + num(params, 'load');
        part = relax(part, ctx.ambient + watts / g, step.dt, num(params, 'heatCapacity') / g);
        wireRise = relax(wireRise, (WIRE_RISE * watts) / num(params, 'power'), step.dt, WIRE_TAU);
        if (!burned && part + wireRise > WIRE_MAX) {
          burned = true;
          ctx.emit(
            'damaged',
            `A resistência ${id} queimou: o fio derreteu com ${formatSI(watts, 'W')}, e a potência nominal é ${formatSI(num(params, 'power'), 'W')}.`,
          );
          ctx.discontinuity();
        }
      },
      pinCurrents(_x, out) {
        out[0] = current;
        out[1] = -current;
      },
      readouts(_x, out) {
        out('resistance', resistance());
        out('temperature', part);
        out('burned', burned);
      },
      reset() {
        part = AMBIENT_C;
        wireRise = 0;
        burned = false;
        current = 0;
      },
    };
  },
});
