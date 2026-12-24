import type { BenchDevice } from '../types';

export default {
  part: () => 'inductor',
  props: (c) => ({
    variant: 'tambor',
    microhenries: c.num('inductance', 0.001) * 1e6,
    leadLength: 4,
  }),
  size: [28, 32, 28],
  sink: 0.12,
} satisfies BenchDevice;
