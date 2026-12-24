import type { BenchDevice } from '../types';

export default {
  part: (c) =>
    c.on('polarized') || c.num('capacitance') >= 1e-6
      ? 'electrolytic-capacitor'
      : c.num('capacitance') >= 1e-8
        ? 'film-capacitor'
        : 'ceramic-capacitor',
  props: (c) => ({
    farads: c.num('capacitance', 1e-6),
    voltage: c.num('voltage', 50),
    leadLength: 5,
    ...(c.on('polarized') || c.num('capacitance') >= 1e-6 ? { bulged: c.flag('bulged') } : {}),
  }),
  size: [26, 38, 24],
  sink: 0.15,
  failure: ['bulged'],
} satisfies BenchDevice;
