import type { BenchDevice } from '../types';

export default {
  part: () => 'fuse-glass',
  props: (c) => ({
    amps: c.num('rating', 1),
    type: c.params.kind === 'slow' ? 'retardo' : 'rapido',
    size: '6x30',
    blown: c.flag('blown'),
    holder: 'clip-pcb',
  }),
  size: [32, 16, 14],
  axial: true,
  sink: 0.2,
} satisfies BenchDevice;
