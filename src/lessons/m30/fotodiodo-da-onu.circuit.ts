import { defineCircuit } from '../../engine';

/**
 * 30.8: the receiver of an ONU. The photodiode turns light into current,
 * about 0,9 A per watt at 1490 nm (typical InGaAs); here it is a current
 * source into a 10 kΩ resistor, which stands for the amplifier that
 * follows. Each 10 dB less light is ten times less current: −8 dBm
 * (158 µW) gives 1,43 V, −18 dBm 0,14 V, −28 dBm only 14 mV.
 */
const R = 0.9;
const uw = (dbm: number) => 1e-3 * 10 ** (dbm / 10);

export const LIGHT_OPTIONS = [
  { value: R * uw(-8), label: '−8 dBm: 158 µW (o máximo da ONU)' },
  { value: R * uw(-18), label: '−18 dBm: 15,8 µW (sinal bom)' },
  { value: R * uw(-28), label: '−28 dBm: 1,58 µW (o limite)' },
  { value: 0, label: 'Fibra rompida: nenhuma luz' },
];

export default defineCircuit({
  id: 'm30/fotodiodo-da-onu',
  title: 'O fotodiodo da ONU',
  description:
    'O fotodiodo da ONU transforma luz em corrente, cerca de 0,9 ampère por watt de luz. A corrente passa por um resistor de 10 kΩ, que faz o papel do amplificador. Com −8 dBm de luz, a saída fica em 1,43 V; com −18 dBm, em 0,14 V; com −28 dBm, em apenas 14 mV. Cada 10 dB a menos é dez vezes menos sinal.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'PD',
      type: 'dc-current',
      a: [0, 0],
      b: [0, 14],
      label: 'Fotodiodo (corrente da luz)',
      params: { current: R * uw(-18) },
      control: { param: 'current', label: 'Luz que chega', kind: 'select', options: LIGHT_OPTIONS },
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [12, 0],
      b: [12, 14],
      label: 'Amplificador (10 kΩ)',
      params: { resistance: 10000, watts: 0.125 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [12, 0],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [12, 14],
        [0, 14],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 14] },
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'RL.a', minus: 'GND', label: 'Sinal na saída' },
    { id: 'IPD', kind: 'current', element: 'RL', label: 'Corrente do fotodiodo' },
  ],
  goals: [
    {
      id: 'bom',
      description: 'Com −18 dBm, a saída fica perto de 0,14 V.',
      check: { readout: 'VOUT', op: 'between', value: [0.14, 0.145] },
    },
    {
      id: 'maximo',
      description: 'Com −8 dBm, a saída fica perto de 1,43 V.',
      check: { readout: 'VOUT', op: 'between', value: [1.42, 1.44] },
      solution: { 'PD.current': R * uw(-8) },
    },
    {
      id: 'limite',
      description: 'Com −28 dBm, sobram só 14 mV.',
      check: { readout: 'VOUT', op: 'between', value: [0.0139, 0.0145] },
      solution: { 'PD.current': R * uw(-28) },
    },
  ],
});
