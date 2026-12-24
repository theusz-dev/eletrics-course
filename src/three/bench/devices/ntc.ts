import type { BenchDevice } from '../types';

export default {
  part: () => 'ntc',
  props: (c) => ({
    ohms25: c.num('r25', 10000),
    temperature: c.read('temperature', 5, 25),
    leadLength: 5,
  }),
  size: [22, 28, 22],
  sink: 0.15,
} satisfies BenchDevice;
