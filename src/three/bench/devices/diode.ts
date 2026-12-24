import type { BenchDevice } from '../types';

export default {
  part: () => 'diode',
  props: (c) => ({
    variant: c.params.model === 'signal' ? 'sinal' : 'retificador',
    leads: 'dobrados',
    burned: c.flag('burned'),
  }),
  size: [30, 13, 10],
  axial: true,
  sink: 0.2,
  failure: ['burned'],
} satisfies BenchDevice;
