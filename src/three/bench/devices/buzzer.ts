import type { BenchDevice } from '../types';

export default {
  part: () => 'buzzer',
  props: (c) => ({ sounding: c.flag('sounding') }),
  size: [28, 26, 28],
  sink: 0.15,
} satisfies BenchDevice;
