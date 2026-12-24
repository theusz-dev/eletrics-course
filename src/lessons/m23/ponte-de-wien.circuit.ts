import { defineCircuit } from '../../engine';
import { monitor } from './comum';

/** 23.5: Wien bridge oscillator; RF sets the gain, the diodes limit the amplitude. */
export default defineCircuit({
  id: 'm23/ponte-de-wien',
  title: 'Oscilador senoidal em ponte de Wien',
  description:
    'Um amplificador operacional com duas realimentações. A saída volta à entrada não inversora por um resistor de 10 kΩ em série com um capacitor de 36 nF, com outros 10 kΩ e 36 nF em paralelo para o terra: essa rede escolhe a frequência, perto de 440 Hz. A entrada inversora recebe a outra realimentação, por um resistor ajustável de 12 kΩ em paralelo com dois diodos, em série com 10 kΩ, e 10 kΩ para o terra: ela define o ganho. Os diodos seguram a amplitude. A saída vai ao amplificador e ao alto-falante.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.01 },
  elements: [
    { id: 'U1', type: 'opamp', at: [20, 16], label: 'U1', params: { vcc: 12, vee: -12 } },
    {
      id: 'W60',
      type: 'wire',
      points: [
        [23, 16],
        [28, 16],
        [32, 16],
      ],
    },
    {
      id: 'W61',
      type: 'wire',
      points: [
        [17, 17],
        [14, 17],
        [14, 20],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [28, 20],
      b: [22, 20],
      label: 'C1',
      params: { capacitance: 3.6e-8 },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [22, 20],
      b: [14, 20],
      label: 'R1',
      params: { resistance: 10000 },
    },
    {
      id: 'W62',
      type: 'wire',
      points: [
        [28, 16],
        [28, 20],
      ],
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [14, 20],
      b: [14, 28],
      label: 'R2',
      params: { resistance: 10000 },
    },
    { id: 'G63', type: 'ground', at: [14, 28] },
    {
      id: 'W64',
      type: 'wire',
      points: [
        [14, 20],
        [8, 20],
      ],
    },
    {
      id: 'C2',
      type: 'capacitor',
      a: [8, 20],
      b: [8, 28],
      label: 'C2',
      params: { capacitance: 3.6e-8 },
    },
    { id: 'G65', type: 'ground', at: [8, 28] },
    {
      id: 'W66',
      type: 'wire',
      points: [
        [17, 15],
        [14, 15],
        [14, 10],
      ],
    },
    {
      id: 'RG',
      type: 'resistor',
      a: [6, 10],
      b: [14, 10],
      label: 'RG',
      params: { resistance: 10000 },
    },
    { id: 'G67', type: 'ground', at: [6, 10] },
    {
      id: 'R3',
      type: 'resistor',
      a: [14, 10],
      b: [20, 10],
      label: 'R3',
      params: { resistance: 10000 },
    },
    {
      id: 'RF',
      type: 'resistor',
      a: [20, 10],
      b: [28, 10],
      label: 'RF',
      params: { resistance: 12000 },
      control: {
        param: 'resistance',
        label: 'Ganho (resistor RF)',
        kind: 'slider',
        min: 5000,
        max: 30000,
        step: 500,
        unit: 'Ω',
      },
    },
    {
      id: 'W68',
      type: 'wire',
      points: [
        [28, 10],
        [28, 16],
      ],
    },
    {
      id: 'W69',
      type: 'wire',
      points: [
        [20, 10],
        [20, 6],
      ],
    },
    { id: 'D1', type: 'diode', a: [20, 6], b: [28, 6], label: 'D1', params: { model: 'signal' } },
    { id: 'D2', type: 'diode', a: [28, 3], b: [20, 3], label: 'D2', params: { model: 'signal' } },
    {
      id: 'W70',
      type: 'wire',
      points: [
        [20, 6],
        [20, 3],
      ],
    },
    {
      id: 'W71',
      type: 'wire',
      points: [
        [28, 3],
        [28, 6],
      ],
    },
    {
      id: 'W72',
      type: 'wire',
      points: [
        [28, 6],
        [28, 10],
      ],
    },
    ...monitor(32, 16, 1),
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Saída' },
    { id: 'VP', kind: 'voltage', plus: 'U1.inp', minus: 'GND', label: 'Entrada não inversora' },
  ],
});
