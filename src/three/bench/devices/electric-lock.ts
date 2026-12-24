import type { BenchDevice } from '../types';

export default {
  part: () => 'electric-lock',
  props: (c) => ({ energized: c.flag('open') }),
  size: [46, 50, 30],
} satisfies BenchDevice;
