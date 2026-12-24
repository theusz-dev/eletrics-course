import { defineCircuit } from '../../engine';

/**
 * 17.4: the door phone and the electric lock of the pedestrian gate. The
 * door phone's transformer (127 V to about 12 V CA, 20 VA) feeds the lock
 * through two buttons in parallel, the one on the handset inside the house
 * and an exit button in the garden, and through the cable to the gate. The
 * lock (12 V, 12 Ω) releases above 60 % of its rated current, in CA as in
 * CC. Cable resistances as in lesson 5.2 (out and back): 1,5 mm² copper
 * ≈ 0,0121 Ω/m, interphone cable with 0,40 mm conductors ≈ 0,137 Ω/m.
 * Goals checked in ./m17.test.ts.
 */
const CCI = 0.137;
const PP = 0.0121;
const roundTrip = (metres: number, ohmsPerMetre: number, pairs = 1) =>
  Number(((2 * metres * ohmsPerMetre) / pairs).toFixed(2));

export const GATE_CABLES = {
  grosso: roundTrip(30, PP),
  longo: roundTrip(40, CCI),
  dobrado: roundTrip(40, CCI, 2),
};

export default defineCircuit({
  id: 'm17/porteiro',
  title: 'Porteiro eletrônico e fechadura do portão',
  description: `A rede de 127 V alimenta o transformador do porteiro eletrônico, que entrega cerca de 12 V em corrente alternada no secundário, isolado da rede. Dois botões em paralelo comandam a fechadura: o do monofone do interfone, dentro de casa, e um botão de saída no jardim. Do botão, o cabo vai até o portão, onde está a fechadura elétrica de 12 V e 12 Ω, que destrava com pelo menos 0,6 A. O cabo pode ser trocado: 30 m de cabo de 1,5 mm² (${GATE_CABLES.grosso.toLocaleString('pt-BR')} Ω, ida e volta), 40 m de cabo de interfone de 0,40 mm (${GATE_CABLES.longo.toLocaleString('pt-BR')} Ω) ou esse mesmo cabo usando dois pares juntos (${GATE_CABLES.dobrado.toLocaleString('pt-BR')} Ω).`,
  analysis: { kind: 'quasi-static', frequency: 60, dtMech: 0.01 },
  elements: [
    { id: 'R', type: 'mains', at: [0, 6], label: 'Rede 127 V', params: { voltage: 127 } },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 4],
        [10, 4],
      ],
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [2, 6],
        [6, 6],
        [6, 8],
        [10, 8],
      ],
    },
    {
      id: 'T1',
      type: 'transformer',
      at: [12, 6],
      label: 'Trafo do porteiro',
      params: {
        ratio: 9.6,
        inductance: 20,
        coupling: 0.998,
        rPrimary: 40,
        rSecondary: 0.4,
        voltage: 127,
        power: 20,
      },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [14, 4],
        [18, 4],
      ],
    },
    {
      id: 'S1',
      type: 'push-button',
      a: [18, 4],
      b: [24, 4],
      label: 'Botão do interfone',
      control: {
        param: 'pressed',
        label: 'Botão do interfone (dentro de casa)',
        kind: 'momentary',
      },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [18, 4],
        [18, 0],
      ],
    },
    {
      id: 'S2',
      type: 'push-button',
      a: [18, 0],
      b: [24, 0],
      label: 'Botão de saída',
      control: { param: 'pressed', label: 'Botão de saída (no jardim)', kind: 'momentary' },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [24, 0],
        [24, 4],
      ],
    },
    {
      id: 'W6',
      type: 'wire',
      points: [
        [24, 4],
        [26, 4],
      ],
    },
    {
      id: 'RC',
      type: 'resistor',
      a: [26, 4],
      b: [34, 4],
      label: 'Cabo até o portão (ida e volta)',
      params: { resistance: GATE_CABLES.grosso, watts: 50 },
      control: {
        param: 'resistance',
        label: 'Cabo da casa até o portão',
        kind: 'select',
        options: [
          { value: GATE_CABLES.grosso, label: 'Cabo de 1,5 mm², 30 m' },
          { value: GATE_CABLES.longo, label: 'Cabo de interfone (0,40 mm), 40 m' },
          { value: GATE_CABLES.dobrado, label: 'Cabo de interfone, 40 m, dois pares juntos' },
        ],
      },
    },
    {
      id: 'W7',
      type: 'wire',
      points: [
        [34, 4],
        [38, 4],
      ],
    },
    {
      id: 'FE1',
      type: 'electric-lock',
      a: [38, 4],
      b: [38, 8],
      label: 'Fechadura 12 V',
      params: { voltage: 12, resistance: 12 },
    },
    {
      id: 'W8',
      type: 'wire',
      points: [
        [38, 8],
        [14, 8],
      ],
    },
  ],
  probes: [
    { id: 'VF', kind: 'voltage', plus: 'FE1.a', minus: 'FE1.b', label: 'Tensão na fechadura' },
    { id: 'IF', kind: 'current', element: 'FE1', label: 'Corrente na fechadura' },
  ],
  goals: [
    {
      id: 'sem-carga',
      description:
        'Sem apertar nada, o secundário do trafo fica perto de 13,2 V (sem carga, a tensão sobe um pouco).',
      check: { readout: 'T1.vSecondary', op: 'between', value: [12.9, 13.5] },
    },
    {
      id: 'interfone',
      description:
        'Aperte o botão do interfone: com o cabo de 1,5 mm², passam cerca de 0,97 A e a fechadura destrava.',
      check: { readout: 'FE1.open', op: '==', value: true },
      solution: { 'S1.pressed': true },
    },
    {
      id: 'saida',
      description: 'O botão de saída, em paralelo, também destrava a fechadura.',
      check: { readout: 'FE1.open', op: '==', value: true },
      solution: { 'S2.pressed': true },
    },
    {
      id: 'cabo-longo',
      description:
        'Com 40 m de cabo de interfone, chegam só cerca de 6,7 V e 0,55 A: a fechadura não abre.',
      check: { readout: 'IF', op: 'between', value: [0.53, 0.58] },
      solution: { 'S1.pressed': true, 'RC.resistance': GATE_CABLES.longo },
    },
    {
      id: 'dois-pares',
      description:
        'Com dois pares juntos, a corrente sobe para cerca de 0,72 A e ela abre de novo.',
      check: { readout: 'FE1.open', op: '==', value: true },
      solution: { 'S1.pressed': true, 'RC.resistance': GATE_CABLES.dobrado },
    },
  ],
  scene3d: {
    scene: 'portao-social',
    bindings: {
      house: 'S1.pressed',
      garden: 'S2.pressed',
      open: 'FE1.open',
      current: 'FE1.current',
    },
  },
});
