import type { BenchDevice } from '../types';

export default {
  part: () => 'loudspeaker',
  props: (c) => ({ playing: c.read('averagePower', 0.05) > 0 }),
  size: [62, 26, 62],
  failure: ['burned'],
} satisfies BenchDevice;
