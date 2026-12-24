import type { BenchDevice } from '../types';

export default {
  part: () => 'bench-power-supply',
  props: (c) => ({
    voltage: Math.abs(c.read('voltage', 0.01)),
    current: c.num('current', 0.01),
    on: true,
    mode: 'CC',
  }),
  size: [60, 46, 58],
} satisfies BenchDevice;
