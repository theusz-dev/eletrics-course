import { bool, defineDevice, num, str } from '../device';
import { formatSI } from '../messages';
import { R_OPEN } from '../models/constants';
import { isTamper, loopResistance, zoneStatus, type ZoneWiring } from '../models/alarm-zone';

/** Resistance of the siren output when it is on (Ω). */
const R_SIREN = 0.5;
/** Conductance of the common track between COM and the siren negative (S). */
const G_COMMON = 1e4;
/** A loop above this is shown as open (Ω). */
const R_SHOWN = 1e6;

const REASON = {
  violada: 'a zona abriu com o alarme ativado',
  curto: 'alguém pôs o cabo da zona em curto (sabotagem)',
  cortada: 'o cabo da zona foi cortado (sabotagem)',
} as const;

/**
 * Alarm panel with one wired zone and the siren output. The zone terminal is
 * fed through an internal resistor; the voltage on it tells the loop
 * resistance (models/alarm-zone.ts). A violated zone sounds the siren only
 * when armed; a shorted or cut cable, when the wiring lets the panel notice
 * it, sounds always. The alarm latches until `armed` changes. A change has to
 * last `delay` to count, which filters contact bounce.
 */
export default defineDevice({
  info: {
    type: 'alarm-panel',
    label: 'Central de alarme (uma zona)',
    terminals: 'fixed',
    pins: [
      { name: 'z', offset: [-5, -1], label: 'zona (Z1)' },
      { name: 'com', offset: [-5, 1], label: 'comum (COM)' },
      { name: 'sir', offset: [5, -1], label: 'sirene (+)' },
      { name: 'neg', offset: [5, 1], label: 'sirene (−)' },
    ],
    params: {
      wiring: {
        default: 'nf',
        label: 'Tipo de zona configurado',
        options: [
          { value: 'nf', label: 'NF sem resistor' },
          { value: 'na', label: 'NA sem resistor' },
          { value: 'eol', label: 'Um resistor de fim de linha' },
          { value: 'deol', label: 'Dois resistores de fim de linha' },
        ],
      },
      armed: { default: true, label: 'Alarme ativado' },
      eol: { default: 2200, label: 'Resistor de fim de linha', unit: 'Ω', min: 100, max: 1e5 },
      supply: { default: 5, label: 'Tensão da zona aberta', unit: 'V', min: 1, max: 24 },
      pullUp: { default: 2200, label: 'Resistor interno da zona', unit: 'Ω', min: 100, max: 1e5 },
      sirenVoltage: { default: 12, label: 'Tensão da sirene', unit: 'V', min: 1, max: 24 },
      delay: { default: 0.2, label: 'Tempo de resposta da zona', unit: 's', min: 0, max: 5 },
    },
    readouts: ['zoneVoltage', 'loop', 'status', 'violated', 'tamper', 'alarm'],
    readoutInfo: {
      zoneVoltage: { label: 'Tensão na zona', unit: 'V' },
      loop: { label: 'Resistência do laço (no máximo 1 MΩ)', unit: 'Ω' },
      status: { label: 'A central entende' },
      violated: { label: 'Zona violada' },
      tamper: { label: 'Sabotagem no cabo' },
      alarm: { label: 'Alarme disparado' },
    },
  },
  referencePin: 'com',
  create({ params, pins: [z, com, sir, neg] }) {
    let volts = 0;
    let alarm = false;
    let held = 0;
    let siren = 0;
    const ohms = () => loopResistance(volts, num(params, 'supply'), num(params, 'pullUp'));
    const status = () =>
      zoneStatus(str(params, 'wiring') as ZoneWiring, ohms(), num(params, 'eol'));
    const sirenG = () => 1 / (alarm ? R_SIREN : R_OPEN);
    const zoneG = () => 1 / num(params, 'pullUp');
    return {
      stamp(m, step) {
        const k = step.nl.sourceScale;
        m.conductance(z, com, zoneG());
        m.current(com, z, num(params, 'supply') * k * zoneG());
        m.conductance(sir, neg, sirenG());
        if (alarm) m.current(neg, sir, num(params, 'sirenVoltage') * k * sirenG());
        m.conductance(com, neg, G_COMMON);
      },
      stampAc(m) {
        m.admittance(z, com, zoneG());
        m.admittance(sir, neg, sirenG());
        m.admittance(com, neg, G_COMMON);
      },
      update(step, x, ctx) {
        volts = x.v(z) - x.v(com);
        siren = (x.v(sir) - x.v(neg) - (alarm ? num(params, 'sirenVoltage') : 0)) * sirenG();
        if (!ctx.commit) return;
        const now = status();
        const fires = now !== 'normal' && (isTamper(now) || bool(params, 'armed'));
        held = fires ? held + step.dt : 0;
        if (alarm || !fires || held < num(params, 'delay')) return;
        alarm = true;
        ctx.emit(
          'warning',
          `A central disparou a sirene: ${REASON[now]}. Tensão na zona: ${formatSI(volts, 'V')}.`,
        );
        ctx.discontinuity();
      },
      paramChanged(name) {
        // The keypad: arming or disarming silences the siren.
        if (name === 'armed' || name === 'wiring') {
          alarm = false;
          held = 0;
        }
      },
      pinCurrents(x, out) {
        const iz = volts * zoneG() - num(params, 'supply') * zoneG();
        const link = (x.v(com) - x.v(neg)) * G_COMMON;
        out[0] = iz;
        out[1] = -iz + link;
        out[2] = siren;
        out[3] = -siren - link;
      },
      readouts(_x, out) {
        const now = status();
        out('zoneVoltage', volts);
        out('loop', Math.min(ohms(), R_SHOWN));
        out('status', now);
        out('violated', now === 'violada');
        out('tamper', isTamper(now));
        out('alarm', alarm);
      },
      reset() {
        volts = siren = held = 0;
        alarm = false;
      },
    };
  },
});
