import { defineCircuit } from '../../engine';

/**
 * 28.4: the tuned circuit of a medium-wave receiver in an AC sweep. A 240 µH
 * ferrite coil (8 Ω of wire) in parallel with a 30 to 400 pF variable
 * capacitor, fed from the antenna through its resistance. f0 = 1/(2π√(LC)):
 * 106 pF tunes 1.000 kHz, 258 pF tunes 640 kHz and 54 pF tunes 1.400 kHz.
 * The antenna resistance loads the circuit: 100 kΩ leaves it sharp (Q near
 * 40 at 1 MHz), 5 kΩ leaves it broad (Q near 3). Values are checked in
 * ./m28.test.ts.
 */
export default defineCircuit({
  id: 'm28/circuito-sintonizado',
  title: 'O circuito sintonizado do rádio',
  description:
    'A antena, representada por um gerador com a resistência dela em série, alimenta uma bobina de 240 µH em paralelo com um capacitor variável de 30 a 400 pF. O gráfico vai de 400 kHz a 2 MHz e mostra a tensão sobre o circuito sintonizado em relação à da antena. Há um pico estreito na frequência de ressonância: perto de 1.000 kHz com 106 pF, de 640 kHz com 258 pF e de 1.400 kHz com 54 pF. Com a resistência da antena de 100 kΩ o pico é estreito; com 5 kΩ ele fica largo e baixo.',
  analysis: { kind: 'ac-sweep', source: 'ANT', fStart: 400e3, fStop: 2e6, points: 241 },
  elements: [
    {
      id: 'ANT',
      type: 'ac-voltage',
      a: [0, 0],
      b: [0, 16],
      label: 'Antena',
      params: { amplitude: 1, frequency: 1e6 },
    },
    {
      id: 'RA',
      type: 'resistor',
      a: [0, 0],
      b: [12, 0],
      label: 'Resistência da antena',
      params: { resistance: 20000 },
      control: {
        param: 'resistance',
        label: 'Acoplamento da antena',
        kind: 'select',
        options: [
          { value: 5000, label: 'Forte (5 kΩ)' },
          { value: 20000, label: 'Médio (20 kΩ)' },
          { value: 100000, label: 'Fraco (100 kΩ)' },
        ],
      },
    },
    {
      id: 'L1',
      type: 'inductor',
      a: [12, 0],
      b: [12, 16],
      label: 'Bobina de ferrite, 240 µH',
      params: { inductance: 240e-6, resistance: 8 },
    },
    {
      id: 'W1',
      type: 'wire',
      points: [
        [12, 0],
        [22, 0],
      ],
    },
    {
      id: 'CV',
      type: 'capacitor',
      a: [22, 0],
      b: [22, 16],
      label: 'Capacitor variável',
      params: { capacitance: 106e-12 },
      control: {
        param: 'capacitance',
        label: 'Capacitor variável (sintonia)',
        kind: 'slider',
        min: 30e-12,
        max: 400e-12,
        step: 1e-12,
        unit: 'F',
      },
    },
    {
      id: 'W2',
      type: 'wire',
      points: [
        [22, 16],
        [12, 16],
        [0, 16],
      ],
    },
    { id: 'G', type: 'ground', at: [0, 16] },
  ],
  probes: [
    { id: 'VT', kind: 'voltage', plus: 'L1.a', minus: 'GND', label: 'Circuito sintonizado' },
  ],
});
