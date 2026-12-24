import type { BenchDevice } from '../types';

export default {
  part: () => 'ldr',
  props: (c) => ({ lux: c.num('lux', 100), diameter: 12, leadLength: 5 }),
  size: [22, 26, 22],
  sink: 0.15,
} satisfies BenchDevice;
