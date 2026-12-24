import { defineCircuit } from '../../engine';
import { PANEL_AND_SIREN } from './alarm-zone-circuit';

/**
 * 21.7: the simplest zone. A magnetic contact, closed with the door closed,
 * straight on the panel. Opening the door or cutting the cable sounds the
 * siren; a jumper across the cable blinds the panel.
 */
export default defineCircuit({
  id: 'm21/zona-nf',
  title: 'Zona NF sem resistor',
  description:
    'Um sensor magnético de porta, que fica fechado com a porta fechada, é ligado por um cabo de dois fios à zona de uma central de alarme com sirene de 12 V. A porta pode ser aberta, o cabo pode ser cortado e os dois fios podem ser postos em curto. Com o alarme ativado, abrir a porta ou cortar o cabo dispara a sirene. Com os fios em curto, a central lê zona normal, mesmo com a porta aberta.',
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
      id: 'W1',
      type: 'wire',
      points: [
        [2, 3],
        [2, 1],
        [10, 1],
      ],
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
    ...PANEL_AND_SIREN('nf'),
  ],
  probes: [{ id: 'VZ', kind: 'voltage', plus: 'CA.z', minus: 'CA.com', label: 'Tensão na zona' }],
  goals: [
    {
      id: 'normal',
      description: 'Porta fechada e cabo inteiro: a central lê zona normal',
      check: { readout: 'CA.status', op: '==', value: 'normal' },
    },
    {
      id: 'abrir',
      description: 'Abra a porta com o alarme ativado: a sirene toca',
      check: { readout: 'SIR.sounding', op: '==', value: true },
      solution: { 'S1.closed': false },
    },
    {
      id: 'curto',
      description: 'Engane a central: abra a porta sem a sirene tocar',
      check: { readout: 'CA.alarm', op: '==', value: false },
      solution: { 'J1.closed': true, 'S1.closed': false },
    },
  ],
});
