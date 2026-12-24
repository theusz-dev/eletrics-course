import { defineCircuit } from '../../engine';

/**
 * 18.5: the compressor of a refrigerator, a split-phase motor with a PTC
 * starting relay and an overload protector. The PTC takes the start winding
 * out in a few seconds; without it the motor hums at locked-rotor current
 * until the protector opens. `load` is the piston torque: high right after a
 * stop, before the pressures equalize. The numbers the lesson quotes are
 * checked in ./m18.test.ts.
 */
export default defineCircuit({
  id: 'm18/compressor',
  title: 'Partida do compressor da geladeira',
  description:
    'A tomada de 127 V passa pelo termostato e pelo protetor térmico e chega ao compressor. O enrolamento de marcha recebe a tensão direto; o de partida, pelo relé PTC. Na partida a corrente passa de 4 A, o PTC esquenta em poucos segundos e tira o enrolamento de partida, e o compressor segue com pouco mais de 1 A. Com o relé aberto, o compressor zumbe parado e o protetor térmico abre e fecha sem parar.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    {
      id: 'REDE',
      type: 'mains',
      at: [-5, 17],
      label: 'Tomada 127 V',
      params: { voltage: 127, impedance: 0.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-3, 15],
        [4, 15],
        [4, 2],
        [6, 2],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [6, 2],
      b: [11, 2],
      label: 'Termostato',
      params: { closed: true },
      control: { param: 'closed', label: 'Termostato pedindo frio', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [11, 2],
        [16, 2],
      ],
    },
    {
      id: 'PT',
      type: 'overload-protector',
      a: [16, 2],
      b: [24, 2],
      label: 'Protetor térmico',
      params: { fault: 'none' },
      control: {
        param: 'fault',
        label: 'Protetor térmico',
        kind: 'select',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'open', label: 'Aberto' },
        ],
      },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [24, 2],
        [28, 2],
        [30, 2],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [28, 2],
        [28, 10],
        [32, 10],
      ],
    },
    {
      id: 'RP',
      type: 'ptc-starter',
      a: [30, 2],
      b: [38, 2],
      label: 'Relé PTC',
      params: { resistance: 15, fault: 'none' },
      control: {
        param: 'fault',
        label: 'Relé de partida',
        kind: 'select',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'open', label: 'Aberto (pastilha quebrada)' },
        ],
      },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [38, 2],
        [40, 2],
        [40, 10],
        [36, 10],
      ],
    },
    // w1 (32,10) is the run winding, w2 (36,10) the start winding, common (34,16).
    {
      id: 'M1',
      type: 'ac-motor-1ph-cap',
      at: [34, 13],
      label: 'Compressor',
      params: { power: 120, voltage: 127, poles: 2, inertia: 0.0004, load: 0.1, auxResistance: 20 },
      control: {
        param: 'load',
        label: 'Pressão no compressor',
        kind: 'select',
        options: [
          { value: 0.1, label: 'Equalizada (parado há minutos)' },
          { value: 0.6, label: 'Alta (acabou de desligar)' },
        ],
      },
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [-3, 17],
        [34, 17],
        [34, 16],
      ],
    },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'S1', label: 'Corrente total' },
    { id: 'IP', kind: 'current', element: 'RP', label: 'Corrente de partida (PTC)' },
  ],
  scene3d: {
    scene: 'compressor',
    bindings: {
      rpm: 'M1.rpm',
      closed: 'PT.closed',
      temperature: 'M1.temperature',
      humming: 'M1.humming',
    },
  },
  goals: [
    {
      id: 'marcha',
      description: 'Depois da partida, a corrente cai para pouco mais de 1 A.',
      check: { readout: 'I', op: 'between', value: [1.05, 1.3] },
      at: 15,
    },
    {
      id: 'sem-rele',
      description: 'Sem o relé de partida, o protetor térmico abre.',
      check: { readout: 'PT.trips', op: '>=', value: 1 },
      at: 25,
      solution: { 'RP.fault': 'open' },
    },
  ],
});
