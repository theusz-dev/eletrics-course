import type { BenchDevice } from '../types';

import type { ParamValue } from '../../../engine/contract';

const COLORS: Record<string, [name: string, light: string]> = {
  red: ['vermelho', '#ff3a26'],
  orange: ['laranja', '#ff7a1a'],
  yellow: ['amarelo', '#ffc400'],
  green: ['verde', '#35ff5a'],
  blue: ['azul', '#3a62ff'],
  white: ['branco', '#f2f5ff'],
};
const colorOf = (v: ParamValue | undefined) => COLORS[String(v)] ?? COLORS.red!;

export default {
  part: () => 'led',
  props: (c) => ({
    color: colorOf(c.params.color)[0],
    brightness: Math.min(1, c.read('brightness', 0.02)),
    burned: c.flag('burned'),
    leadLength: 5,
  }),
  size: [20, 32, 20],
  sink: 0.2,
  light: (c) => ({
    color: colorOf(c.params.color)[1],
    brightness: c.read('brightness', 0.02),
    y: 20,
  }),
  failure: ['burned'],
} satisfies BenchDevice;
