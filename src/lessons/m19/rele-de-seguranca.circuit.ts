import { defineCircuit, type ElementDoc } from '../../engine';

/**
 * 19.7: emergency stop with two NF channels on a safety relay, monitored
 * manual reset through the contactors' NF mirror contacts, and two series
 * contactors feeding the conveyor motor (drawn as a lamp).
 */
const wire = (id: string, ...points: [number, number][]): ElementDoc => ({
  id,
  type: 'wire',
  points,
});

const contact = (
  id: string,
  y: number,
  x: number,
  of: string,
  numbers: string,
  normallyClosed = false,
): ElementDoc => ({
  id,
  type: 'linked-contact',
  a: [x, y],
  b: [x, y + (x === 24 ? 6 : 8)],
  label: of,
  params: { of, numbers, normallyClosed },
});

const coil = (id: string, x: number): ElementDoc => ({
  id,
  type: 'contactor-coil',
  a: [x, 12],
  b: [x, 22],
  label: id,
  params: { coilVoltage: 24, holdPower: 3 },
});

export default defineCircuit({
  id: 'm19/rele-de-seguranca',
  title: 'Parada de emergência com relé de segurança de dois canais',
  description:
    'Comando em 24 V. No alto, o botão de emergência tem dois contatos normalmente fechados: o canal 1, entre S11 e S12, e o canal 2, entre S21 e S22 do relé de segurança KS. Embaixo, o rearme passa em série pelo botão de rearme e pelos contatos normalmente fechados dos contatores K1 e K2, entre Y1 e Y2. À direita, os contatos 13-14 e 23-24 de KS alimentam as bobinas de K1 e K2, e os contatos principais de K1 e K2, em série, ligam o motor da esteira, representado por uma lâmpada. É possível apertar o botão de emergência e simular um contato colado ou um fio partido.',
  analysis: { kind: 'transient', dt: 0.001 },
  elements: [
    {
      id: 'V1',
      type: 'dc-voltage',
      a: [0, 24],
      b: [0, 32],
      label: 'Fonte',
      params: { voltage: 24 },
    },
    { id: 'G', type: 'ground', at: [0, 32] },
    wire('WPA', [0, 24], [10, 24], [10, 22]),
    wire('WPT', [0, 24], [0, -3], [40, -3], [52, -3], [64, -3]),
    wire('WN', [0, 32], [0, 48], [16, 48], [40, 48], [52, 48], [64, 48]),
    wire('WA2', [16, 22], [16, 48]),

    {
      id: 'S0',
      type: 'emergency-stop',
      at: [20, 4],
      label: 'Emergência S0',
      control: [
        { param: 'pressed', label: 'Botão de emergência apertado', kind: 'toggle' },
        {
          param: 'defect',
          label: 'Defeito simulado',
          kind: 'select',
          options: [
            { value: 'nenhum', label: 'Sem defeito' },
            { value: 'colado', label: 'Contato 21-22 colado' },
            { value: 'partido', label: 'Fio do canal 1 partido' },
          ],
        },
      ],
    },
    wire('W11', [10, 7], [10, 10]),
    wire('W12', [16, 7], [16, 10]),
    wire('W21', [24, 7], [24, 10]),
    wire('W22', [30, 7], [30, 10]),
    { id: 'KS', type: 'safety-relay', at: [20, 16], label: 'KS' },

    wire('WY1', [24, 22], [24, 24]),
    {
      id: 'SR',
      type: 'push-button',
      a: [24, 24],
      b: [24, 30],
      label: 'Rearme',
      control: { param: 'pressed', label: 'Botão de rearme', kind: 'momentary' },
    },
    contact('K1M', 30, 24, 'K1', '21-22', true),
    contact('K2M', 36, 24, 'K2', '21-22', true),
    wire('WY2', [24, 42], [24, 44], [30, 44], [30, 22]),

    wire('WO1', [40, -3], [40, 4]),
    wire('WO2', [52, -3], [52, 4]),
    wire('WO3', [64, -3], [64, 4]),
    contact('KS13', 4, 40, 'KS', '13-14'),
    contact('KS23', 4, 52, 'KS', '23-24'),
    coil('K1', 40),
    coil('K2', 52),
    wire('WR1', [40, 22], [40, 48]),
    wire('WR2', [52, 22], [52, 48]),
    contact('K1P', 4, 64, 'K1', '1-2'),
    contact('K2P', 12, 64, 'K2', '1-2'),
    {
      id: 'M1',
      type: 'lamp',
      a: [64, 20],
      b: [64, 30],
      label: 'Motor',
      params: { voltage: 24, power: 20 },
    },
    wire('WR3', [64, 30], [64, 48]),
  ],
  goals: [
    {
      id: 'falha',
      description: 'Faça o relé de segurança acusar falha de canal',
      check: { readout: 'KS.fault', op: '==', value: true },
      solution: { 'S0.defect': 'partido' },
    },
  ],
});
