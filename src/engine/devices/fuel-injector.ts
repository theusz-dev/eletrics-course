import { defineDevice, num, str } from '../device';
import { R_OPEN } from '../models/constants';

/** Current that lifts the needle, and the one below which its spring closes it (A). */
const I_OPEN = 0.6;
const I_CLOSE = 0.25;

/**
 * Fuel injector (high-impedance type): a coil that lifts a needle. Electrically
 * an inductor with resistance; the needle opens a little after the pulse
 * starts, so it stays open for less time than the pulse. Typical values for
 * teaching, not a datasheet.
 */
export default defineDevice({
  info: {
    type: 'fuel-injector',
    label: 'Bico injetor',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'positivo (+12 V)' },
      { name: 'b', offset: [0, 0], label: 'comando (central)' },
    ],
    params: {
      resistance: { default: 14, label: 'Resistência da bobina', unit: 'Ω', min: 0.5 },
      inductance: { default: 0.015, label: 'Indutância', unit: 'H', min: 1e-4 },
      flow: { default: 180, label: 'Vazão com o bico aberto', unit: 'cm³/min', min: 1 },
      fault: {
        default: 'nenhum',
        label: 'Defeito',
        options: [
          { value: 'nenhum', label: 'Nenhum' },
          { value: 'entupido', label: 'Parcialmente entupido' },
          { value: 'travado', label: 'Agulha travada fechada' },
          { value: 'aberto', label: 'Bobina interrompida' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'open', 'openTime', 'volume'],
    readoutInfo: {
      current: { label: 'Corrente', unit: 'A' },
      voltage: { label: 'Tensão', unit: 'V' },
      power: { label: 'Potência', unit: 'W' },
      open: { label: 'Agulha aberta' },
      openTime: { label: 'Tempo aberto no último pulso', unit: 'ms' },
      volume: { label: 'Combustível no último pulso', unit: 'mm³' },
    },
  },
  create({ params, pins: [a, b], branch }) {
    const br = branch();
    let prev = 0;
    let i = 0;
    let open = false;
    let running = 0;
    let openTime = 0;
    let volume = 0;
    const r = () => (str(params, 'fault') === 'aberto' ? R_OPEN : num(params, 'resistance'));
    return {
      stamp(m, step) {
        if (step.mode === 'dc') {
          m.branch(br, a, b, 0, r());
          return;
        }
        // Backward Euler: the current stops abruptly at the end of each pulse.
        const k = num(params, 'inductance') / (step.dt > 0 ? step.dt : 1e-9);
        m.branch(br, a, b, -k * prev, r() + k);
      },
      stampAc(m, { omega }) {
        m.branch(br, a, b, 0, 0, r(), omega * num(params, 'inductance'));
      },
      update(step, x, ctx) {
        i = x.x[br]!;
        if (!ctx.commit) return;
        prev = i;
        const fault = str(params, 'fault');
        const lifted = open ? i > I_CLOSE : i > I_OPEN;
        const now = lifted && fault !== 'travado';
        if (now) running += step.dt;
        if (open && !now) {
          openTime = running;
          const share = fault === 'entupido' ? 0.6 : 1;
          volume = ((num(params, 'flow') * 1000) / 60) * running * share;
          running = 0;
        }
        open = now;
      },
      pinCurrents(_x, out) {
        out[0] = i;
        out[1] = -i;
      },
      readouts(_x, out) {
        out('open', open);
        out('openTime', openTime * 1000);
        out('volume', volume);
      },
      reset() {
        prev = i = running = openTime = volume = 0;
        open = false;
      },
    };
  },
});
