import type { ElementDoc } from '../../engine/contract';

/** End-of-line resistor of the lesson (Ω): a value many panels use. */
export const EOL = 2200;

/** Panel, siren and keypad shared by the zone circuits of lesson 21.7. */
export const PANEL_AND_SIREN = (wiring: 'nf' | 'deol'): ElementDoc[] => [
  {
    id: 'CA',
    type: 'alarm-panel',
    at: [31, 5],
    label: 'Central de alarme',
    params: { wiring, eol: EOL },
    control: { param: 'armed', label: 'Alarme ativado', kind: 'toggle' },
  },
  {
    id: 'WS1',
    type: 'wire',
    points: [
      [36, 4],
      [36, 2],
      [41, 2],
    ],
  },
  {
    id: 'SIR',
    type: 'buzzer',
    a: [41, 2],
    b: [41, 8],
    label: 'Sirene 12 V',
    params: { voltage: 12, current: 0.3, frequency: 2900 },
  },
  {
    id: 'WS2',
    type: 'wire',
    points: [
      [41, 8],
      [36, 8],
      [36, 6],
    ],
  },
];
