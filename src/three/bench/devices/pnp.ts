import type { BenchDevice } from '../types';

export default {
  part: () => 'transistor-to92',
  props: (c) => ({ type: 'pnp', code: 'BC558', burned: c.flag('burned'), leadLength: 5 }),
  size: [24, 34, 22],
  sink: 0.15,
  failure: ['burned'],
} satisfies BenchDevice;
