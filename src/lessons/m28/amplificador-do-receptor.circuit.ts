import { defineCircuit } from '../../engine';

/**
 * 28.10: the audio stage of the workshop receiver. The detector output (a
 * 1 kHz tone of 0,1 V peak) goes through a 1 µF coupling capacitor to a
 * common-emitter NPN stage on a 9 V battery: 47 kΩ and 10 kΩ bias the base
 * near 1,6 V, 1 kΩ in the emitter (220 Ω unbypassed) sets about 0,9 mA, and
 * the collector rests near 5 V across 4,7 kΩ. Loaded by 10 kΩ, the gain is
 * about (4,7 kΩ ∥ 10 kΩ) / (220 Ω + 28 Ω) ≈ 13 from the base. The coupling capacitor can open and the
 * battery can run down, two faults of the workshop. Values quoted in the
 * lesson are checked in ./m28.test.ts.
 */
export default defineCircuit({
  id: 'm28/amplificador-do-receptor',
  title: 'O amplificador de áudio do receptor',
  description:
    'O áudio que sai do detector, um tom de 1 kHz com 0,1 V de pico, passa por um capacitor de acoplamento de 1 µF até a base de um transistor NPN. Dois resistores, de 47 kΩ e 10 kΩ, polarizam a base a partir da bateria de 9 V. O emissor vai ao terra por 220 Ω e 820 Ω, este com um capacitor de 100 µF em paralelo; o coletor vai à bateria por 4,7 kΩ. A saída sai do coletor por um capacitor de 1 µF para uma carga de 10 kΩ. Sem sinal, o coletor fica perto de 5 V; com o tom, a saída chega a cerca de 1,1 V de pico, 11 vezes o sinal do detector. Você pode abrir o capacitor de acoplamento e baixar a tensão da bateria.',
  analysis: { kind: 'transient', dt: 1e-5, speed: 0.05 },
  elements: [
    {
      id: 'DET',
      type: 'audio-source',
      a: [0, 20],
      b: [0, 40],
      label: 'Saída do detector',
      params: { signal: 'tom', amplitude: 0.1, frequency: 1000, rout: 1000 },
      control: {
        param: 'signal',
        label: 'Som da estação',
        kind: 'select',
        options: [
          { value: 'tom', label: 'Tom de 1 kHz' },
          { value: 'voz', label: 'Voz' },
          { value: 'melodia', label: 'Melodia' },
        ],
      },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [0, 20],
        [8, 20],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [8, 20],
      b: [16, 20],
      label: 'Acoplamento, 1 µF',
      params: { capacitance: 1e-6, voltage: 16, fault: 'none', ic: -1.58 },
      control: {
        param: 'fault',
        label: 'Capacitor de acoplamento',
        kind: 'select',
        options: [
          { value: 'none', label: 'Bom' },
          { value: 'open', label: 'Aberto' },
        ],
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [16, 20],
        [22, 20],
        [28, 20],
      ],
    },
    {
      id: 'R1',
      type: 'resistor',
      a: [22, 4],
      b: [22, 20],
      label: '47 kΩ',
      params: { resistance: 47000 },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [22, 20],
      b: [22, 40],
      label: '10 kΩ',
      params: { resistance: 10000 },
    },
    { id: 'Q1', type: 'npn', at: [30, 20], label: 'Q1', params: { beta: 200 } },
    {
      id: 'RC',
      type: 'resistor',
      a: [31, 4],
      b: [31, 18],
      label: '4,7 kΩ',
      params: { resistance: 4700 },
    },
    {
      id: 'RE1',
      type: 'resistor',
      a: [31, 22],
      b: [31, 28],
      label: '220 Ω',
      params: { resistance: 220 },
    },
    {
      id: 'RE2',
      type: 'resistor',
      a: [31, 28],
      b: [31, 40],
      label: '820 Ω',
      params: { resistance: 820 },
    },
    {
      id: 'W3',
      type: 'wire',
      points: [
        [31, 28],
        [38, 28],
      ],
    },
    {
      id: 'CE',
      type: 'capacitor',
      a: [38, 28],
      b: [38, 40],
      label: '100 µF',
      params: { capacitance: 100e-6, voltage: 16, polarized: true, ic: 0.74 },
    },
    {
      id: 'W4',
      type: 'wire',
      points: [
        [31, 18],
        [44, 18],
      ],
    },
    {
      id: 'C3',
      type: 'capacitor',
      a: [44, 18],
      b: [52, 18],
      label: 'Saída, 1 µF',
      params: { capacitance: 1e-6, voltage: 16, ic: 4.6 },
    },
    {
      id: 'RL',
      type: 'resistor',
      a: [52, 18],
      b: [52, 40],
      label: 'Carga, 10 kΩ',
      params: { resistance: 10000 },
    },
    {
      id: 'BAT',
      type: 'dc-voltage',
      a: [62, 4],
      b: [62, 40],
      label: 'Bateria',
      params: { voltage: 9 },
      control: {
        param: 'voltage',
        label: 'Tensão da bateria',
        kind: 'slider',
        min: 4,
        max: 9.6,
        step: 0.1,
        unit: 'V',
      },
    },
    {
      id: 'W5',
      type: 'wire',
      points: [
        [22, 4],
        [31, 4],
        [62, 4],
      ],
    },
    {
      id: 'WG',
      type: 'wire',
      points: [
        [0, 40],
        [22, 40],
        [31, 40],
        [38, 40],
        [52, 40],
        [62, 40],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 40] },
  ],
  probes: [
    { id: 'VB', kind: 'voltage', plus: 'R2.a', minus: 'GND', label: 'Base' },
    { id: 'VC', kind: 'voltage', plus: 'RC.b', minus: 'GND', label: 'Coletor' },
    { id: 'VO', kind: 'voltage', plus: 'RL.a', minus: 'GND', label: 'Saída' },
  ],
  goals: [
    {
      id: 'repouso',
      description: 'Sem áudio na base, o coletor fica perto de 5 V.',
      check: { readout: 'VC', op: 'between', value: [4.8, 5.2] },
      solution: { 'C1.fault': 'open' },
      at: 0.2,
    },
    {
      id: 'aberto',
      description: 'Com o capacitor de acoplamento aberto, a saída fica parada.',
      check: { readout: 'VO', op: 'between', value: [-0.05, 0.05] },
      solution: { 'C1.fault': 'open' },
      at: 0.2,
    },
  ],
});
