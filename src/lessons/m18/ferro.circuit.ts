import { defineCircuit } from '../../engine';

/**
 * 18.2: a 127 V, 1.200 W dry iron. The adjustable bimetal thermostat and the
 * thermal fuse are in series with the heating element and both feel the
 * soleplate; the pilot lamp is in parallel with the element, after the
 * thermostat, so it goes out when the thermostat opens. The soleplate stores
 * 450 J/K (about half a kilogram of aluminium). Runs ten times faster than
 * real time. The numbers the lesson quotes are checked in ./m18.test.ts.
 */
export const FABRICS = [
  { value: 120, label: 'Seda e sintéticos (120 °C)' },
  { value: 160, label: 'Lã (160 °C)' },
  { value: 200, label: 'Algodão e linho (200 °C)' },
];

export default defineCircuit({
  id: 'm18/ferro',
  title: 'Ferro de passar com termostato e fusível térmico',
  description:
    'A tomada de 127 V alimenta um ferro de 1.200 W. A corrente passa pelo termostato, pelo fusível térmico de 240 °C e pela resistência, tudo em série; a lâmpada-piloto fica em paralelo com a resistência. O termostato e o fusível térmico estão presos na base e sentem a temperatura dela. Com o seletor em algodão, a base chega a 200 °C em cerca de um minuto e meio, o termostato abre, a lâmpada apaga e a temperatura passa a oscilar entre 185 °C e 200 °C. Dá para colar o contato do termostato, romper a resistência e encostar o ferro em roupa úmida. A simulação corre dez vezes mais rápido que o tempo real.',
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.05, speed: 10 },
  elements: [
    {
      id: 'REDE',
      type: 'mains',
      at: [0, 12],
      label: 'Tomada 127 V',
      params: { voltage: 127, impedance: 0.3 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 10],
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
      label: 'Plugue',
      params: { closed: true },
      control: { param: 'closed', label: 'Ferro na tomada', kind: 'toggle' },
    },
    {
      id: 'TE',
      type: 'thermostat',
      a: [11, 2],
      b: [18, 2],
      label: 'Termostato',
      params: { setpoint: 200, hysteresis: 15, heater: 'R1', fault: 'none' },
      control: [
        { param: 'setpoint', label: 'Seletor de tecido', kind: 'select', options: FABRICS },
        {
          param: 'fault',
          label: 'Termostato',
          kind: 'select',
          options: [
            { value: 'none', label: 'Bom' },
            { value: 'welded', label: 'Contato colado' },
            { value: 'open', label: 'Contato que não fecha' },
          ],
        },
      ],
    },
    {
      id: 'FT',
      type: 'thermal-fuse',
      a: [18, 2],
      b: [26, 2],
      label: 'Fusível térmico',
      params: { cutoff: 240, heater: 'R1' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [26, 2],
        [29, 2],
        [29, 4],
      ],
    },
    {
      id: 'R1',
      type: 'heating-element',
      a: [29, 4],
      b: [29, 12],
      label: 'Resistência',
      params: { voltage: 127, power: 1200, heatCapacity: 450, loss: 1.5, load: 0, fault: 'none' },
      control: [
        {
          param: 'load',
          label: 'Uso',
          kind: 'select',
          options: [
            { value: 0, label: 'Parado no descanso' },
            { value: 3, label: 'Passando roupa úmida' },
          ],
        },
        {
          param: 'fault',
          label: 'Resistência',
          kind: 'select',
          options: [
            { value: 'none', label: 'Boa' },
            { value: 'open', label: 'Rompida' },
          ],
        },
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [29, 2],
        [43, 2],
        [43, 4],
      ],
    },
    {
      id: 'LP',
      type: 'lamp',
      a: [43, 4],
      b: [43, 12],
      label: 'Lâmpada-piloto',
      params: { voltage: 127, power: 1, thermalTime: 0.6 },
    },
    {
      id: 'W4',
      type: 'wire',
      label: 'Neutro',
      points: [
        [2, 12],
        [22, 12],
        [22, 14],
        [29, 14],
        [29, 12],
      ],
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [29, 14],
        [43, 14],
        [43, 12],
      ],
    },
  ],
  probes: [
    { id: 'I', kind: 'current', element: 'R1', label: 'Corrente na resistência' },
    { id: 'VT', kind: 'voltage', plus: 'TE.a', minus: 'TE.b', label: 'Tensão no termostato' },
  ],
  scene3d: {
    scene: 'ferro',
    bindings: {
      temperature: 'R1.temperature',
      power: 'R1.power',
      pilot: 'LP.brightness',
      closed: 'TE.closed',
      blown: 'FT.blown',
      setpoint: 'TE.setpoint',
    },
  },
  goals: [
    {
      id: 'corrente',
      description: 'Aquecendo, o ferro puxa cerca de 9,2 A.',
      check: { readout: 'I', op: 'between', value: [9.0, 9.5] },
      at: 5,
    },
    {
      id: 'algodao',
      description: 'Em algodão, a base oscila entre 185 °C e 200 °C.',
      check: { readout: 'R1.temperature', op: 'between', value: [183, 202] },
      at: 300,
    },
    {
      id: 'seda',
      description: 'Em seda, a base oscila entre 105 °C e 120 °C.',
      check: { readout: 'R1.temperature', op: 'between', value: [103, 122] },
      at: 300,
      solution: { 'TE.setpoint': 120 },
    },
    {
      id: 'colado',
      description: 'Com o contato do termostato colado, o fusível térmico abre.',
      check: { readout: 'FT.blown', op: '==', value: true },
      at: 150,
      solution: { 'TE.fault': 'welded' },
    },
  ],
});
