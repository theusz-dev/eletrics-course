import { defineCircuit } from '../../engine';
import { EOL, PANEL_AND_SIREN } from './alarm-zone-circuit';

/**
 * 21.7: the zone with two end-of-line resistors, both inside the sensor. One
 * in series with the loop, the other across the contact: 2,2 kΩ with the door
 * closed, 4,4 kΩ open. Short (0 Ω) and cut (infinite) are now different
 * readings, so the panel notices whoever touches the cable.
 */
export default defineCircuit({
  id: 'm21/zona-dupla',
  title: 'Zona com dois resistores de fim de linha',
  description:
    'O mesmo sensor de porta, agora com dois resistores de 2,2 kΩ junto dele: um em série com o cabo e outro em paralelo com o contato. A central mede 2,2 kΩ com a porta fechada, 4,4 kΩ com a porta aberta, quase zero com os fios em curto e circuito aberto com o cabo cortado. Curto e corte disparam a sirene até com o alarme desativado.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'S1',
      type: 'reed-switch',
      a: [2, 3],
      b: [2, 9],
      label: 'Sensor da porta',
      params: { closed: true },
      control: { param: 'closed', label: 'Porta fechada (ímã perto)', kind: 'toggle' },
    },
    {
      id: 'WR',
      type: 'wire',
      points: [
        [2, 3],
        [7, 3],
      ],
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [7, 3],
      b: [7, 9],
      label: 'Paralelo',
      params: { resistance: EOL },
    },
    {
      id: 'WR2',
      type: 'wire',
      points: [
        [7, 9],
        [2, 9],
      ],
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [2, 3],
        [2, 1],
        [4, 1],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [4, 1],
      b: [10, 1],
      label: 'Série',
      params: { resistance: EOL },
    },
    {
      id: 'FIO',
      type: 'switch',
      a: [10, 1],
      b: [15, 1],
      label: 'Cabo',
      params: { closed: true },
      control: { param: 'closed', label: 'Cabo inteiro', kind: 'toggle' },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [15, 1],
        [20, 1],
        [26, 1],
        [26, 4],
      ],
    },
    {
      id: 'J1',
      type: 'switch',
      a: [20, 1],
      b: [20, 11],
      label: 'Curto',
      control: { param: 'closed', label: 'Fios em curto', kind: 'toggle' },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [2, 9],
        [2, 11],
        [20, 11],
        [26, 11],
        [26, 6],
      ],
    },
    ...PANEL_AND_SIREN('deol'),
  ],
  probes: [{ id: 'VZ', kind: 'voltage', plus: 'CA.z', minus: 'CA.com', label: 'Tensão na zona' }],
  goals: [
    {
      id: 'normal',
      description: 'Porta fechada: 2,5 V na zona',
      check: { readout: 'VZ', op: 'between', value: [2.49, 2.51] },
    },
    {
      id: 'aberta',
      description: 'Abra a porta: a zona sobe para 3,33 V',
      check: { readout: 'VZ', op: 'between', value: [3.32, 3.35] },
      solution: { 'S1.closed': false },
    },
    {
      id: 'curto',
      description: 'Com o alarme desativado, ponha os fios em curto: a central percebe',
      check: { readout: 'CA.alarm', op: '==', value: true },
      solution: { 'CA.armed': false, 'J1.closed': true },
    },
    {
      id: 'corte',
      description: 'Com o alarme desativado, corte o cabo: a central percebe',
      check: { readout: 'CA.status', op: '==', value: 'cortada' },
      solution: { 'CA.armed': false, 'FIO.closed': false },
    },
  ],
});
