import { defineCircuit } from '../../engine';

/**
 * 22.3: the B+ voltage seen on a scope, with AC coupling drawn as the series
 * capacitor it is (as in m03/osc-ondulacao). The three phases and the six
 * diodes are computed for real, so a failed diode shows its gap.
 */
export default defineCircuit({
  id: 'm22/ondulacao',
  title: 'Ondulação do alternador no osciloscópio',
  description:
    'O alternador alimenta a bateria e uma carga de cerca de 40 A, com o motor a 2.000 rpm. O canal 1 do osciloscópio vê a tensão inteira no B+; o canal 2 passa por um capacitor antes da entrada de 1 MΩ, como no acoplamento CA, e vê só a ondulação. Você compara o alternador bom com um diodo aberto e com um diodo em curto.',
  analysis: { kind: 'transient', dt: 2e-5, speed: 0.02 },
  elements: [
    {
      id: 'G1',
      type: 'alternator',
      at: [6, 8],
      label: 'Alternador',
      params: { engineRpm: 2000, fieldTime: 0.004 },
      control: {
        param: 'fault',
        label: 'Ponte de diodos',
        kind: 'select',
        options: [
          { value: 'nenhum', label: 'Os seis diodos bons' },
          { value: 'diodo-aberto', label: 'Um diodo aberto' },
          { value: 'diodo-curto', label: 'Um diodo em curto' },
        ],
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [6, 4],
        [6, 0],
        [16, 0],
        [24, 0],
        [34, 0],
      ],
    },
    {
      id: 'LP',
      type: 'lamp',
      a: [0, 0],
      b: [0, 7],
      label: 'Luz da bateria',
      params: { voltage: 12, power: 2 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [0, 0],
        [6, 0],
      ],
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [0, 7],
        [2, 7],
      ],
    },
    {
      id: 'B1',
      type: 'car-battery',
      a: [16, 0],
      b: [16, 16],
      label: 'Bateria',
      params: { soc: 0.9 },
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [24, 0],
      b: [24, 16],
      label: 'Consumo',
      params: { resistance: 0.35, watts: 2000 },
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [34, 0],
      b: [42, 0],
      label: 'Acoplamento CA',
      params: { capacitance: 22e-9, ic: 14.17 },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [42, 0],
      b: [42, 16],
      label: 'Entrada 1 MΩ',
      params: { resistance: 1e6 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [42, 16],
        [24, 16],
        [16, 16],
        [6, 16],
        [6, 12],
      ],
    },
    { id: 'G', type: 'ground', at: [16, 16] },
  ],
  probes: [
    { id: 'VDC', kind: 'voltage', plus: 'B1.a', minus: 'GND', label: 'CH1, B+ (acoplamento CC)' },
    { id: 'VAC', kind: 'voltage', plus: 'R2.a', minus: 'GND', label: 'CH2, ondulação (CA)' },
  ],
});
