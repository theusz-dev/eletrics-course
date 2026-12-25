/**
 * A teaching OBD-II scanner on cars with a hidden fault. Pure logic; the
 * values are illustrative of a warm 4-cylinder petrol engine, not of any model.
 */

export type CarId = 'a' | 'b' | 'c';
export type Condition = 'lenta' | 'giro' | 'carga';
export type TestId = 'mangueiras' | 'combustivel' | 'chicote' | 'sonda';
export type RepairId = 'mangueira' | 'bomba' | 'conector' | 'sonda' | 'termostato';
export type Code = 'P0171' | 'P0118';

export const CONDITIONS: { id: Condition; label: string }[] = [
  { id: 'lenta', label: 'Marcha lenta' },
  { id: 'giro', label: '2.500 rpm, parado' },
  { id: 'carga', label: 'Acelerando em subida' },
];

export const CODES: Record<Code, string> = {
  P0171: 'Mistura pobre demais (banco 1)',
  P0118: 'Sensor de temperatura do líquido de arrefecimento: sinal alto',
};

export interface LiveData {
  rpm: number;
  coolant: number;
  map: number;
  stft: number;
  ltft: number;
  o2: string;
}

export interface Car {
  complaint: string;
  code: Code;
  fix: RepairId;
}

export const CARS: Record<CarId, Car> = {
  a: {
    complaint: 'Luz da injeção acesa e marcha lenta alta e irregular.',
    code: 'P0171',
    fix: 'mangueira',
  },
  b: {
    complaint: 'Luz da injeção acesa e falta de força na subida.',
    code: 'P0171',
    fix: 'bomba',
  },
  c: {
    complaint: 'Luz da injeção acesa, ventoinha ligada direto e consumo alto.',
    code: 'P0118',
    fix: 'conector',
  },
};

const HEALTHY: Record<Condition, LiveData> = {
  lenta: { rpm: 850, coolant: 90, map: 32, stft: 1, ltft: 2, o2: 'alterna entre 0,1 e 0,9 V' },
  giro: { rpm: 2500, coolant: 91, map: 34, stft: -1, ltft: 1, o2: 'alterna entre 0,1 e 0,9 V' },
  carga: { rpm: 3000, coolant: 92, map: 85, stft: 1, ltft: 2, o2: 'alterna entre 0,1 e 0,9 V' },
};

const FAULTY: Record<CarId, Record<Condition, Partial<LiveData>>> = {
  a: {
    lenta: { rpm: 1050, map: 41, stft: 6, ltft: 19 },
    giro: { stft: 2, ltft: 7 },
    carga: { stft: 1, ltft: 4 },
  },
  b: {
    lenta: { stft: 2, ltft: 5 },
    giro: { stft: 5, ltft: 11 },
    carga: { stft: 12, ltft: 22, o2: 'presa perto de 0,2 V (pobre)' },
  },
  c: {
    lenta: { rpm: 1100, coolant: -40, stft: -3, ltft: -4 },
    giro: { coolant: -40, stft: -4, ltft: -4 },
    carga: { coolant: -40, stft: -3, ltft: -4 },
  },
};

export const TESTS: Record<TestId, string> = {
  mangueiras: 'Inspecionar as mangueiras de admissão',
  combustivel: 'Medir a pressão de combustível sob carga (oficina)',
  chicote: 'Inspecionar o conector do sensor de temperatura',
  sonda: 'Acelerar e soltar, observando a sonda lambda',
};

export function testResult(car: CarId, test: TestId): string {
  switch (test) {
    case 'mangueiras':
      return car === 'a'
        ? 'Há uma mangueira de vácuo rachada depois do corpo de borboleta: entra ar que a central não mediu.'
        : 'Mangueiras e abraçadeiras em bom estado.';
    case 'combustivel':
      return car === 'b'
        ? 'A pressão começa normal e cai quando o motor pede mais combustível.'
        : 'Pressão dentro do valor do manual, mesmo sob carga.';
    case 'chicote':
      return car === 'c'
        ? 'Um fio do conector do sensor está partido: circuito aberto.'
        : 'Conector limpo e fios inteiros.';
    case 'sonda':
      return 'A sonda responde rápido: sobe ao acelerar e cai ao soltar o pedal.';
  }
}

export const REPAIRS: Record<RepairId, string> = {
  mangueira: 'Trocar a mangueira de vácuo',
  bomba: 'Trocar a bomba de combustível e o filtro',
  conector: 'Consertar o fio do sensor de temperatura',
  sonda: 'Trocar a sonda lambda',
  termostato: 'Trocar a válvula termostática',
};

export interface Session {
  car: CarId;
  /** Repair carried out, if any. */
  repair: RepairId | null;
  /** The code is stored in the module's memory. */
  stored: boolean;
  /** Parts changed so far. */
  replaced: number;
}

export const newSession = (car: CarId): Session => ({
  car,
  repair: null,
  stored: true,
  replaced: 0,
});

export const isFixed = (s: Session) => s.repair === CARS[s.car].fix;

export function repairCar(s: Session, repair: RepairId): Session {
  // A correct repair stays done even if another part is changed afterwards.
  return { ...s, repair: isFixed(s) ? s.repair : repair, replaced: s.replaced + 1 };
}

export const clearCodes = (s: Session): Session => ({ ...s, stored: false });

/** A drive cycle: a fault still present is detected and stored again. */
export const driveCar = (s: Session): Session => ({ ...s, stored: s.stored || !isFixed(s) });

export function liveData(s: Session, condition: Condition): LiveData {
  const healthy = HEALTHY[condition];
  return isFixed(s) ? healthy : { ...healthy, ...FAULTY[s.car][condition] };
}

export interface DecodedDtc {
  system: string;
  kind: string;
  area: string;
}

const SYSTEMS: Record<string, string> = {
  P: 'Motor e câmbio (powertrain)',
  B: 'Carroceria (body)',
  C: 'Chassi: freios, direção, suspensão',
  U: 'Rede de comunicação',
};

/** Third character of a generic P0 code. */
const AREAS: Record<string, string> = {
  '1': 'Medição de combustível e ar',
  '2': 'Medição de combustível e ar (bicos)',
  '3': 'Ignição ou falha de combustão',
  '4': 'Controle auxiliar de emissões',
  '5': 'Velocidade e marcha lenta',
  '6': 'Central e saídas',
  '7': 'Transmissão',
};

/** Splits a five-character trouble code; null when it is not one. */
export function decodeDtc(code: string): DecodedDtc | null {
  const match = /^([PBCU])([0-3])([0-9A-F])[0-9A-F]{2}$/.exec(code.trim().toUpperCase());
  if (!match) return null;
  const [, letter, second, third] = match as unknown as [string, string, string, string];
  const kind =
    second === '0'
      ? 'Genérico: o mesmo significado em qualquer marca'
      : second === '1'
        ? 'Do fabricante: consulte o manual da marca'
        : 'Faixa mista ou reservada: consulte a tabela do veículo';
  const area =
    letter === 'P' && second === '0'
      ? (AREAS[third] ?? 'Outra área')
      : 'Depende da tabela do código';
  return { system: SYSTEMS[letter]!, kind, area };
}
