import type { BenchDevice } from '../types';

/** Low voltage AC comes from a hand generator; mains voltage from an outlet. */
export default {
  part: (c) => (c.num('amplitude', 10) > 100 ? 'outlet-nbr14136' : 'ac-generator'),
  props: (c) => (c.num('amplitude', 10) > 100 ? {} : { running: true }),
  size: [58, 58, 44],
} satisfies BenchDevice;
