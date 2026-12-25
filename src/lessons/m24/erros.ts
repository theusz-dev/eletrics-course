/** Lesson 24.2: a schematic of the relay module with four planted errors. */
export interface SheetPart {
  ref: string;
  value: string;
  /** Pin name → net label, as read on the sheet. */
  pins: [pin: string, net: string][];
  wrong: boolean;
  why: string;
}

export const SHEET: SheetPart[] = [
  {
    ref: 'J1',
    value: 'Borne 3 vias',
    pins: [
      ['1', 'VCC'],
      ['2', 'SIN'],
      ['3', 'GND'],
    ],
    wrong: false,
    why: 'A entrada leva alimentação, sinal e terra, um em cada via.',
  },
  {
    ref: 'C1',
    value: '100 µF 25 V',
    pins: [
      ['+', 'GND'],
      ['−', 'VCC'],
    ],
    wrong: true,
    why: 'O capacitor eletrolítico está invertido: o + vai no VCC. Invertido, ele esquenta e pode estourar.',
  },
  {
    ref: 'R1',
    value: '1 MΩ',
    pins: [
      ['1', 'SIN'],
      ['2', 'BASE'],
    ],
    wrong: true,
    why: 'Com 1 MΩ a corrente de base fica em poucos microampères e o transistor não satura. O projeto pede 1 kΩ.',
  },
  {
    ref: 'Q1',
    value: 'BC337',
    pins: [
      ['C', 'COL'],
      ['B', 'BASE'],
      ['E', 'GMD'],
    ],
    wrong: true,
    why: 'O rótulo do emissor diz GMD, e não GND. Para o programa são duas ligações diferentes, e o emissor fica solto.',
  },
  {
    ref: 'D1',
    value: '1N4148',
    pins: [
      ['Catodo (K)', 'COL'],
      ['Anodo (A)', 'VCC'],
    ],
    wrong: true,
    why: 'O diodo de roda livre está ao contrário: o catodo vai no VCC. Assim ele conduz direto quando o transistor liga.',
  },
  {
    ref: 'R2',
    value: '1 kΩ',
    pins: [
      ['1', 'SIN'],
      ['2', 'LED'],
    ],
    wrong: false,
    why: 'É o resistor em série do LED: uns 1,3 mA a 3,3 V.',
  },
  {
    ref: 'LD1',
    value: 'LED verde',
    pins: [
      ['Anodo (A)', 'LED'],
      ['Catodo (K)', 'GND'],
    ],
    wrong: false,
    why: 'Anodo do lado do resistor e catodo no terra.',
  },
  {
    ref: 'K1',
    value: 'Relé 5 V',
    pins: [
      ['A1', 'VCC'],
      ['A2', 'COL'],
      ['COM', 'COM'],
      ['NA', 'NA'],
      ['NF', 'NF'],
    ],
    wrong: false,
    why: 'A bobina fica entre o VCC e o coletor, e os contatos saem direto para o borne.',
  },
  {
    ref: 'J2',
    value: 'Borne 3 vias',
    pins: [
      ['1', 'NF'],
      ['2', 'COM'],
      ['3', 'NA'],
    ],
    wrong: false,
    why: 'Os três contatos do relé saem no borne, sem ligação com o lado de baixa tensão.',
  },
];

export function score(marked: ReadonlySet<string>) {
  const found = SHEET.filter((p) => p.wrong && marked.has(p.ref)).length;
  const falseAlarms = SHEET.filter((p) => !p.wrong && marked.has(p.ref)).length;
  const total = SHEET.filter((p) => p.wrong).length;
  return { found, falseAlarms, total, solved: found === total && falseAlarms === 0 };
}
