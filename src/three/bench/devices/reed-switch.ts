import type { BenchDevice } from '../types';

export default {
  part: () => 'reed-switch',
  props: (c) => ({ closed: c.flag('closed'), magnetNear: c.flag('closed') }),
  size: [40, 22, 30],
  axial: true,
} satisfies BenchDevice;
