import type { BenchDevice } from '../types';

export default {
  part: () => 'resistor',
  props: (c) => ({
    ohms: c.num('resistance', 1000),
    watts: [0.125, 0.25, 0.5, 1, 2, 3].find((w) => w >= c.num('watts', 0.25)) ?? 3,
    tolerance: c.num('tolerance', 5),
    leads: 'dobrados',
    temperature: c.read('temperature', 20, 25),
    burned: c.flag('burned'),
  }),
  size: [30, 13, 9],
  axial: true,
  sink: 0.2,
  failure: ['burned'],
} satisfies BenchDevice;
