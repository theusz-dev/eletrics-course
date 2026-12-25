import { defineCircuit } from '../../engine';

/**
 * 30.4: why PoE uses 48 V. The same 6 W camera fed through a network cable
 * at 12 V, 24 V or 48 V. The cable is drawn as one resistor, the round
 * trip of the pairs that carry the current: about 9 Ω for 100 m of copper
 * Cat5e or Cat6 (24 AWG, two wires in parallel each way), about 1,6 times
 * that in copper-clad aluminium (CCA). The camera is drawn as the resistor
 * it is at its rated voltage; a real one, with a converter inside, draws a
 * little more current when the voltage drops, so the real loss is a little
 * worse.
 */
export const SOURCE_OPTIONS = [
  { value: 48, label: '48 V (PoE padrão)' },
  { value: 24, label: '24 V (PoE passivo)' },
  { value: 12, label: '12 V (fonte comum pelo cabo)' },
];

export const CABLE_OPTIONS = [
  { value: 1.8, label: 'Cobre, 20 m (1,8 Ω)' },
  { value: 9, label: 'Cobre, 100 m (9 Ω)' },
  { value: 14.4, label: 'Alumínio cobreado (CCA), 100 m (14,4 Ω)' },
];

export const LOAD_OPTIONS = [
  { value: 384, label: 'Câmera de 6 W para 48 V (384 Ω)' },
  { value: 96, label: 'Câmera de 6 W para 24 V (96 Ω)' },
  { value: 24, label: 'Câmera de 6 W para 12 V (24 Ω)' },
];

export default defineCircuit({
  id: 'm30/poe-queda',
  title: 'A mesma câmera em 12 V, 24 V e 48 V',
  description:
    'Uma fonte alimenta uma câmera de 6 W por um cabo de rede. O cabo é um resistor: cerca de 9 Ω na ida e volta de 100 m de cobre e 14,4 Ω em alumínio cobreado. Em 48 V, a câmera puxa 0,12 A e o cabo de 100 m come pouco mais de 1 V. Em 12 V, ela puxa perto de 0,36 A e o mesmo cabo derruba a tensão na câmera para 8,7 V, longe dos 12 V de que ela precisa.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'VF',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Fonte no rack',
      params: { voltage: 48 },
      control: {
        param: 'voltage',
        label: 'Tensão da fonte',
        kind: 'select',
        options: SOURCE_OPTIONS,
      },
    },
    {
      id: 'RCABO',
      type: 'resistor',
      a: [0, 0],
      b: [18, 0],
      label: 'Cabo (ida e volta)',
      params: { resistance: 9, watts: 5 },
      control: { param: 'resistance', label: 'Cabo', kind: 'select', options: CABLE_OPTIONS },
    },
    {
      id: 'CAM',
      type: 'resistor',
      a: [18, 0],
      b: [18, 16],
      label: 'Câmera',
      params: { resistance: 384, watts: 10 },
      control: { param: 'resistance', label: 'Câmera', kind: 'select', options: LOAD_OPTIONS },
    },
    {
      id: 'WG',
      type: 'wire',
      label: 'Retorno (incluído no resistor do cabo)',
      points: [
        [18, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'VCAM', kind: 'voltage', plus: 'CAM.a', minus: 'CAM.b', label: 'Tensão na câmera' },
    { id: 'I', kind: 'current', element: 'CAM', label: 'Corrente no cabo' },
  ],
  goals: [
    {
      id: '48v',
      description: 'Em 48 V e 100 m de cobre, a câmera recebe perto de 46,9 V.',
      check: { readout: 'VCAM', op: 'between', value: [46.8, 47.0] },
    },
    {
      id: '12v-100m',
      description: 'Em 12 V e 100 m de cobre, a câmera recebe só 8,7 V.',
      check: { readout: 'VCAM', op: 'between', value: [8.6, 8.8] },
      solution: { 'VF.voltage': 12, 'CAM.resistance': 24 },
    },
    {
      id: '12v-20m',
      description: 'Em 12 V e 20 m de cobre, a câmera recebe 11,1 V.',
      check: { readout: 'VCAM', op: 'between', value: [11.0, 11.2] },
      solution: { 'VF.voltage': 12, 'CAM.resistance': 24, 'RCABO.resistance': 1.8 },
    },
    {
      id: '48v-cca',
      description: 'Em 48 V, mesmo com 100 m de CCA, a câmera recebe mais de 46 V.',
      check: { readout: 'VCAM', op: '>', value: 46 },
      solution: { 'RCABO.resistance': 14.4 },
    },
    {
      id: 'perda-12v',
      description: 'Em 12 V e 100 m de cobre, o cabo esquenta com mais de 1 W.',
      check: { readout: 'RCABO.power', op: '>', value: 1 },
      solution: { 'VF.voltage': 12, 'CAM.resistance': 24 },
    },
  ],
});
