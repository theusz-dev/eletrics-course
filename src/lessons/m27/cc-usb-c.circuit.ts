import { defineCircuit } from '../../engine';

/**
 * 27.6: the CC pin of USB-C. The charger pulls CC up to 5 V through Rp; the
 * phone pulls it down with Rd = 5,1 kΩ. The voltage between them says that
 * a device is there and how much current the charger offers (thresholds of
 * the USB Type-C specification, sink side: up to 0,66 V default USB, up to
 * 1,23 V 1,5 A, above that 3 A). A loose Rd leaves CC at 5 V, and dirt from
 * CC to ground pulls it below 0,2 V: in both cases the charger never turns
 * VBUS on.
 */
export const RP_OPTIONS = [
  { value: 56000, label: 'Rp de 56 kΩ: USB padrão' },
  { value: 22000, label: 'Rp de 22 kΩ: 1,5 A' },
  { value: 10000, label: 'Rp de 10 kΩ: 3 A' },
];

export const RD_OPTIONS = [
  { value: 5100, label: 'Celular bom: Rd de 5,1 kΩ' },
  { value: 1e9, label: 'Rd solto da placa' },
  { value: 150, label: 'Sujeira ligando o CC ao terra' },
];

export default defineCircuit({
  id: 'm27/cc-usb-c',
  title: 'O pino CC do USB-C',
  description:
    'O carregador liga o pino CC a 5 V por um resistor Rp; o celular liga o mesmo pino ao terra por um resistor Rd de 5,1 kΩ. A tensão no CC diz ao celular quanta corrente o carregador oferece: 0,42 V com Rp de 56 kΩ (USB padrão), 0,94 V com 22 kΩ (1,5 A) e 1,69 V com 10 kΩ (3 A). Com o Rd solto, o CC fica em 5 V; com sujeira para o terra, fica abaixo de 0,2 V. Nos dois casos o carregador não liga os 5 V da VBUS.',
  analysis: { kind: 'dc' },
  elements: [
    {
      id: 'V5',
      type: 'dc-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Carregador 5 V',
      params: { voltage: 5 },
    },
    {
      id: 'RP',
      type: 'resistor',
      a: [0, 0],
      b: [14, 0],
      label: 'Rp (no carregador)',
      params: { resistance: 22000, watts: 0.1 },
      control: { param: 'resistance', label: 'Carregador', kind: 'select', options: RP_OPTIONS },
    },
    {
      id: 'WC',
      type: 'wire',
      label: 'Pino CC, pelo cabo',
      points: [
        [14, 0],
        [24, 0],
      ],
    },
    {
      id: 'RD',
      type: 'resistor',
      a: [24, 0],
      b: [24, 16],
      label: 'Rd (no celular)',
      params: { resistance: 5100, watts: 0.1 },
      control: { param: 'resistance', label: 'Celular', kind: 'select', options: RD_OPTIONS },
    },
    {
      id: 'WG',
      type: 'wire',
      label: 'Terra do cabo',
      points: [
        [24, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [{ id: 'VCC', kind: 'voltage', plus: 'RD.a', minus: 'GND', label: 'Tensão no pino CC' }],
  goals: [
    {
      id: '1-5-a',
      description: 'Com Rp de 22 kΩ, o CC fica perto de 0,94 V: 1,5 A.',
      check: { readout: 'VCC', op: 'between', value: [0.93, 0.95] },
    },
    {
      id: 'padrao',
      description: 'Com Rp de 56 kΩ, o CC fica perto de 0,42 V: USB padrão.',
      check: { readout: 'VCC', op: 'between', value: [0.41, 0.43] },
      solution: { 'RP.resistance': 56000 },
    },
    {
      id: '3-a',
      description: 'Com Rp de 10 kΩ, o CC fica perto de 1,69 V: 3 A.',
      check: { readout: 'VCC', op: 'between', value: [1.68, 1.7] },
      solution: { 'RP.resistance': 10000 },
    },
    {
      id: 'solto',
      description: 'Com o Rd solto, o CC fica em 5 V e o carregador acha que não há nada ligado.',
      check: { readout: 'VCC', op: '>', value: 4.9 },
      solution: { 'RD.resistance': 1e9 },
    },
    {
      id: 'sujeira',
      description: 'Com sujeira para o terra, o CC cai abaixo de 0,2 V.',
      check: { readout: 'VCC', op: '<', value: 0.2 },
      solution: { 'RD.resistance': 150, 'RP.resistance': 10000 },
    },
  ],
});
