import type { BenchDevice } from '../types';

export default {
  part: () => 'relay',
  props: (c) => ({
    coilVoltage: c.num('coilVoltage', 12),
    energized: c.flag('energized'),
    transparentCover: true,
  }),
  size: [38, 34, 32],
  sink: 0.18,
} satisfies BenchDevice;
