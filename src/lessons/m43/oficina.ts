/**
 * Lesson 43.10: one day of a battery sensor (a reading every 5 minutes) with
 * four faults at fixed times. Each design choice decides what survives.
 */

export interface Defenses {
  buffer: boolean; // readings kept in RTC memory / flash until acknowledged
  qos1: boolean; // QoS 1 and delete from the buffer only after PUBACK
  backoff: boolean; // give up a connection fast and try on the next wake
  rollback: boolean; // OTA with self-test and rollback
  atomicWrite: boolean; // buffer written with double copy and CRC
}

export const NONE: Defenses = {
  buffer: false,
  qos1: false,
  backoff: false,
  rollback: false,
  atomicWrite: false,
};
export const ALL: Defenses = {
  buffer: true,
  qos1: true,
  backoff: true,
  rollback: true,
  atomicWrite: true,
};

export const READINGS_PER_DAY = 288;

export const FAULTS: readonly { at: string; name: string }[] = [
  { at: '02:00', name: 'O roteador fica desligado por 90 minutos' },
  { at: '03:00', name: 'A bateria fraqueja durante uma gravação na flash (brownout)' },
  { at: '09:00', name: 'O broker reinicia e fica 5 minutos fora' },
  { at: '14:00', name: 'Chega uma atualização que trava ao ligar' },
];

export interface DayResult {
  delivered: number;
  lost: number;
  duplicates: number;
  version: string;
  lines: { fault: string; lost: number; text: string }[];
  /** Extra charge spent on retries, in mAh per day. */
  retryMah: number;
}

export function simulateDay(d: Defenses): DayResult {
  const lines: DayResult['lines'] = [];
  let lost = 0;
  let dup = 0;
  let retryMah = 0;

  // 02:00-03:30 Wi-Fi outage: 18 wakes without network
  const outageWakes = 18;
  const outageLost = d.buffer ? 0 : outageWakes;
  // each wake tries to connect: 30 s at 110 mA without backoff, 3 s with
  const tryS = d.backoff ? 3 : 30;
  retryMah += (outageWakes * tryS * 110) / 3600;
  // 03:00 brownout while writing the buffer (12 readings in it by then)
  const brownLost = d.buffer && !d.atomicWrite ? 12 : 0;
  lines.push({
    fault: FAULTS[0]!.name,
    lost: outageLost,
    text: d.buffer
      ? `As ${outageWakes} medidas ficam guardadas e seguem quando o Wi-Fi volta.`
      : `Sem onde guardar, as ${outageWakes} medidas do período se perdem.`,
  });
  lines.push({
    fault: FAULTS[1]!.name,
    lost: brownLost,
    text: !d.buffer
      ? 'Não havia nada guardado para perder.'
      : d.atomicWrite
        ? 'A gravação em duas cópias com CRC deixa a cópia anterior intacta.'
        : 'O buffer fica pela metade e falha no CRC: as 12 medidas guardadas até ali se perdem.',
  });
  lost += outageLost + brownLost;

  // 09:00 broker restart, 1 reading during the window; QoS 0 is fire-and-forget
  const brokerLost = d.qos1 && d.buffer ? 0 : 1;
  if (d.qos1 && d.buffer) dup += 1; // the PUBACK of the retry before the restart was lost
  lines.push({
    fault: FAULTS[2]!.name,
    lost: brokerLost,
    text:
      d.qos1 && d.buffer
        ? 'A medida fica no buffer até o PUBACK e segue na volta. Uma chega duplicada: o servidor descarta pelo horário.'
        : 'A medida foi publicada sem confirmação, no momento em que o broker caiu, e se perdeu.',
  });
  lost += brokerLost;

  // 14:00 OTA that crashes: 120 readings left in the day
  const otaLost = d.rollback ? 1 : 120;
  const version = d.rollback ? 'v1.4.0' : 'v1.5.0 (reiniciando sem parar)';
  lines.push({
    fault: FAULTS[3]!.name,
    lost: otaLost,
    text: d.rollback
      ? 'A versão nova trava, o watchdog reinicia e o bootloader volta para a anterior. Perde-se uma medida.'
      : 'Sem rollback, a placa fica reiniciando até a bateria acabar. Nenhuma medida do resto do dia chega.',
  });
  lost += otaLost;

  return {
    delivered: READINGS_PER_DAY - lost,
    lost,
    duplicates: dup,
    version,
    lines,
    retryMah: Math.round(retryMah * 10) / 10,
  };
}
