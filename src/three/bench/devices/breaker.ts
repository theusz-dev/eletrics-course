import type { BenchDevice } from '../types';

export default {
  part: () => 'circuit-breaker',
  props: (c) => ({ on: c.flag('closed'), heat: c.read('heat', 0.05), rating: c.num('rating', 10) }),
  size: [34, 44, 34],
} satisfies BenchDevice;
