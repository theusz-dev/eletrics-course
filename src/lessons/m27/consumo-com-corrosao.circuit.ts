import { defineCircuit } from '../../engine';

/**
 * 27.9: what corrosion does to a phone that is off. The board takes about
 * 50 µA from the battery while off (typical); a corrosion path from
 * VDD_MAIN to ground adds to it: 0,19 mA for a damp film, 3,9 mA for light
 * corrosion, 77 mA (and 0,3 W of heat) for a heavy bridge. 4.000 mAh last
 * 52 hours at 77 mA.
 */
export const LEAKS = [
  { value: 1e9, label: 'Placa limpa e seca' },
  { value: 20000, label: 'Umidade entre os pinos (20 kΩ)' },
  { value: 1000, label: 'Corrosão leve (1 kΩ)' },
  { value: 50, label: 'Ponte de corrosão (50 Ω)' },
];

export default defineCircuit({
  id: 'm27/consumo-com-corrosao',
  title: 'Consumo de um celular desligado com corrosão',
  description:
    'Uma bateria de 3,85 V alimenta a placa desligada, que consome cerca de 50 µA. Um caminho de corrosão entre a linha principal e o terra aumenta o consumo: 0,19 mA com umidade, 3,9 mA com corrosão leve e 77 mA com uma ponte de corrosão, que também esquenta.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'BAT',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Bateria 3,85 V',
      params: { voltage: 3.85 },
    },
    {
      id: 'W1',
      type: 'wire',
      label: 'VDD_MAIN',
      points: [
        [0, 0],
        [12, 0],
        [26, 0],
      ],
    },
    {
      id: 'RPLACA',
      type: 'resistor',
      a: [12, 0],
      b: [12, 16],
      label: 'Placa desligada (50 µA)',
      params: { resistance: 77000, watts: 1 },
    },
    {
      id: 'RFUGA',
      type: 'resistor',
      a: [26, 0],
      b: [26, 16],
      label: 'Corrosão',
      params: { resistance: 1e9, watts: 10 },
      control: { param: 'resistance', label: 'Estado da placa', kind: 'select', options: LEAKS },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [26, 16],
        [12, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'BAT', label: 'Corrente da bateria' },
    { id: 'P', kind: 'power', element: 'RFUGA', label: 'Calor na corrosão' },
  ],
  goals: [
    {
      id: 'limpa',
      description: 'Limpa e seca, a placa desligada puxa só 50 µA.',
      check: { readout: 'BAT.current', op: 'between', value: [4.9e-5, 5.1e-5] },
    },
    {
      id: 'ponte',
      description: 'Com a ponte de corrosão, a corrente passa de 77 mA.',
      check: { readout: 'BAT.current', op: 'between', value: [0.077, 0.078] },
      solution: { 'RFUGA.resistance': 50 },
    },
  ],
});
