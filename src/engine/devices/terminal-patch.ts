import { defineDevice, str } from '../device';
import { R_CLOSED } from '../models/constants';

const SOURCES = ['0', '1', '2', '3', '4', '5'];
const input = (n: number) => ({
  default: '0',
  label: `Fio ligado na saída I${n}`,
  options: SOURCES.map((value) => ({
    value,
    label: value === '0' ? 'Nenhum fio' : `Fio ${value}`,
  })),
});

/**
 * Terminal strip where the student chooses which field wire (s1…s5) goes to
 * each of four outputs (i0…i3), in place of drawing wires by hand. Two
 * outputs may take the same wire.
 */
export default defineDevice({
  info: {
    type: 'terminal-patch',
    label: 'Régua de bornes',
    terminals: 'fixed',
    pins: [
      { name: 's1', offset: [-6, -12], label: 'fio 1' },
      { name: 's2', offset: [-6, -6], label: 'fio 2' },
      { name: 's3', offset: [-6, 0], label: 'fio 3' },
      { name: 's4', offset: [-6, 6], label: 'fio 4' },
      { name: 's5', offset: [-6, 12], label: 'fio 5' },
      { name: 'i0', offset: [6, -9], label: 'saída I0' },
      { name: 'i1', offset: [6, -3], label: 'saída I1' },
      { name: 'i2', offset: [6, 3], label: 'saída I2' },
      { name: 'i3', offset: [6, 9], label: 'saída I3' },
    ],
    params: { i0: input(0), i1: input(1), i2: input(2), i3: input(3) },
    readouts: ['i0', 'i1', 'i2', 'i3'],
    readoutInfo: {
      i0: { label: 'Fio na saída I0' },
      i1: { label: 'Fio na saída I1' },
      i2: { label: 'Fio na saída I2' },
      i3: { label: 'Fio na saída I3' },
    },
  },
  create({ params, pins }) {
    const chosen = (k: number) => Number(str(params, `i${k}`));
    const each = (add: (from: number, to: number) => void) => {
      for (let k = 0; k < 4; k++) {
        const s = chosen(k);
        if (s > 0) add(pins[s - 1]!, pins[5 + k]!);
      }
    };
    return {
      stamp(m) {
        each((from, to) => m.conductance(from, to, 1 / R_CLOSED));
      },
      stampAc(m) {
        each((from, to) => m.admittance(from, to, 1 / R_CLOSED));
      },
      pinCurrents(x, out) {
        out.fill(0);
        for (let k = 0; k < 4; k++) {
          const s = chosen(k);
          if (s === 0) continue;
          const i = (x.v(pins[s - 1]!) - x.v(pins[5 + k]!)) / R_CLOSED;
          out[s - 1]! += i;
          out[5 + k] = -i;
        }
      },
      readouts(_x, out) {
        for (let k = 0; k < 4; k++) out(`i${k}`, chosen(k));
      },
    };
  },
});
