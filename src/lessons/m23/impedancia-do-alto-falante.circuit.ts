import { defineCircuit } from '../../engine';

/** 23.8: the voltage across the loudspeaker, fed by a near current source, follows its impedance. */
export default defineCircuit({
  id: 'm23/impedancia-do-alto-falante',
  title: 'A impedância do alto-falante com a frequência',
  description:
    'Um gerador alimenta um alto-falante de 8 Ω através de um resistor de 1 kΩ. Como o resistor é muito maior que o alto-falante, a corrente é quase a mesma em qualquer frequência, e a tensão no alto-falante acompanha a impedância dele. O gráfico de Bode mostra um pico na ressonância, em 90 Hz, um vale perto de 7 Ω nos médios e uma subida nos agudos.',
  analysis: { kind: 'ac-sweep', source: 'V1', fStart: 20, fStop: 20000, points: 121 },
  elements: [
    {
      id: 'V1',
      type: 'ac-voltage',
      a: [0, 0],
      b: [0, 10],
      label: 'Gerador',
      params: { amplitude: 1 },
    },
    { id: 'G97', type: 'ground', at: [0, 10] },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 0],
      b: [10, 0],
      label: '1 kΩ',
      params: { resistance: 1000 },
    },
    {
      id: 'LS1',
      type: 'loudspeaker',
      a: [10, 0],
      b: [10, 10],
      label: 'Alto-falante',
      params: { impedance: 8, power: 10, resonance: 90 },
    },
    { id: 'G98', type: 'ground', at: [10, 10] },
  ],
  probes: [{ id: 'VLS', kind: 'voltage', plus: 'LS1.a', minus: 'GND', label: 'No alto-falante' }],
});
