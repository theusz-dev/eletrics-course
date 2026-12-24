import type { BenchDevice } from '../types';

export default {
  part: () => 'dc-motor',
  props: (c) => ({
    rpm: Math.abs(c.read('rpm', 25)),
    direction: c.read('rpm', 25) < 0 ? 'anti-horario' : 'horario',
    pinion: true,
  }),
  size: [44, 32, 32],
  failure: ['burned'],
} satisfies BenchDevice;
