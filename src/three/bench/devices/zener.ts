import type { BenchDevice } from '../types';

export default {
  part: () => 'diode',
  props: (c) => ({
    variant: 'zener',
    zenerVoltage: c.num('voltage', 5.1),
    leads: 'dobrados',
    burned: c.flag('burned'),
  }),
  size: [30, 13, 10],
  axial: true,
  sink: 0.2,
  failure: ['burned'],
} satisfies BenchDevice;
