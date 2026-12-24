import type { BenchDevice } from '../types';

export default {
  part: (c) => {
    const v = c.num('voltage', 5);
    return Math.abs(v - 1.5) < 0.11 ? 'battery-aa' : v === 9 ? 'battery-9v' : 'bench-power-supply';
  },
  props: (c) =>
    c.num('voltage', 5) === 9 || c.num('voltage', 5) < 1.61
      ? {}
      : { voltage: c.num('voltage', 5), current: Math.abs(c.read('current', 0.001)), on: true },
  size: [60, 46, 58],
} satisfies BenchDevice;
