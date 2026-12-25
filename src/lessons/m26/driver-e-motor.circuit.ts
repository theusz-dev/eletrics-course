import { defineCircuit } from '../../engine';

/** The small gear motor used by the lessons of module 26 (motor shaft, before the 1:48 gearbox). */
export const GEAR_MOTOR = {
  resistance: 2,
  inductance: 0.001,
  ke: 0.006,
  kt: 0.006,
  inertia: 4e-6,
  friction: 2e-7,
  ratedCurrent: 0.6,
};

/**
 * 26.2: four new AA cells drive the gear motor through a driver. The old
 * bipolar H-bridge drivers lose about 2 V in their two conducting
 * transistors (drawn here as two diodes in series); a MOSFET driver loses a
 * fraction of a volt (S1 bypasses the diodes). The load slider stands for a
 * ramp or an obstacle, up to a stalled wheel.
 */
export default defineCircuit({
  id: 'm26/driver-e-motor',
  title: 'Driver antigo, driver novo e o motor travado',
  description:
    'Quatro pilhas AA novas alimentam, pela chave S2, um motor com redução. No caminho há a queda de tensão de um driver de ponte H antigo, com transistores bipolares, representada por dois diodos em série. A chave S1 faz um atalho sobre os diodos, como um driver novo com MOSFET, que quase não perde tensão. Um controle muda a carga no eixo do motor, de nenhuma até a roda travada contra uma parede.',
  analysis: { kind: 'transient', dt: 2e-4, speed: 0.5 },
  elements: [
    {
      id: 'B1',
      type: 'battery',
      a: [0, 4],
      b: [0, 16],
      label: '4 pilhas AA',
      params: { voltage: 6, resistance: 0.4 },
    },
    { id: 'G1', type: 'ground', at: [0, 16] },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 4],
        [0, 0],
        [4, 0],
      ],
    },
    {
      id: 'S2',
      type: 'switch',
      a: [4, 0],
      b: [10, 0],
      label: 'S2',
      params: { closed: true },
      control: { param: 'closed', label: 'S2 (liga o motor)', kind: 'toggle' },
    },
    {
      id: 'D1',
      type: 'diode',
      a: [10, 0],
      b: [16, 0],
      label: 'Q alto',
      params: { model: 'rectifier' },
    },
    {
      id: 'D2',
      type: 'diode',
      a: [16, 0],
      b: [22, 0],
      label: 'Q baixo',
      params: { model: 'rectifier' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [10, -4],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [10, -4],
      b: [22, -4],
      label: 'S1',
      params: { closed: false },
      control: { param: 'closed', label: 'S1 (driver com MOSFET)', kind: 'toggle' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [22, -4],
        [22, 0],
        [28, 0],
      ],
    },
    {
      id: 'M1',
      type: 'dc-motor',
      a: [28, 0],
      b: [28, 12],
      label: 'Motor',
      params: { ...GEAR_MOTOR, load: 0.001 },
      control: {
        param: 'load',
        label: 'Carga no eixo do motor (rampa, obstáculo)',
        kind: 'slider',
        min: 0.001,
        max: 0.016,
        step: 0.001,
        unit: 'N·m',
      },
    },
    { id: 'G2', type: 'ground', at: [28, 12] },
  ],
  probes: [
    { id: 'VM', kind: 'voltage', plus: 'M1.a', minus: 'M1.b', label: 'Tensão no motor' },
    { id: 'IM', kind: 'current', element: 'M1', label: 'Corrente no motor' },
  ],
  goals: [
    {
      id: 'mosfet',
      description: 'Troque pelo driver com MOSFET: o motor passa de 8.000 rpm.',
      check: { readout: 'M1.rpm', op: '>', value: 8000 },
      solution: { 'S1.closed': true },
      at: 1,
    },
  ],
});
