import type { BenchDevice } from '../types';

/** The cell or battery sold for that voltage. */
export default {
  part: (c) => {
    const v = c.num('voltage', 9);
    return v < 2 ? 'battery-aa' : v > 7 && v < 10 ? 'battery-9v' : 'sla-battery';
  },
  size: [62, 40, 36],
} satisfies BenchDevice;
