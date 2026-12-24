import type { BenchDevice } from '../types';

export default {
  part: () => 'ic-dip',
  props: () => ({ pins: 8, code: 'AMP', socket: true }),
  size: [32, 22, 30],
  sink: 0.15,
} satisfies BenchDevice;
