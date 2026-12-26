import { defineCircuit } from '../../engine';

/**
 * 31.4: the power bus of a small satellite with direct energy transfer. A
 * string of four triple-junction cells (about 10,8 V open; 0,345 A short
 * circuit at the 1.000 W/m² of the datasheet, 0,47 A in full space sun) charges a two-cell lithium battery through a
 * Schottky blocking diode, and the battery feeds the bus. Two switches
 * reproduce the faults the lesson talks about: a panel shorted to the
 * structure, and a blocking diode that failed short.
 */
export default defineCircuit({
  id: 'm31/barramento-do-satelite',
  title: 'Barramento de energia de um satélite pequeno',
  description:
    'Uma fileira de quatro células solares de tripla junção carrega uma bateria de lítio de 7,4 V através de um diodo de bloqueio Schottky, e a bateria alimenta os equipamentos de bordo, representados por uma carga de 25 Ω. Dá para mudar a luz do sol, de 0 (eclipse) a 1.361 W/m², pôr o painel em curto com a estrutura e pôr o diodo de bloqueio em curto.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'PV',
      type: 'solar-panel',
      a: [0, 0],
      b: [0, 12],
      label: 'Painel (4 células)',
      params: { irradiance: 1361, temperature: 28, voc: 10.8, isc: 0.345, cells: 36, shade: 0 },
      control: {
        param: 'irradiance',
        label: 'Sol no painel',
        kind: 'slider',
        min: 0,
        max: 1361,
        step: 1,
        unit: 'W/m²',
      },
    },
    {
      id: 'SC',
      type: 'switch',
      a: [-8, 0],
      b: [-8, 12],
      label: 'Curto do painel com a estrutura',
      params: { closed: false },
      control: { param: 'closed', label: 'Curto do painel com a estrutura', kind: 'toggle' },
    },
    {
      id: 'W0',
      type: 'wire',
      points: [
        [0, 0],
        [-8, 0],
      ],
    },
    {
      id: 'W0b',
      type: 'wire',
      points: [
        [0, 12],
        [-8, 12],
      ],
    },
    {
      id: 'D1',
      type: 'diode',
      a: [0, 0],
      b: [10, 0],
      label: 'Diodo de bloqueio',
      params: { model: 'schottky' },
    },
    {
      id: 'SD',
      type: 'switch',
      a: [0, -6],
      b: [10, -6],
      label: 'Diodo em curto',
      params: { closed: false },
      control: { param: 'closed', label: 'Diodo de bloqueio em curto', kind: 'toggle' },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 0],
        [0, -6],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [10, 0],
        [10, -6],
      ],
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [10, 0],
        [18, 0],
        [18, 3],
      ],
    },
    {
      id: 'BAT',
      type: 'battery',
      a: [18, 3],
      b: [18, 12],
      label: 'Bateria 2S (7,4 V)',
      params: { voltage: 7.4, resistance: 0.15 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [18, 0],
        [28, 0],
        [28, 3],
      ],
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [28, 3],
      b: [28, 12],
      label: 'Equipamentos de bordo',
      params: { resistance: 25, watts: 50 },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [28, 12],
        [18, 12],
        [0, 12],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 12] },
  ],
  probes: [
    { id: 'IP', kind: 'current', element: 'D1', label: 'Corrente do painel pelo diodo' },
    {
      id: 'IB',
      kind: 'current',
      element: 'BAT',
      label: 'Corrente da bateria (positiva: descarregando)',
    },
    { id: 'VB', kind: 'voltage', plus: 'BAT.a', minus: 'GND', label: 'Tensão do barramento' },
    { id: 'PL', kind: 'power', element: 'RL', label: 'Potência nos equipamentos' },
  ],
  goals: [
    {
      id: 'sol',
      description: 'Ao sol, o painel manda cerca de 0,42 A e a bateria carrega com uns 0,13 A.',
      check: { readout: 'IB', op: 'between', value: [-0.16, -0.1] },
    },
    {
      id: 'eclipse',
      description:
        'Leve o sol a zero (eclipse): a bateria assume os equipamentos, com cerca de 0,3 A.',
      check: { readout: 'IB', op: 'between', value: [0.28, 0.32] },
      solution: { 'PV.irradiance': 0 },
    },
    {
      id: 'vazamento',
      description:
        'No eclipse, ponha só o diodo em curto: a bateria passa a vazar uns 40 mA de volta pelas células.',
      check: { readout: 'PV.current', op: 'between', value: [-0.06, -0.025] },
      solution: { 'PV.irradiance': 0, 'SD.closed': true },
    },
    {
      id: 'curto-isolado',
      description:
        'Ponha o painel em curto com a estrutura: o diodo isola o defeito e a bateria só perde a carga.',
      check: { readout: 'IB', op: 'between', value: [0.28, 0.32] },
      solution: { 'SC.closed': true },
    },
    {
      id: 'curto-sem-diodo',
      description:
        'Agora ponha também o diodo em curto: a bateria despeja dezenas de ampères no defeito.',
      check: { readout: 'IB', op: '>', value: 20 },
      solution: { 'SC.closed': true, 'SD.closed': true },
    },
  ],
});
