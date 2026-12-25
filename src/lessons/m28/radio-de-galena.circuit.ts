import { defineCircuit } from '../../engine';

/**
 * 28.5: a crystal radio at the real frequencies. The antenna brings three
 * AM stations at once (640, 1.000 and 1.400 kHz, tones of 400 Hz, 1 kHz and
 * 2 kHz). The 240 µH coil and the variable capacitor pick one; a germanium
 * diode (Is = 0,5 µA, n = 1,5, typical: about 0,2 V at 0,1 mA) and the 1 nF
 * capacitor across a 47 kΩ crystal earphone recover the envelope. 20 ns
 * steps, so 1 ms of radio takes 50.000 steps. Values quoted in the lesson
 * are checked in ./m28.test.ts.
 */
export default defineCircuit({
  id: 'm28/radio-de-galena',
  title: 'Rádio de galena',
  description:
    'A antena, com 20 kΩ de resistência, traz três estações AM ao mesmo tempo: 640 kHz com um tom de 400 Hz, 1.000 kHz com um tom de 1 kHz e 1.400 kHz com um tom de 2 kHz. Ela alimenta uma bobina de 240 µH em paralelo com um capacitor variável. Do topo do circuito sintonizado sai um diodo de germânio para um capacitor de 1 nF, que pode ser desligado por uma chave, e um fone de cristal de 47 kΩ. Com 258 pF, o circuito pega a estação de 640 kHz; com 106 pF, a de 1.000 kHz; com 54 pF, a de 1.400 kHz. Entre elas, o áudio quase some. Sem o capacitor de 1 nF, a saída fica cheia de pedaços da portadora.',
  analysis: { kind: 'transient', dt: 2e-8, speed: 0.001, tStop: 0.008 },
  elements: [
    {
      id: 'ANT',
      type: 'rf-source',
      a: [0, 0],
      b: [0, 20],
      label: 'Antena e terra',
      params: { signal: 'estacoes', amplitude: 1, rout: 20000 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [10, 0],
      ],
    },
    {
      id: 'L1',
      type: 'inductor',
      a: [10, 0],
      b: [10, 20],
      label: 'Bobina, 240 µH',
      params: { inductance: 240e-6, resistance: 8 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [20, 0],
      ],
    },
    {
      id: 'CV',
      type: 'capacitor',
      a: [20, 0],
      b: [20, 20],
      label: 'Capacitor variável',
      params: { capacitance: 180e-12 },
      control: {
        param: 'capacitance',
        label: 'Capacitor variável (sintonia)',
        kind: 'slider',
        min: 30e-12,
        max: 400e-12,
        step: 1e-12,
        unit: 'F',
      },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [20, 0],
        [24, 0],
      ],
    },
    {
      id: 'D1',
      type: 'diode',
      a: [24, 0],
      b: [34, 0],
      label: 'Diodo de germânio',
      params: { model: 'signal', is: 5e-7, n: 1.5, rs: 20 },
    },
    {
      id: 'S1',
      type: 'switch',
      a: [34, 0],
      b: [34, 9],
      label: 'Liga o capacitor do fone',
      params: { closed: true },
      control: { param: 'closed', label: 'Capacitor de 1 nF ligado', kind: 'toggle' },
    },
    {
      id: 'CF',
      type: 'capacitor',
      a: [34, 9],
      b: [34, 20],
      label: '1 nF',
      params: { capacitance: 1e-9 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [34, 0],
        [44, 0],
      ],
    },
    {
      id: 'FONE',
      type: 'resistor',
      a: [44, 0],
      b: [44, 20],
      label: 'Fone de cristal, 47 kΩ',
      params: { resistance: 47000 },
    },
    {
      id: 'WG',
      type: 'wire',
      points: [
        [44, 20],
        [34, 20],
        [20, 20],
        [10, 20],
        [0, 20],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 20] },
  ],
  probes: [
    { id: 'VT', kind: 'voltage', plus: 'L1.a', minus: 'GND', label: 'Circuito sintonizado' },
    { id: 'VA', kind: 'voltage', plus: 'FONE.a', minus: 'GND', label: 'Áudio no fone' },
  ],
  goals: [
    {
      id: 'entre-estacoes',
      description: 'Com 180 pF, entre duas estações, o fone quase não recebe nada.',
      check: { readout: 'VA', op: '<', value: 0.2 },
    },
    {
      id: 'radio-b',
      description: 'Sintonize a estação de 1.000 kHz (cerca de 106 pF).',
      check: { readout: 'VA', op: '>', value: 0.22 },
      solution: { 'CV.capacitance': 106e-12 },
    },
    {
      id: 'radio-a',
      description: 'Sintonize a estação de 640 kHz (cerca de 258 pF).',
      check: { readout: 'VA', op: '>', value: 0.3 },
      solution: { 'CV.capacitance': 258e-12 },
    },
  ],
});
