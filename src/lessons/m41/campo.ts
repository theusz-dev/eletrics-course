/**
 * Lesson 41.7: a device fails in the field and comes back to the bench. What
 * the technician can read depends on what the firmware saved and where: a
 * plain RAM log dies with any reset, a .noinit RAM log survives a reset but
 * not a power cut, a flash log survives both.
 */

export type Storage = 'ram' | 'noinit' | 'flash';
export type Incident = 'watchdog' | 'hardfault' | 'energia';

export interface Options {
  logIn: Storage | 'nenhum';
  resetCause: boolean;
  faultRecord: boolean;
  /** Save the log to flash from the fault handler before resetting. */
  flushOnFault: boolean;
}

export const INCIDENTS: readonly { id: Incident; label: string; story: string }[] = [
  {
    id: 'watchdog',
    label: 'Travou e reiniciou',
    story: 'Às 03:12, o equipamento parou de responder por 2 s e reiniciou sozinho.',
  },
  {
    id: 'hardfault',
    label: 'Falha do processador',
    story: 'Ao receber um comando pela rede, o equipamento reiniciou na hora.',
  },
  {
    id: 'energia',
    label: 'Queda de energia',
    story:
      'O cliente diz que o equipamento "apagou" durante uma tempestade e voltou com a hora errada.',
  },
];

interface Evidence {
  text: string;
  /** Which saved thing this line comes from. */
  from: 'log' | 'causa' | 'falha';
  key: boolean;
}

const EVIDENCE: Record<Incident, Evidence[]> = {
  watchdog: [
    { from: 'log', text: '03:11:58 INFO  sensor: leitura ok, 4,2 °C', key: false },
    { from: 'log', text: '03:12:00 AVISO i2c: tempo limite no START, recuperando', key: true },
    { from: 'log', text: '03:12:00 AVISO i2c: recuperação falhou, SDA preso em 0', key: true },
    { from: 'causa', text: 'Causa do último reset: watchdog independente', key: true },
  ],
  hardfault: [
    {
      from: 'log',
      text: '14:03:21 INFO  rede: comando "config" recebido, 0 bytes de valor',
      key: true,
    },
    {
      from: 'falha',
      text: 'HardFault: PC = 0x08004A1C (config_aplicar + 0x18), LR = 0x080049F1',
      key: true,
    },
    {
      from: 'falha',
      text: 'CFSR = 0x00008200: leitura em endereço inválido, BFAR = 0x00000000',
      key: true,
    },
    {
      from: 'causa',
      text: 'Causa do último reset: reset por software (depois da falha)',
      key: false,
    },
  ],
  energia: [
    { from: 'log', text: '19:40:02 AVISO energia: tensão de entrada abaixo de 10,5 V', key: true },
    { from: 'log', text: '19:40:02 INFO  registro: dados gravados, encerrando', key: false },
    { from: 'causa', text: 'Causa do último reset: queda de tensão (brown-out)', key: true },
  ],
};

export const DIAGNOSIS: Record<Incident, string> = {
  watchdog:
    'O sensor I2C travou o barramento, a recuperação falhou, e o laço ficou preso esperando: o watchdog fez o que devia. Próximo passo: cortar a alimentação do sensor por um transistor quando a recuperação falhar.',
  hardfault:
    'Um comando "config" sem valor chegou a config_aplicar, que leu um ponteiro nulo. A linha exata sai do PC e do arquivo .map. Próximo passo: validar o tamanho do valor antes de usar.',
  energia:
    'A fonte do cliente caiu abaixo do mínimo, e o firmware encerrou a gravação a tempo. Não é defeito de firmware: o relógio perdeu a hora porque a placa não tem bateria de RTC.',
};

function survives(s: Storage, incident: Incident, o: Options): boolean {
  if (s === 'flash') return true;
  if (s === 'ram') return incident === 'hardfault' && o.flushOnFault;
  // .noinit survives a reset, not a power cut, unless flushed to flash first
  return incident !== 'energia';
}

export interface BenchView {
  lines: string[];
  lost: string[];
  found: number;
  needed: number;
  diagnosed: boolean;
}

export function bench(incident: Incident, o: Options): BenchView {
  const lines: string[] = [];
  const lost: string[] = [];
  for (const e of EVIDENCE[incident]) {
    let ok: boolean;
    if (e.from === 'log') ok = o.logIn !== 'nenhum' && survives(o.logIn, incident, o);
    else if (e.from === 'causa') ok = o.resetCause;
    else ok = o.faultRecord;
    (ok ? lines : lost).push(e.text);
  }
  const keys = EVIDENCE[incident].filter((e) => e.key);
  const found = keys.filter((e) => lines.includes(e.text)).length;
  return { lines, lost, found, needed: keys.length, diagnosed: found === keys.length };
}

export const STORAGE_INFO: Record<Storage | 'nenhum', string> = {
  nenhum: 'Sem log: só o que o cliente lembra.',
  ram: 'RAM comum: o startup zera tudo no reset.',
  noinit:
    'RAM numa seção .noinit, que o startup não zera: sobrevive a um reset, não a uma queda de energia.',
  flash: 'Flash, em anel: sobrevive a tudo, mas cada gravação custa tempo e desgaste.',
};
