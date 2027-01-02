/**
 * Lesson 40.6: a temperature and humidity sensor on I2C, read by two
 * drivers. The naive one returns a float and trusts the bus; the robust one
 * returns a status, waits for the conversion, checks the CRC, retries and
 * recovers a stuck bus. Faults are injected one at a time.
 */

/** CRC-8, polynomial 0x31, initial value 0xFF: the usual one for this kind of sensor. */
export function crc8(bytes: readonly number[]): number {
  let crc = 0xff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x31) & 0xff : (crc << 1) & 0xff;
  }
  return crc;
}

export const rawToTemp = (raw: number) => -45 + (175 * raw) / 65535;
export const rawToHum = (raw: number) => (100 * raw) / 65535;
export const tempToRaw = (t: number) => Math.round(((t + 45) * 65535) / 175);
export const humToRaw = (h: number) => Math.round((h * 65535) / 100);

export type Fault = 'nenhuma' | 'ausente' | 'cedo' | 'crc' | 'travado';

export const FAULTS: readonly { id: Fault; label: string; what: string }[] = [
  { id: 'nenhuma', label: 'Tudo certo', what: 'O sensor responde normalmente.' },
  {
    id: 'ausente',
    label: 'Sensor desconectado',
    what: 'Um conector solto: ninguém responde no endereço.',
  },
  {
    id: 'cedo',
    label: 'Leitura antes do fim da medida',
    what: 'O sensor leva 15 ms para medir. Quem lê antes recebe NACK.',
  },
  { id: 'crc', label: 'Ruído no cabo', what: 'Um bit chega trocado na resposta.' },
  {
    id: 'travado',
    label: 'Barramento travado',
    what: 'O sensor reiniciou no meio de um byte e segura o SDA em 0.',
  },
];

export type Status = 'OK' | 'ERRO_NACK' | 'ERRO_CRC' | 'ERRO_TEMPO' | 'ERRO_BARRAMENTO';

export interface DriverOutcome {
  /** What the application receives. */
  shown: string;
  status?: Status;
  /** The app was fooled: a value that looks valid but is wrong. */
  fooled: boolean;
  hung: boolean;
  steps: string[];
}

const TRUE_T = 24.3;
const TRUE_H = 51.2;

function frame(t = TRUE_T, h = TRUE_H): number[] {
  const rt = tempToRaw(t);
  const rh = humToRaw(h);
  const a = [rt >> 8, rt & 0xff];
  const b = [rh >> 8, rh & 0xff];
  return [...a, crc8(a), ...b, crc8(b)];
}

export function bytesFor(fault: Fault): number[] | null {
  if (fault === 'ausente' || fault === 'travado') return null;
  const f = frame();
  if (fault === 'crc') f[0] = f[0]! ^ 0x10;
  return f;
}

const fmt = (v: number) => v.toFixed(1).replace('.', ',');

export function naive(fault: Fault): DriverOutcome {
  const steps = [
    'i2c_escrever(0x44, {0x24, 0x00}); /* mede */',
    'HAL_Delay(1);',
    'i2c_ler(0x44, buf, 6);',
  ];
  if (fault === 'travado')
    return {
      shown: 'nada: a função nunca volta',
      fooled: false,
      hung: true,
      steps: [...steps, 'while (!(I2C1->SR1 & I2C_SR1_SB)) { }  /* espera para sempre */'],
    };
  if (fault === 'ausente' || fault === 'cedo') {
    // NACK ignored: buf keeps whatever was there, typically zeros.
    return {
      shown: `${fmt(rawToTemp(0))} °C e ${fmt(rawToHum(0))} %`,
      fooled: true,
      hung: false,
      steps: [...steps, 'NACK ignorado: buf ficou com zeros'],
    };
  }
  const b = bytesFor(fault)!;
  const t = rawToTemp((b[0]! << 8) | b[1]!);
  const h = rawToHum((b[3]! << 8) | b[4]!);
  return {
    shown: `${fmt(t)} °C e ${fmt(h)} %`,
    fooled: fault === 'crc',
    hung: false,
    steps: [...steps, 'CRC não conferido'],
  };
}

export function robust(fault: Fault): DriverOutcome {
  const steps = ['sensor_medir(): escreve o comando, confere o ACK'];
  if (fault === 'ausente') {
    steps.push('NACK no endereço: tenta de novo 2 vezes', 'Ainda NACK');
    return { shown: 'sem leitura', status: 'ERRO_NACK', fooled: false, hung: false, steps };
  }
  if (fault === 'travado') {
    steps.push(
      'Espera o START com tempo limite de 2 ms: estourou',
      'Recuperação: 9 pulsos no SCL até o sensor soltar o SDA, depois um STOP',
      'Reinicia o periférico I2C e tenta de novo',
    );
    const f = frame();
    const t = rawToTemp((f[0]! << 8) | f[1]!);
    const h = rawToHum((f[3]! << 8) | f[4]!);
    return {
      shown: `${fmt(t)} °C e ${fmt(h)} % (depois da recuperação)`,
      status: 'OK',
      fooled: false,
      hung: false,
      steps,
    };
  }
  steps.push(
    'Espera 15 ms pelo fim da medida (do datasheet), sem bloquear: volta para o laço e lê depois',
  );
  const b = bytesFor(fault === 'cedo' ? 'nenhuma' : fault)!;
  if (crc8(b.slice(0, 2)) !== b[2] || crc8(b.slice(3, 5)) !== b[5]) {
    steps.push('CRC da temperatura não confere: descarta e lê de novo');
    const f = frame();
    const t = rawToTemp((f[0]! << 8) | f[1]!);
    const h = rawToHum((f[3]! << 8) | f[4]!);
    steps.push('Segunda leitura com CRC certo');
    return { shown: `${fmt(t)} °C e ${fmt(h)} %`, status: 'OK', fooled: false, hung: false, steps };
  }
  const t = rawToTemp((b[0]! << 8) | b[1]!);
  const h = rawToHum((b[3]! << 8) | b[4]!);
  steps.push('CRC confere nos dois valores');
  return { shown: `${fmt(t)} °C e ${fmt(h)} %`, status: 'OK', fooled: false, hung: false, steps };
}
