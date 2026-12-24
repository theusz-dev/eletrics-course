import type { BenchDevice } from '../types';

export default {
  part: () => 'tactile-button',
  props: (c) => ({
    size: 12,
    pressed: c.on('pressed'),
    capColor: c.on('normallyClosed') ? 'vermelho' : 'verde',
  }),
  size: [24, 22, 24],
  sink: 0.25,
} satisfies BenchDevice;
