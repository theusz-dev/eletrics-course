/**
 * Lesson 24.3: footprints of common packages, as pad centres and sizes in
 * millimetres, for the matching game.
 */
export interface Footprint {
  id: string;
  /** Pads [x, y, width, height]; through-hole pads are round. */
  pads: [number, number, number, number][];
  drilled: boolean;
  component: string;
  clue: string;
}

const row = (xs: number[], y: number, w: number, h: number) =>
  xs.map((x): [number, number, number, number] => [x, y, w, h]);

export const FOOTPRINTS: Footprint[] = [
  {
    id: 'A',
    component: 'Resistor SMD 0805',
    pads: row([-0.95, 0.95], 0, 1, 1.4),
    drilled: false,
    clue: 'O nome é o tamanho em centésimos de polegada: 0,08 × 0,05 pol, ou 2,0 × 1,25 mm. Duas ilhas retangulares, sem furo.',
  },
  {
    id: 'B',
    component: 'Resistor de 1/4 W (axial)',
    pads: row([-5.08, 5.08], 0, 1.6, 1.6),
    drilled: true,
    clue: 'O corpo tem 6,3 mm e os terminais são dobrados a cerca de 10 mm um do outro.',
  },
  {
    id: 'C',
    component: 'Transistor TO-92',
    pads: row([-2.54, 0, 2.54], 0, 1.5, 1.5),
    drilled: true,
    clue: 'Três terminais em linha, com os pinos abertos para 2,54 mm de passo.',
  },
  {
    id: 'D',
    component: 'CI DIP-8',
    pads: [
      ...row([-3.81, -1.27, 1.27, 3.81], -3.81, 1.6, 1.6),
      ...row([-3.81, -1.27, 1.27, 3.81], 3.81, 1.6, 1.6),
    ],
    drilled: true,
    clue: 'Duas fileiras de quatro pinos, passo de 2,54 mm e 7,62 mm entre fileiras.',
  },
  {
    id: 'E',
    component: 'CI SOIC-8',
    pads: [
      ...row([-1.905, -0.635, 0.635, 1.905], -2.7, 0.6, 1.5),
      ...row([-1.905, -0.635, 0.635, 1.905], 2.7, 0.6, 1.5),
    ],
    drilled: false,
    clue: 'A versão SMD do DIP: passo de 1,27 mm, a metade.',
  },
];

/** The order in which the components are asked. */
export const QUESTIONS = ['D', 'A', 'C', 'E', 'B'].map((id) =>
  FOOTPRINTS.find((f) => f.id === id)!,
);
