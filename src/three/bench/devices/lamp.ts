import type { BenchDevice } from '../types';

/** Mains lamps are A60 bulbs; low voltage ones are the car's bayonet bulb. */
const isMains = (volts: number) => volts > 60;

export default {
  part: () => 'lamp-incandescent',
  props: (c) => {
    const mains = isMains(c.num('voltage', 12));
    return {
      variant: mains ? 'a60' : 'automotiva',
      voltage: mains ? (c.num('voltage', 127) > 170 ? 220 : 127) : 12,
      watts: c.num('power', 5),
      brightness: Math.min(1.3, c.read('brightness', 0.02)),
      burned: c.flag('burned'),
    };
  },
  size: [36, 56, 36],
  sink: 0.08,
  light: (c) => ({ color: '#ffb35c', brightness: c.read('brightness', 0.02), y: 34 }),
} satisfies BenchDevice;
