import { defineCircuit, type ElementDoc } from '../../engine';

/**
 * 22.9: the car that wakes up with a flat battery. The three cars share the
 * same schematic; only the hidden draw changes, so the student has to find it
 * by measuring.
 */
export interface CarFault {
  id: string;
  letter: string;
  /** Equivalent resistance of the consumers behind F1, F2 and F3, in ohms. */
  loads: [number, number, number];
  /** Leakage of the alternator diodes, wired straight to the battery, in ohms. */
  alternator: number;
  /** Expected current leaving the battery with every fuse in place, in A. */
  total: [number, number];
  /** Goal that proves where the draw is. */
  proof: { open: string | null; below: [number, number]; description: string };
}

const BRANCHES = [
  { n: 1, label: 'Central do carro' },
  { n: 2, label: 'Rádio e alarme' },
  { n: 3, label: 'Luz do porta-malas' },
] as const;

export function carCircuit(fault: CarFault) {
  const branches = BRANCHES.flatMap(({ n, label }, i): ElementDoc[] => {
    const x = 8 + 10 * i;
    return [
      {
        id: `S${n}`,
        type: 'switch',
        a: [x, 0],
        b: [x, 6],
        label: `Encaixe F${n}`,
        params: { closed: true },
        control: { param: 'closed', label: `Fusível F${n} no lugar`, kind: 'toggle' },
      },
      { id: `F${n}`, type: 'fuse', a: [x, 6], b: [x, 12], label: `F${n}`, params: { rating: 10 } },
      {
        id: `L${n}`,
        type: 'car-load',
        a: [x, 12],
        b: [x, 20],
        label,
        params: { resistance: fault.loads[i]! },
      },
    ];
  });
  return defineCircuit({
    id: fault.id,
    title: `Carro ${fault.letter}: consumo com tudo desligado`,
    description: `Carro ${fault.letter} desligado, trancado e com as centrais já em repouso. A bateria alimenta três circuitos, cada um com seu fusível (central do carro, rádio e alarme, luz do porta-malas), e o alternador, ligado direto, sem fusível neste desenho. A corrente total é medida no cabo negativo. Você pode tirar um fusível de cada vez e medir a queda de tensão em cada um.`,
    analysis: { kind: 'dc' },
    elements: [
      {
        id: 'B1',
        type: 'battery',
        a: [0, 0],
        b: [0, 20],
        label: 'Bateria 12 V',
        params: { voltage: 12.6, resistance: 0.01 },
      },
      {
        id: 'W1',
        type: 'wire',
        points: [
          [0, 0],
          [8, 0],
          [18, 0],
          [28, 0],
          [38, 0],
        ],
      },
      ...branches,
      {
        id: 'ALT',
        type: 'car-load',
        a: [38, 0],
        b: [38, 20],
        label: 'Alternador',
        params: { resistance: fault.alternator },
      },
      {
        id: 'W2',
        type: 'wire',
        points: [
          [8, 20],
          [18, 20],
          [28, 20],
          [38, 20],
        ],
      },
      {
        id: 'NEG',
        type: 'resistor',
        a: [8, 20],
        b: [0, 20],
        label: 'Cabo negativo',
        params: { resistance: 0.001, watts: 100 },
      },
      { id: 'G', type: 'ground', at: [0, 20] },
    ],
    probes: [
      { id: 'IT', kind: 'current', element: 'NEG', label: 'Consumo total no cabo negativo' },
      { id: 'V1', kind: 'voltage', plus: 'F1.a', minus: 'F1.b', label: 'Queda no fusível F1' },
      { id: 'V2', kind: 'voltage', plus: 'F2.a', minus: 'F2.b', label: 'Queda no fusível F2' },
      { id: 'V3', kind: 'voltage', plus: 'F3.a', minus: 'F3.b', label: 'Queda no fusível F3' },
    ],
    goals: [
      {
        id: 'consumo-alto',
        description: 'Com todos os fusíveis no lugar, o consumo está alto demais.',
        check: { readout: 'IT', op: 'between', value: fault.total },
      },
      {
        id: 'prova',
        description: fault.proof.description,
        check: { readout: 'IT', op: 'between', value: fault.proof.below },
        solution: fault.proof.open
          ? { [`${fault.proof.open}.closed`]: false }
          : { 'S1.closed': false, 'S2.closed': false, 'S3.closed': false },
      },
    ],
  });
}
