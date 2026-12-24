import { defineCircuit } from '../../engine';

/**
 * 21.7: the electric fence, one pulse at a time. The energizer sends the pulse
 * through the wire and looks for it at the return. A branch or a person on
 * the wire takes it to the soil, and the soil takes it back to the energizer
 * through the ground rod. Without the rod there is no way back, and no shock.
 *
 * Real pulses come more than a second apart; here every 4 ms, so that the
 * scope shows one after the other.
 */
export const PERSON = 500;
export const BRANCH = 2000;
export const ROD = 50;

export default defineCircuit({
  id: 'm21/cerca-pulso',
  title: 'O pulso da cerca elétrica',
  description:
    'Um eletrificador de 9.000 V e 0,5 J por pulso alimenta o fio da cerca e confere o pulso que volta pela outra ponta. No meio da cerca, um galho ou uma pessoa podem encostar no fio e ligá-lo ao solo; o solo volta ao eletrificador pela haste de aterramento. O fio também pode ser cortado e a haste, desligada. Com a cerca inteira, o pulso volta quase inteiro. Com alguém encostado ou com o fio cortado, ele volta baixo ou não volta, e o alarme dispara. Com a haste desligada, quem encosta quase não leva choque. O intervalo entre os pulsos foi encurtado de mais de 1 segundo para 4 milésimos.',
  analysis: { kind: 'transient', dt: 2e-6, speed: 0.0015 },
  elements: [
    {
      id: 'EL',
      type: 'fence-energizer',
      at: [4, 9],
      label: 'Eletrificador',
      params: { voltage: 9000, energy: 0.5, interval: 0.004 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [9, 7],
        [9, 2],
        [12, 2],
      ],
    },
    {
      id: 'RF1',
      type: 'resistor',
      a: [12, 2],
      b: [18, 2],
      label: 'Fio da cerca',
      params: { resistance: 40, watts: 1e6 },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [18, 2],
        [22, 2],
        [30, 2],
        [34, 2],
      ],
    },
    {
      id: 'CORTE',
      type: 'switch',
      a: [34, 2],
      b: [39, 2],
      label: 'Fio',
      params: { closed: true },
      control: { param: 'closed', label: 'Fio inteiro', kind: 'toggle' },
    },
    {
      id: 'RF2',
      type: 'resistor',
      a: [39, 2],
      b: [45, 2],
      label: 'Fio da cerca',
      params: { resistance: 40, watts: 1e6 },
    },
    // The return runs back along the top, as the last wire of the fence.
    {
      id: 'W3',
      type: 'wire',
      points: [
        [45, 2],
        [47, 2],
        [47, -2],
        [11, -2],
        [11, 9],
        [9, 9],
      ],
    },
    {
      id: 'SG',
      type: 'switch',
      a: [22, 2],
      b: [22, 7],
      label: 'Galho',
      control: { param: 'closed', label: 'Galho encostado', kind: 'toggle' },
    },
    {
      id: 'RG',
      type: 'resistor',
      a: [22, 7],
      b: [22, 15],
      label: 'Galho úmido',
      params: { resistance: BRANCH, watts: 1e6 },
    },
    {
      id: 'SP',
      type: 'switch',
      a: [30, 2],
      b: [30, 7],
      label: 'Toque',
      control: { param: 'closed', label: 'Pessoa encostada', kind: 'toggle' },
    },
    {
      id: 'RP',
      type: 'resistor',
      a: [30, 7],
      b: [30, 15],
      label: 'Pessoa',
      params: { resistance: PERSON, watts: 1e6 },
    },
    // The soil.
    {
      id: 'W4',
      type: 'wire',
      points: [
        [30, 15],
        [22, 15],
        [19, 15],
      ],
    },
    {
      id: 'RH',
      type: 'resistor',
      a: [19, 15],
      b: [14, 15],
      label: 'Haste e solo',
      params: { resistance: ROD, watts: 1e6 },
    },
    {
      id: 'HASTE',
      type: 'switch',
      a: [14, 15],
      b: [9, 15],
      label: 'Fio da haste',
      params: { closed: true },
      control: { param: 'closed', label: 'Haste de aterramento ligada', kind: 'toggle' },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [9, 15],
        [9, 11],
      ],
    },
    { id: 'G', type: 'ground', at: [9, 15] },
  ],
  probes: [
    { id: 'VS', kind: 'voltage', plus: 'EL.out', minus: 'GND', label: 'Saída' },
    { id: 'VR', kind: 'voltage', plus: 'EL.ret', minus: 'GND', label: 'Retorno' },
    { id: 'IP', kind: 'current', element: 'RP', label: 'Corrente na pessoa' },
  ],
  scene3d: {
    scene: 'cerca-eletrica',
    bindings: {
      intact: 'CORTE.closed',
      branch: 'SG.closed',
      person: 'SP.closed',
      rod: 'HASTE.closed',
      pulses: 'EL.pulses',
      alarm: 'EL.alarm',
    },
  },
  goals: [
    {
      id: 'inteira',
      description: 'Cerca inteira: o pulso volta com mais de 7 mil volts',
      check: { readout: 'EL.returnPeak', op: '>', value: 7000 },
      at: 0.0039,
    },
    {
      id: 'pessoa',
      description: 'Encoste a pessoa: o alarme da cerca dispara',
      check: { readout: 'EL.alarm', op: '==', value: true },
      at: 0.0039,
      solution: { 'SP.closed': true },
    },
    {
      id: 'corte',
      description: 'Corte o fio: o pulso não volta e o alarme dispara',
      check: { readout: 'EL.alarm', op: '==', value: true },
      at: 0.0039,
      solution: { 'CORTE.closed': false },
    },
    {
      id: 'sem-haste',
      description: 'Desligue a haste e encoste a pessoa: o alarme não percebe',
      check: { readout: 'EL.alarm', op: '==', value: false },
      at: 0.0039,
      solution: { 'HASTE.closed': false, 'SP.closed': true },
    },
  ],
});
