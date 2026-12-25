import { defineCircuit } from '../../engine';

/**
 * 18.4: a 127 V blender. The universal motor has field, brushes and armature
 * in series; the speed keys choose how many turns of the field are used, and
 * `fanLoad` is what is in the jar. The thermal fuse sits on the winding. The
 * numbers the lesson quotes are checked in ./m18.test.ts.
 */
export const BLENDER_SPEEDS = [
  { value: 1, label: '3 (menos espiras no campo)' },
  { value: 1.3, label: '2' },
  { value: 1.6, label: '1 (todas as espiras)' },
];
export const JAR = [
  { value: 0, label: 'Copo vazio' },
  { value: 5e-8, label: 'Suco' },
  { value: 1.5e-7, label: 'Massa grossa' },
];

export default defineCircuit({
  id: 'm18/liquidificador',
  title: 'Liquidificador com motor universal',
  description:
    'A tomada de 127 V alimenta o motor universal de um liquidificador pela chave e pelo fusível térmico de 130 °C. Com suco no copo e na velocidade 3, o motor gira a cerca de 16.000 rpm; com o copo vazio, passa de 25.000 rpm. Dá para trocar a velocidade, mudar o que está no copo, gastar as escovas e travar a lâmina.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    {
      id: 'REDE',
      type: 'mains',
      at: [-5, 12],
      label: 'Tomada 127 V',
      params: { voltage: 127, impedance: 0.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [-3, 10],
        [4, 10],
        [4, 2],
        [6, 2],
      ],
    },
    {
      id: 'S1',
      type: 'switch',
      a: [6, 2],
      b: [11, 2],
      label: 'Chave',
      params: { closed: true },
      control: { param: 'closed', label: 'Liquidificador ligado', kind: 'toggle' },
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
      id: 'FT',
      type: 'thermal-fuse',
      a: [16, 2],
      b: [24, 2],
      label: 'Fusível térmico',
      params: { cutoff: 130, heater: 'M1' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [24, 2],
        [31, 2],
        [31, 3],
      ],
    },
    {
      id: 'M1',
      type: 'universal-motor',
      a: [31, 3],
      b: [31, 11],
      label: 'Motor universal',
      params: { field: 1, fanLoad: 5e-8, load: 0, brushes: 'good' },
      control: [
        { param: 'field', label: 'Tecla de velocidade', kind: 'select', options: BLENDER_SPEEDS },
        { param: 'fanLoad', label: 'No copo', kind: 'select', options: JAR },
        {
          param: 'brushes',
          label: 'Escovas',
          kind: 'select',
          options: [
            { value: 'good', label: 'Boas' },
            { value: 'worn', label: 'Gastas' },
            { value: 'gone', label: 'Sem contato' },
          ],
        },
        {
          param: 'load',
          label: 'Lâmina',
          kind: 'select',
          options: [
            { value: 0, label: 'Livre' },
            { value: 3, label: 'Travada' },
          ],
        },
      ],
    },
    {
      id: 'WN',
      type: 'wire',
      label: 'Neutro',
      points: [
        [-3, 12],
        [31, 12],
        [31, 11],
      ],
    },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'S1', label: 'Corrente' },
    { id: 'VM', kind: 'voltage', plus: 'M1.a', minus: 'M1.b', label: 'Tensão no motor' },
  ],
  scene3d: {
    scene: 'liquidificador',
    bindings: { rpm: 'M1.rpm', sparks: 'M1.sparks', field: 'M1.field', voltage: 'VM' },
  },
  goals: [
    {
      id: 'suco',
      description: 'Batendo suco na velocidade 3, o motor gira perto de 16.000 rpm.',
      check: { readout: 'M1.rpm', op: 'between', value: [15500, 16500] },
      at: 10,
    },
    {
      id: 'vazio',
      description: 'Com o copo vazio, o motor passa de 25.000 rpm.',
      check: { readout: 'M1.rpm', op: '>', value: 25000 },
      at: 15,
      solution: { 'M1.fanLoad': 0 },
    },
    {
      id: 'travado',
      description: 'Com a lâmina travada, o fusível térmico abre.',
      check: { readout: 'FT.blown', op: '==', value: true },
      at: 45,
      solution: { 'M1.load': 3 },
    },
  ],
});
