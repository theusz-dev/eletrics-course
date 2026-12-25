import { defineCircuit } from '../../engine';
import { monitor } from './comum';

/** 23.5: 555 astable tuned with R2, heard through the monitor. */
export default defineCircuit({
  id: 'm23/tom-com-555',
  title: 'Nota musical com o 555',
  description:
    'Um temporizador 555 ligado como oscilador (astável), alimentado com 9 V: um resistor de 1 kΩ e um potenciômetro usado como resistência variável carregam e descarregam um capacitor de 100 nF. A saída é uma onda quadrada, cuja frequência muda com o potenciômetro. Ela passa por um capacitor e um divisor de tensão antes do amplificador e do alto-falante.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    { id: 'V1', type: 'dc-voltage', a: [-7, 4], b: [-7, 24], label: '9 V', params: { voltage: 9 } },
    { id: 'G47', type: 'ground', at: [-7, 24] },
    {
      id: 'W48',
      type: 'wire',
      points: [
        [-7, 4],
        [4, 4],
        [11, 4],
        [13, 4],
      ],
    },
    { id: 'U1', type: 'timer-555', at: [12, 14], label: '555' },
    {
      id: 'W49',
      type: 'wire',
      points: [
        [11, 9],
        [11, 4],
      ],
    },
    {
      id: 'W50',
      type: 'wire',
      points: [
        [13, 9],
        [13, 4],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [4, 4],
      b: [4, 12],
      label: 'R1',
      params: { resistance: 1000 },
    },
    {
      id: 'W51',
      type: 'wire',
      points: [
        [4, 12],
        [8, 12],
      ],
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [4, 12],
      b: [4, 14],
      params: { resistance: 16000 },
      control: {
        param: 'resistance',
        label: 'Potenciômetro de afinação',
        kind: 'slider',
        min: 5000,
        max: 40000,
        step: 100,
        unit: 'Ω',
      },
    },
    {
      id: 'W52',
      type: 'wire',
      points: [
        [4, 14],
        [8, 14],
      ],
    },
    {
      id: 'W53',
      type: 'wire',
      points: [
        [8, 14],
        [8, 16],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [4, 16],
      b: [4, 24],
      label: 'C1',
      params: { capacitance: 1e-7 },
    },
    {
      id: 'W54',
      type: 'wire',
      points: [
        [4, 14],
        [4, 16],
      ],
    },
    {
      id: 'W55',
      type: 'wire',
      points: [
        [4, 16],
        [8, 16],
      ],
    },
    { id: 'G56', type: 'ground', at: [4, 24] },
    { id: 'G57', type: 'ground', at: [11, 19] },
    {
      id: 'C2',
      type: 'capacitor',
      a: [16, 14],
      b: [22, 14],
      label: 'C2',
      params: { capacitance: 1e-6 },
    },
    {
      id: 'R3',
      type: 'resistor',
      a: [22, 14],
      b: [28, 14],
      label: 'R3',
      params: { resistance: 47000 },
    },
    {
      id: 'R4',
      type: 'resistor',
      a: [28, 14],
      b: [28, 22],
      label: 'R4',
      params: { resistance: 10000 },
    },
    { id: 'G58', type: 'ground', at: [28, 22] },
    {
      id: 'W59',
      type: 'wire',
      points: [
        [28, 14],
        [32, 14],
      ],
    },
    {
      id: 'C3',
      type: 'capacitor',
      a: [13, 19],
      b: [13, 25],
      label: 'C3',
      params: { capacitance: 1e-8 },
    },
    { id: 'GC', type: 'ground', at: [13, 25] },
    ...monitor(32, 14, 1),
  ],
  probes: [
    { id: 'VC', kind: 'voltage', plus: 'C1.a', minus: 'GND', label: 'Capacitor' },
    { id: 'VOUT', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Saída do 555' },
  ],
});
