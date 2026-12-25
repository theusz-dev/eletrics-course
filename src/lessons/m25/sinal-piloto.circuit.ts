import { defineCircuit } from '../../engine';

/**
 * 25.7: the control pilot (CP) of a type 2 charging cable, with the PWM
 * frozen at its +12 V level. The station feeds the CP wire through 1 kΩ; the
 * car answers with a diode and 2,74 kΩ (connected, 9 V) and closes S2 to add
 * 1,3 kΩ when it wants to charge (6 V). Unplugged, the wire stays at 12 V.
 * Values as in IEC 61851-1.
 */
export default defineCircuit({
  id: 'm25/sinal-piloto',
  title: 'O fio piloto entre a estação e o carro',
  description:
    'A estação de recarga liga o fio piloto a 12 V através de um resistor de 1 quilo-ohm. Dentro do carro, um diodo e um resistor de 2,74 quilo-ohms vão do fio piloto à terra, e uma chave do carro acrescenta um resistor de 1,3 quilo-ohm em paralelo quando ele quer carregar. Com o cabo solto, a estação lê 12 V; com o carro ligado, cerca de 9 V; com o carro pedindo carga, cerca de 6 V. É por essa tensão que a estação sabe quando pode energizar o cabo.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'VS',
      type: 'dc-voltage',
      a: [0, 4],
      b: [0, 16],
      label: 'Estação: +12 V',
      params: { voltage: 12 },
    },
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
      id: 'R1',
      type: 'resistor',
      a: [4, 0],
      b: [10, 0],
      label: '1 kΩ (estação)',
      params: { resistance: 1000, watts: 1 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [12, 0],
      b: [18, 0],
      label: 'Plugue',
      control: { param: 'closed', label: 'Cabo ligado no carro', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [12, 0],
      ],
    },
    {
      id: 'D1',
      type: 'diode',
      a: [18, 0],
      b: [24, 0],
      label: 'Diodo (carro)',
      params: { model: 'signal' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [24, 0],
        [30, 0],
        [30, 4],
      ],
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [24, 4],
      b: [24, 16],
      label: '2,74 kΩ (carro)',
      params: { resistance: 2740, watts: 0.25 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [24, 0],
        [24, 4],
      ],
    },
    {
      id: 'S2',
      type: 'switch',
      a: [30, 4],
      b: [30, 9],
      label: 'S2',
      control: { param: 'closed', label: 'Carro pede carga (S2)', kind: 'toggle' },
    },
    {
      id: 'R3',
      type: 'resistor',
      a: [30, 9],
      b: [30, 16],
      label: '1,3 kΩ (carro)',
      params: { resistance: 1300, watts: 0.25 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [30, 16],
        [30, 20],
        [24, 20],
        [0, 20],
        [0, 16],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [24, 16],
        [24, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'VCP', kind: 'voltage', plus: 'R1.b', minus: 'GND', label: 'Tensão no fio piloto' },
    { id: 'ICP', kind: 'current', element: 'R1', label: 'Corrente no fio piloto' },
  ],
  goals: [
    {
      id: 'solto',
      description: 'Com o cabo solto, a estação lê 12 V no fio piloto.',
      check: { readout: 'VCP', op: 'between', value: [11.9, 12.1] },
    },
    {
      id: 'ligado',
      description: 'Com o cabo no carro, o fio piloto cai para cerca de 9 V.',
      check: { readout: 'VCP', op: 'between', value: [8.5, 9.5] },
      solution: { 'S1.closed': true },
    },
    {
      id: 'carregando',
      description: 'Com o carro pedindo carga, o fio piloto fica perto de 6 V.',
      check: { readout: 'VCP', op: 'between', value: [5.5, 6.5] },
      solution: { 'S1.closed': true, 'S2.closed': true },
    },
  ],
});
