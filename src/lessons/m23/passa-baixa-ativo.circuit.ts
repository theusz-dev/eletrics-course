import { defineCircuit } from '../../engine';

/** 23.4: Sallen-Key low-pass next to a plain RC, in an AC sweep. */
export default defineCircuit({
  id: 'm23/passa-baixa-ativo',
  title: 'Filtro ativo passa-baixa de 2ª ordem',
  description:
    'Um gerador alimenta dois resistores iguais em série, seguidos de um amplificador operacional ligado como seguidor de tensão. Um capacitor de 22 nF vai do ponto entre os resistores até a saída, e um de 10 nF vai da entrada do operacional ao terra (topologia Sallen-Key). O gráfico de Bode mostra o ganho de 20 Hz a 20 kHz: plano nos graves e caindo cerca de 40 dB por década acima da frequência de corte, perto de 1,1 kHz. Para comparação, a segunda curva é um filtro RC simples.',
  analysis: { kind: 'ac-sweep', source: 'V1', fStart: 20, fStop: 20000, points: 91 },
  elements: [
    {
      id: 'V1',
      type: 'ac-voltage',
      a: [0, 6],
      b: [0, 16],
      label: 'Gerador',
      params: { amplitude: 1 },
    },
    { id: 'G20', type: 'ground', at: [0, 16] },
    {
      id: 'R1',
      type: 'resistor',
      a: [0, 6],
      b: [8, 6],
      label: 'R1',
      params: { resistance: 10000 },
      control: {
        param: 'resistance',
        label: 'Resistor R1',
        kind: 'slider',
        min: 2000,
        max: 50000,
        log: true,
        unit: 'Ω',
      },
    },
    {
      id: 'R2',
      type: 'resistor',
      a: [8, 6],
      b: [16, 6],
      label: 'R2',
      params: { resistance: 10000 },
      control: {
        param: 'resistance',
        label: 'Resistor R2',
        kind: 'slider',
        min: 2000,
        max: 50000,
        log: true,
        unit: 'Ω',
      },
    },
    {
      id: 'C2',
      type: 'capacitor',
      a: [16, 6],
      b: [16, 16],
      label: 'C2',
      params: { capacitance: 1e-8 },
    },
    { id: 'G21', type: 'ground', at: [16, 16] },
    {
      id: 'W22',
      type: 'wire',
      points: [
        [16, 6],
        [16, 7],
        [18, 7],
      ],
    },
    { id: 'U1', type: 'opamp', at: [21, 6], label: 'U1', params: { vcc: 12, vee: -12 } },
    {
      id: 'W23',
      type: 'wire',
      points: [
        [18, 5],
        [18, 2],
        [24, 2],
        [24, 6],
      ],
    },
    {
      id: 'C1',
      type: 'capacitor',
      a: [8, 0],
      b: [16, 0],
      label: 'C1',
      params: { capacitance: 2.2e-8 },
    },
    {
      id: 'W24',
      type: 'wire',
      points: [
        [8, 0],
        [8, 6],
      ],
    },
    {
      id: 'W25',
      type: 'wire',
      points: [
        [16, 0],
        [24, 0],
        [24, 2],
      ],
    },
    {
      id: 'W26',
      type: 'wire',
      points: [
        [24, 6],
        [28, 6],
      ],
    },
    {
      id: 'W27',
      type: 'wire',
      points: [
        [0, 6],
        [0, 22],
        [2, 22],
      ],
    },
    {
      id: 'R3',
      type: 'resistor',
      a: [2, 22],
      b: [10, 22],
      label: 'RC simples',
      params: { resistance: 15000 },
    },
    {
      id: 'C3',
      type: 'capacitor',
      a: [10, 22],
      b: [10, 30],
      label: 'C3',
      params: { capacitance: 1e-8 },
    },
    { id: 'G28', type: 'ground', at: [10, 30] },
  ],
  probes: [
    { id: 'VOUT', kind: 'voltage', plus: 'U1.out', minus: 'GND', label: 'Filtro ativo' },
    { id: 'VRC', kind: 'voltage', plus: 'C3.a', minus: 'GND', label: 'Filtro RC simples' },
  ],
});
