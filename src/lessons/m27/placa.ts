/**
 * The study board of module 27: a generic phone logic board, 70 × 38 mm,
 * drawn after the usual layout of current phones (USB-C at one end, the
 * battery connector beside the charger, PMIC and its coils next to the
 * SoC, flash memory, backlight driver and RF amplifier). It is not a copy of
 * any brand's board. Net names follow the habit of the schematics
 * technicians read (VDD_MAIN, PP1V8…); real boards use other names for the
 * same ideas (VPH_PWR, VSYS).
 *
 * The same data feeds the board map (lesson 27.3), the power-up sequence
 * (27.4), the short hunt (27.5) and the 3D board.
 */

export type Point = [number, number];

export type NetId =
  | 'VBUS'
  | 'VBUS_IN'
  | 'CC1'
  | 'CC2'
  | 'SW_CHG'
  | 'VBAT_CON'
  | 'VBAT'
  | 'BATT_NTC'
  | 'VDD_MAIN'
  | 'PP1V8_AON'
  | 'PWR_KEY'
  | 'SW1'
  | 'SW2'
  | 'SW3'
  | 'VDD_CPU'
  | 'PP1V1'
  | 'PP1V8'
  | 'PP3V0'
  | 'VCC_UFS'
  | 'RESET_N'
  | 'PS_HOLD'
  | 'SW_BL'
  | 'BL_OUT'
  | 'GND';

export interface Net {
  id: NetId;
  /** What the line does, in pt-BR. */
  role: string;
  /** Typical voltage with the phone on (V); undefined for signals that switch. */
  volts?: number;
  /** Typical reading in diode mode, red probe on GND, black on the line (V). */
  diode: number;
  /** Who makes the line. */
  from: string;
  /** Power line (shown in the list of rails), not a signal. */
  rail: boolean;
}

export const NETS: Record<NetId, Net> = {
  VBUS: {
    id: 'VBUS',
    role: 'Os 5 V que chegam do carregador pelo conector USB-C',
    volts: 5,
    diode: 0.58,
    from: 'carregador externo',
    rail: true,
  },
  VBUS_IN: {
    id: 'VBUS_IN',
    role: 'VBUS depois da proteção contra sobretensão',
    volts: 5,
    diode: 0.55,
    from: 'U2',
    rail: true,
  },
  CC1: {
    id: 'CC1',
    role: 'Pino de configuração do USB-C: diz que há um aparelho ligado e quanta corrente o carregador oferece',
    diode: 0.62,
    from: 'U3',
    rail: false,
  },
  CC2: {
    id: 'CC2',
    role: 'O outro pino de configuração, usado quando o cabo entra virado',
    diode: 0.62,
    from: 'U3',
    rail: false,
  },
  SW_CHG: {
    id: 'SW_CHG',
    role: 'Nó chaveado do carregador: pulsos que a bobina L3 alisa',
    diode: 0.42,
    from: 'U3',
    rail: false,
  },
  VBAT_CON: {
    id: 'VBAT_CON',
    role: 'Positivo da bateria no conector, antes do filtro FL1',
    volts: 3.85,
    diode: 0.4,
    from: 'bateria',
    rail: true,
  },
  VBAT: {
    id: 'VBAT',
    role: 'Positivo da bateria depois do filtro, até o carregador',
    volts: 3.85,
    diode: 0.4,
    from: 'bateria, pelo FL1',
    rail: true,
  },
  BATT_NTC: {
    id: 'BATT_NTC',
    role: 'Termistor da bateria: o carregador mede a temperatura por aqui',
    diode: 0.65,
    from: 'bateria',
    rail: false,
  },
  VDD_MAIN: {
    id: 'VDD_MAIN',
    role: 'Linha principal: alimenta o PMIC, a luz de fundo e o amplificador de RF',
    volts: 3.85,
    diode: 0.38,
    from: 'U3 (carregador), a partir da bateria ou do USB',
    rail: true,
  },
  PP1V8_AON: {
    id: 'PP1V8_AON',
    role: 'Linha de 1,8 V sempre ligada: existe desde que a bateria é conectada',
    volts: 1.8,
    diode: 0.36,
    from: 'U4 (PMIC), regulador interno',
    rail: true,
  },
  PWR_KEY: {
    id: 'PWR_KEY',
    role: 'Botão liga: fica em 1,8 V e vai a 0 V enquanto o botão é apertado',
    volts: 1.8,
    diode: 0.6,
    from: 'R1 (resistor de pull-up)',
    rail: false,
  },
  SW1: {
    id: 'SW1',
    role: 'Nó chaveado do conversor da CPU',
    diode: 0.05,
    from: 'U4',
    rail: false,
  },
  SW2: {
    id: 'SW2',
    role: 'Nó chaveado do conversor da memória',
    diode: 0.3,
    from: 'U4',
    rail: false,
  },
  SW3: {
    id: 'SW3',
    role: 'Nó chaveado do conversor de 1,8 V',
    diode: 0.34,
    from: 'U4',
    rail: false,
  },
  VDD_CPU: {
    id: 'VDD_CPU',
    role: 'Núcleos do processador: tensão baixa e corrente alta',
    volts: 0.8,
    diode: 0.05,
    from: 'U4, pela bobina L1',
    rail: true,
  },
  PP1V1: {
    id: 'PP1V1',
    role: 'Memória RAM, empilhada sobre o processador',
    volts: 1.1,
    diode: 0.28,
    from: 'U4, pela bobina L2',
    rail: true,
  },
  PP1V8: {
    id: 'PP1V8',
    role: 'Entradas e saídas de 1,8 V: processador, memória, tela',
    volts: 1.8,
    diode: 0.34,
    from: 'U4, pela bobina L4',
    rail: true,
  },
  PP3V0: {
    id: 'PP3V0',
    role: 'Sensores e o controlador do toque',
    volts: 3,
    diode: 0.46,
    from: 'U4, regulador linear',
    rail: true,
  },
  VCC_UFS: {
    id: 'VCC_UFS',
    role: 'Memória de armazenamento (onde ficam o sistema e as fotos)',
    volts: 2.5,
    diode: 0.48,
    from: 'U4, regulador linear',
    rail: true,
  },
  RESET_N: {
    id: 'RESET_N',
    role: 'O PMIC solta o processador quando todas as linhas estão certas',
    volts: 1.8,
    diode: 0.55,
    from: 'U4',
    rail: false,
  },
  PS_HOLD: {
    id: 'PS_HOLD',
    role: 'O processador avisa o PMIC para manter tudo ligado',
    volts: 1.8,
    diode: 0.55,
    from: 'U1',
    rail: false,
  },
  SW_BL: {
    id: 'SW_BL',
    role: 'Nó chaveado do elevador da luz de fundo',
    diode: 0.42,
    from: 'U6',
    rail: false,
  },
  BL_OUT: {
    id: 'BL_OUT',
    role: 'Saída do elevador: cerca de 20 V para os LEDs da luz de fundo em série',
    volts: 20,
    diode: 0.7,
    from: 'U6, pela bobina L5',
    rail: true,
  },
  GND: {
    id: 'GND',
    role: 'Terra: a referência de todas as medidas',
    volts: 0,
    diode: 0,
    from: 'carcaça e plano de cobre',
    rail: false,
  },
};

export type PartKind = 'ic' | 'conector' | 'capacitor' | 'bobina' | 'resistor' | 'filtro';

export interface BoardPart {
  ref: string;
  kind: PartKind;
  /** Name in pt-BR. */
  name: string;
  /** Center (mm, from the top-left corner, y down). */
  at: Point;
  /** Width × height (mm). */
  size: Point;
  /** Pin name → net. */
  pins: Record<string, NetId>;
  /** Shown in the part card. */
  note?: string;
}

const cap = (ref: string, at: Point, net: NetId, value: string, size: Point = [1, 0.5]) =>
  ({
    ref,
    kind: 'capacitor',
    name: `Capacitor ${value}`,
    at,
    size,
    pins: { '1': net, '2': 'GND' },
  }) satisfies BoardPart;

export const BOARD = { width: 70, height: 38 };

export const PARTS: BoardPart[] = [
  {
    ref: 'J1',
    kind: 'conector',
    name: 'Conector USB-C',
    at: [3.6, 19],
    size: [6.6, 9],
    pins: {
      VBUS: 'VBUS',
      CC1: 'CC1',
      CC2: 'CC2',
      GND: 'GND',
    },
    note: 'Os pinos de dados (D+ e D−) foram omitidos do mapa.',
  },
  {
    ref: 'U2',
    kind: 'ic',
    name: 'Proteção contra sobretensão',
    at: [10.5, 13],
    size: [2, 2],
    pins: { IN: 'VBUS', OUT: 'VBUS_IN', GND: 'GND' },
    note: 'Corta a entrada se chegar mais do que o celular aguenta.',
  },
  {
    ref: 'U3',
    kind: 'ic',
    name: 'Carregador da bateria',
    at: [15.5, 22],
    size: [4, 4],
    pins: {
      VIN: 'VBUS_IN',
      SW: 'SW_CHG',
      SYS: 'VDD_MAIN',
      BAT: 'VBAT',
      NTC: 'BATT_NTC',
      CC1: 'CC1',
      CC2: 'CC2',
      GND: 'GND',
    },
    note: 'Também decide de onde vem a linha principal: da bateria ou do USB.',
  },
  {
    ref: 'L3',
    kind: 'bobina',
    name: 'Bobina do carregador, 1 µH',
    at: [15.5, 15.5],
    size: [2.5, 2],
    pins: { '1': 'SW_CHG', '2': 'VDD_MAIN' },
  },
  {
    ref: 'J2',
    kind: 'conector',
    name: 'Conector da bateria',
    at: [16, 33.5],
    size: [9, 3.6],
    pins: { 'BAT+': 'VBAT_CON', NTC: 'BATT_NTC', 'BAT−': 'GND' },
  },
  {
    ref: 'FL1',
    kind: 'filtro',
    name: 'Filtro da linha da bateria',
    at: [10, 28.5],
    size: [1.6, 0.8],
    pins: { '1': 'VBAT_CON', '2': 'VBAT' },
    note: 'Peça de dois terminais em série com a bateria: aberta, a placa não recebe nada.',
  },
  {
    ref: 'U4',
    kind: 'ic',
    name: 'PMIC (gerenciador de energia)',
    at: [27, 19],
    size: [7, 7],
    pins: {
      VIN: 'VDD_MAIN',
      LDO_AON: 'PP1V8_AON',
      KPD: 'PWR_KEY',
      SW1: 'SW1',
      SW2: 'SW2',
      SW3: 'SW3',
      LDO3: 'PP3V0',
      LDO5: 'VCC_UFS',
      RESOUT: 'RESET_N',
      HOLD: 'PS_HOLD',
      GND: 'GND',
    },
    note: 'Gera quase todas as linhas da placa, na ordem certa.',
  },
  {
    ref: 'L1',
    kind: 'bobina',
    name: 'Bobina da CPU, 0,47 µH',
    at: [25, 10.5],
    size: [2.5, 2],
    pins: { '1': 'SW1', '2': 'VDD_CPU' },
  },
  {
    ref: 'L2',
    kind: 'bobina',
    name: 'Bobina da memória, 1 µH',
    at: [29.5, 10.5],
    size: [2, 1.6],
    pins: { '1': 'SW2', '2': 'PP1V1' },
  },
  {
    ref: 'L4',
    kind: 'bobina',
    name: 'Bobina de 1,8 V, 1 µH',
    at: [33.5, 10.5],
    size: [2, 1.6],
    pins: { '1': 'SW3', '2': 'PP1V8' },
  },
  {
    ref: 'R1',
    kind: 'resistor',
    name: 'Resistor de pull-up, 100 kΩ',
    at: [33, 25.5],
    size: [0.6, 0.3],
    pins: { '1': 'PP1V8_AON', '2': 'PWR_KEY' },
  },
  {
    ref: 'U1',
    kind: 'ic',
    name: 'Processador com memória RAM empilhada',
    at: [43, 19],
    size: [12, 12],
    pins: {
      VDD_CPU: 'VDD_CPU',
      VDD_MEM: 'PP1V1',
      VDD_IO: 'PP1V8',
      RESET: 'RESET_N',
      HOLD: 'PS_HOLD',
      GND: 'GND',
    },
  },
  {
    ref: 'U5',
    kind: 'ic',
    name: 'Memória de armazenamento (UFS)',
    at: [57.5, 23],
    size: [8, 10],
    pins: { VCC: 'VCC_UFS', VCCQ: 'PP1V8', GND: 'GND' },
  },
  {
    ref: 'U6',
    kind: 'ic',
    name: 'Driver da luz de fundo',
    at: [52, 7.5],
    size: [2, 2],
    pins: { VIN: 'VDD_MAIN', SW: 'SW_BL', OUT: 'BL_OUT', GND: 'GND' },
  },
  {
    ref: 'L5',
    kind: 'bobina',
    name: 'Bobina da luz de fundo, 10 µH',
    at: [56, 7.5],
    size: [2.5, 2.5],
    pins: { '1': 'VDD_MAIN', '2': 'SW_BL' },
  },
  {
    ref: 'J3',
    kind: 'conector',
    name: 'Conector da tela',
    at: [44, 3.2],
    size: [11, 2.6],
    pins: {
      LCM_1V8: 'PP1V8',
      TP_3V0: 'PP3V0',
      'BL+': 'BL_OUT',
      GND: 'GND',
    },
    note: 'Conector placa a placa: o cabo flat da tela encaixa por pressão.',
  },
  {
    ref: 'J4',
    kind: 'conector',
    name: 'Conector dos botões',
    at: [67.2, 13],
    size: [2.6, 6],
    pins: { PWR: 'PWR_KEY', GND: 'GND' },
    note: 'O flex dos botões liga e de volume chega aqui.',
  },
  {
    ref: 'U7',
    kind: 'ic',
    name: 'Amplificador de RF (sinal do celular)',
    at: [62, 33],
    size: [5, 4],
    pins: { VCC: 'VDD_MAIN', GND: 'GND' },
    note: 'Puxa picos de mais de 1 A na hora de transmitir.',
  },
  // VDD_MAIN: spread over the board, where a short is most common.
  cap('C1', [20.5, 19], 'VDD_MAIN', '22 µF', [1.6, 0.8]),
  cap('C2', [20.5, 21.5], 'VDD_MAIN', '22 µF', [1.6, 0.8]),
  cap('C3', [21, 12.5], 'VDD_MAIN', '10 µF'),
  cap('C4', [31.5, 15], 'VDD_MAIN', '10 µF'),
  cap('C5', [49, 9.5], 'VDD_MAIN', '10 µF'),
  cap('C6', [52.5, 11.5], 'VDD_MAIN', '4,7 µF'),
  cap('C7', [57.5, 31], 'VDD_MAIN', '10 µF'),
  cap('C8', [66, 29.5], 'VDD_MAIN', '22 µF', [1.6, 0.8]),
  cap('C9', [33, 30], 'VDD_MAIN', '1 µF'),
  // The other lines.
  cap('C10', [8.5, 16.5], 'VBUS', '1 µF'),
  cap('C11', [10, 31], 'VBAT', '10 µF'),
  cap('C12', [24, 24], 'PP1V8_AON', '1 µF'),
  cap('C13', [36, 13.5], 'VDD_CPU', '22 µF', [1.6, 0.8]),
  cap('C14', [36, 25], 'VDD_CPU', '22 µF', [1.6, 0.8]),
  cap('C15', [43, 27], 'PP1V1', '10 µF'),
  cap('C16', [50.5, 26.5], 'PP1V8', '4,7 µF'),
  cap('C17', [30, 26], 'PP3V0', '1 µF'),
  cap('C18', [56, 16], 'VCC_UFS', '4,7 µF'),
  cap('C19', [60, 10], 'BL_OUT', '1 µF'),
];

export const PART = new Map(PARTS.map((p) => [p.ref, p]));

export function part(ref: string): BoardPart {
  const p = PART.get(ref);
  if (!p) throw new Error(`Peça ${ref} não existe na placa do módulo 27.`);
  return p;
}

/** Nets a part touches, without GND. */
export function partNets(p: BoardPart): NetId[] {
  return [...new Set(Object.values(p.pins))].filter((n) => n !== 'GND');
}

/** Every part on a net. */
export function partsOn(net: NetId): BoardPart[] {
  return PARTS.filter((p) => Object.values(p.pins).includes(net));
}

/** Rails in the order the board brings them up (lesson 27.4). */
export const POWER_ORDER: NetId[] = [
  'VBAT',
  'VDD_MAIN',
  'PP1V8_AON',
  'PWR_KEY',
  'VDD_CPU',
  'PP1V1',
  'PP1V8',
  'PP3V0',
  'VCC_UFS',
  'RESET_N',
  'PS_HOLD',
  'BL_OUT',
];
