import type { BenchDevice } from '../types';

export default {
  part: () => 'trimpot',
  props: (c) => ({
    variant: 'aberto',
    ohms: c.num('resistance', 10000),
    rotation: c.num('position', 0.5),
  }),
  size: [28, 26, 28],
  sink: 0.15,
  failure: ['burned'],
} satisfies BenchDevice;
