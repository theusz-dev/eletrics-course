import type { BenchDevice } from '../types';

export default {
  part: () => 'potentiometer',
  props: (c) => ({
    ohms: c.num('resistance', 10000),
    rotation: c.num('position', 0.5),
    terminals: 'placa',
  }),
  size: [34, 38, 34],
  sink: 0.05,
  failure: ['burned'],
} satisfies BenchDevice;
