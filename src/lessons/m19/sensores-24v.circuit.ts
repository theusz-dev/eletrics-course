import { defineCircuit, type ElementDoc, type GoalDoc } from '../../engine';

/**
 * 19.6: a 24 V bench with four three-wire sensors and a float switch. The
 * student chooses, on a terminal strip, which field wire reaches each of four
 * PLC inputs, and whether the input common sits at 0 V (PNP) or +24 V (NPN).
 */
const RAIL_P = 2;
const RAIL_N = 5;

const sensor = (
  n: number,
  y: number,
  kind: string,
  output: 'pnp' | 'npn',
  label: string,
): ElementDoc => ({
  id: `S${n}`,
  type: 'proximity-sensor',
  at: [14, y],
  label,
  params: { kind, output },
  control: {
    param: 'target',
    label: `Diante de S${n}`,
    kind: 'select',
    options: [
      { value: 'nada', label: 'Nada' },
      { value: 'metal', label: 'Peça de metal' },
      { value: 'papelao', label: 'Caixa de papelão' },
      { value: 'agua', label: 'Água atrás de plástico' },
    ],
  },
});

const wire = (id: string, ...points: [number, number][]): ElementDoc => ({
  id,
  type: 'wire',
  points,
});

const goal = (input: number, source: number, description: string): GoalDoc => ({
  id: `entrada-i${input}`,
  description,
  check: { readout: `XT.i${input}`, op: '==', value: source },
  solution: { [`XT.i${input}`]: String(source) },
});

export default defineCircuit({
  id: 'm19/sensores-24v',
  title: 'Sensores de 3 fios nas entradas de um CLP',
  description:
    'Fonte de 24 V à esquerda alimenta quatro sensores de três fios, um abaixo do outro, e uma chave-boia. S1 é indutivo PNP, S2 é indutivo NPN, S3 é óptico PNP e S4 é capacitivo PNP. O fio preto de cada sensor, e o fio da boia, chegam numa régua de bornes como fios 1 a 5. Nela você escolhe qual fio segue para cada uma das quatro entradas do CLP, de I0.0 a I0.3. O comum das entradas é ligado por uma chave ao 0 V, em repouso, ou ao +24 V.',
  analysis: { kind: 'transient', dt: 0.001 },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [-4, 0],
      b: [-4, 8],
      label: 'Fonte',
      params: { voltage: 24 },
    },
    wire(
      'WP',
      [-4, 0],
      [RAIL_P, 0],
      [RAIL_P, 4],
      [RAIL_P, 14],
      [RAIL_P, 24],
      [RAIL_P, 34],
      [RAIL_P, 46],
      [RAIL_P, 50],
    ),
    wire('WN', [-4, 8], [RAIL_N, 8], [RAIL_N, 18], [RAIL_N, 28], [RAIL_N, 38], [RAIL_N, 52]),
    { id: 'G', type: 'ground', at: [-4, 8] },
    ...[4, 14, 24, 34, 46].map((y) => wire(`WB${y}`, [RAIL_P, y], [8, y])),
    ...[8, 18, 28, 38].map((y) => wire(`WU${y}`, [RAIL_N, y], [8, y])),

    sensor(1, 6, 'indutivo', 'pnp', 'S1'),
    sensor(2, 16, 'indutivo', 'npn', 'S2'),
    sensor(3, 26, 'optico', 'pnp', 'S3'),
    sensor(4, 36, 'capacitivo', 'pnp', 'S4'),
    {
      id: 'B1',
      type: 'float-switch',
      a: [8, 46],
      b: [20, 46],
      label: 'Boia (fio 5)',
      control: { param: 'raised', label: 'Nível alto no tanque (boia)', kind: 'toggle' },
    },

    wire('W1', [20, 6], [24, 6], [24, 12], [28, 12]),
    wire('W2', [20, 16], [22, 16], [22, 18], [28, 18]),
    wire('W3', [20, 26], [22, 26], [22, 24], [28, 24]),
    wire('W4', [20, 36], [22, 36], [22, 30], [28, 30]),
    wire('W5', [20, 46], [24, 46], [24, 36], [28, 36]),

    {
      id: 'XT',
      type: 'terminal-patch',
      at: [34, 24],
      label: 'Régua XT',
      control: [0, 1, 2, 3].map((n) => ({
        param: `i${n}`,
        label: `Fio ligado em I0.${n}`,
        kind: 'select' as const,
        options: [
          { value: '0', label: 'Nenhum' },
          { value: '1', label: 'Fio 1 (S1)' },
          { value: '2', label: 'Fio 2 (S2)' },
          { value: '3', label: 'Fio 3 (S3)' },
          { value: '4', label: 'Fio 4 (S4)' },
          { value: '5', label: 'Fio 5 (boia)' },
        ],
      })),
    },
    ...[15, 21, 27, 33].map((y, n): ElementDoc => ({
      id: `I${n}`,
      type: 'digital-input',
      a: [40, y],
      b: [50, y],
      label: `I0.${n}`,
    })),
    wire('WM', [50, 15], [50, 21], [50, 27], [50, 33], [50, 44], [52, 44]),
    {
      id: 'SC',
      type: 'switch-spdt',
      at: [55, 44],
      label: 'Comum',
      control: { param: 'actuated', label: 'Comum das entradas em +24 V', kind: 'toggle' },
    },
    wire('WC0', [58, 42], [60, 42], [60, 52], [RAIL_N, 52]),
    wire('WC24', [58, 46], [58, 50], [RAIL_P, 50]),
  ],
  goals: [
    goal(0, 1, 'I0.0 recebe o sensor que vê a peça de metal e ignora o papelão'),
    goal(1, 3, 'I0.1 recebe o sensor que vê a caixa de papelão a 20 cm'),
    goal(2, 4, 'I0.2 recebe o sensor que percebe a água através da parede do tanque'),
    goal(3, 5, 'I0.3 recebe o contato que fecha no nível alto, dentro do outro tanque'),
  ],
});
