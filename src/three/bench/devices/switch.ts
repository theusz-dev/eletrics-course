import type { BenchDevice } from '../types';

export default {
  part: () => 'toggle-switch',
  props: (c) => ({ on: c.on('closed'), poles: 'spst' }),
  size: [28, 40, 22],
  sink: 0.2,
} satisfies BenchDevice;
