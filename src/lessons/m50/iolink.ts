/**
 * Lesson 50.7: an IO-Link master port and a distance sensor. Wake-up, speed
 * negotiation (COM1, COM2, COM3), identity check, Data Storage (the master
 * keeps a copy of the parameters and restores them into a replacement sensor)
 * and acyclic parameter access (ISDU). The standard indices for identity are
 * those of the IO-Link specification; the switch point index and all the
 * values are made up for the course. Pure, tested.
 */

export const COM = { COM1: 4.8, COM2: 38.4, COM3: 230.4 } as const;
export type Com = keyof typeof COM;

export interface Sensor {
  vendorId: number;
  deviceId: number;
  serie: string;
  modelo: string;
  com: Com;
  /** Device-specific parameter (index 60 in its IODD): switch point, mm. */
  pontoMm: number;
}

/** What the student's sensor leaves the factory with. */
export const PONTO_DE_FABRICA = 100;
/** The object in front of the sensor, mm. */
export const DISTANCIA_MM = 142;

export const SENSOR_ORIGINAL: Sensor = {
  vendorId: 0x0888,
  deviceId: 0x01a2b3,
  serie: 'A1020345',
  modelo: 'Sensor de distância, faixa de 30 a 300 mm',
  com: 'COM2',
  pontoMm: PONTO_DE_FABRICA,
};

export function sensorNovoIgual(): Sensor {
  return { ...SENSOR_ORIGINAL, serie: 'A1020977', pontoMm: PONTO_DE_FABRICA };
}

export function sensorOutroModelo(): Sensor {
  return {
    vendorId: 0x0888,
    deviceId: 0x01a2c0,
    serie: 'B3300120',
    modelo: 'Sensor de distância, faixa de 50 a 1.000 mm',
    com: 'COM3',
    pontoMm: 400,
  };
}

export type EstadoPorta = 'vazia' | 'operando' | 'erro';

export interface Porta {
  estado: EstadoPorta;
  sensor: Sensor | null;
  /** What the port was configured to accept. */
  esperado: { vendorId: number; deviceId: number };
  backupLigado: boolean;
  backup: { pontoMm: number } | null;
}

export function portaNova(backupLigado = true): Porta {
  return {
    estado: 'vazia',
    sensor: null,
    esperado: { vendorId: SENSOR_ORIGINAL.vendorId, deviceId: SENSOR_ORIGINAL.deviceId },
    backupLigado,
    backup: null,
  };
}

const hx = (v: number, d: number) => '0x' + v.toString(16).toUpperCase().padStart(d, '0');

export interface Evento {
  texto: string;
  tipo: 'mestre' | 'sensor' | 'erro' | 'ok';
}

/** The sensor is plugged into the port: from wake-up to Operate (or to an error). */
export function conectar(p: Porta, s: Sensor): { porta: Porta; eventos: Evento[] } {
  const ev: Evento[] = [
    {
      tipo: 'mestre',
      texto: 'Pulso de wake-up no pino 4 (C/Q): "tem alguém aí que fala IO-Link?"',
    },
  ];
  const ordem: Com[] = ['COM3', 'COM2', 'COM1'];
  for (const c of ordem) {
    if (c === s.com) {
      ev.push({
        tipo: 'sensor',
        texto: `Responde em ${c} (${String(COM[c]).replace('.', ',')} kbit/s).`,
      });
      break;
    }
    ev.push({ tipo: 'mestre', texto: `Tenta ${c}: sem resposta.` });
  }
  ev.push({
    tipo: 'mestre',
    texto: `Lê a página de parâmetros diretos: fabricante ${hx(s.vendorId, 4)}, aparelho ${hx(s.deviceId, 6)}.`,
  });
  if (s.vendorId !== p.esperado.vendorId || s.deviceId !== p.esperado.deviceId) {
    ev.push({
      tipo: 'erro',
      texto: `Validação falhou: a porta espera o aparelho ${hx(p.esperado.deviceId, 6)}. A porta não entra em operação e avisa o CLP.`,
    });
    return { porta: { ...p, estado: 'erro', sensor: s }, eventos: ev };
  }
  ev.push({ tipo: 'ok', texto: 'Identidade confere com a configuração da porta.' });
  let sensor = s;
  let backup = p.backup;
  if (p.backupLigado) {
    if (backup && backup.pontoMm !== s.pontoMm) {
      sensor = { ...s, pontoMm: backup.pontoMm };
      ev.push({
        tipo: 'mestre',
        texto: `Data Storage: o sensor veio diferente da cópia guardada. O mestre grava o ponto de comutação de ${backup.pontoMm} mm nele.`,
      });
    } else if (!backup) {
      backup = { pontoMm: s.pontoMm };
      ev.push({
        tipo: 'mestre',
        texto: 'Data Storage: não havia cópia; o mestre guarda os parâmetros deste sensor.',
      });
    }
  } else {
    ev.push({
      tipo: 'mestre',
      texto: 'Data Storage desligado: o sensor fica com os parâmetros que trouxe.',
    });
  }
  ev.push({
    tipo: 'ok',
    texto: 'Operate: dados de processo a cada ciclo (distância e o bit da saída).',
  });
  return { porta: { ...p, estado: 'operando', sensor, backup }, eventos: ev };
}

/** ISDU write of the switch point (index 60). */
export function escreverPonto(p: Porta, mm: number): { porta: Porta; eventos: Evento[] } {
  if (p.estado !== 'operando' || !p.sensor)
    return { porta: p, eventos: [{ tipo: 'erro', texto: 'Sem sensor em operação nesta porta.' }] };
  if (mm < 30 || mm > 300)
    return {
      porta: p,
      eventos: [
        { tipo: 'mestre', texto: `ISDU: escrever ${mm} no índice 60.` },
        { tipo: 'erro', texto: 'O sensor recusa: valor fora da faixa (30 a 300 mm). Nada muda.' },
      ],
    };
  const sensor = { ...p.sensor, pontoMm: mm };
  const ev: Evento[] = [
    { tipo: 'mestre', texto: `ISDU: escrever ${mm} no índice 60 (ponto de comutação).` },
    { tipo: 'sensor', texto: 'Gravado na memória do sensor.' },
  ];
  let backup = p.backup;
  if (p.backupLigado) {
    backup = { pontoMm: mm };
    ev.push({
      tipo: 'mestre',
      texto: 'O sensor pede upload e o mestre atualiza a cópia guardada.',
    });
  }
  return { porta: { ...p, sensor, backup }, eventos: ev };
}

/** ISDU read of a standard index. */
export function lerIndice(p: Porta, indice: number): Evento[] {
  if (p.estado !== 'operando' || !p.sensor)
    return [{ tipo: 'erro', texto: 'Sem sensor em operação nesta porta.' }];
  const s = p.sensor;
  const valor: Record<number, string> = {
    0x10: 'Fabricante do curso',
    0x12: s.modelo,
    0x15: s.serie,
    60: `${s.pontoMm} mm`,
  };
  return [
    { tipo: 'mestre', texto: `ISDU: ler o índice ${indice === 60 ? 60 : hx(indice, 4)}.` },
    { tipo: 'sensor', texto: valor[indice] ?? 'Índice não existe (o sensor responde com erro).' },
  ];
}

/** Process data the port delivers to the PLC: 2 bytes of distance and the switching bit. */
export function dadosDeProcesso(
  p: Porta,
): { distancia: number; saida: boolean; bytes: number[] } | null {
  if (p.estado !== 'operando' || !p.sensor) return null;
  const saida = DISTANCIA_MM <= p.sensor.pontoMm;
  const v = (DISTANCIA_MM << 1) | (saida ? 1 : 0);
  return { distancia: DISTANCIA_MM, saida, bytes: [v >> 8, v & 0xff] };
}

/** 4–20 mA: current for a value in the configured range, mA. */
export const corrente = (valor: number, min: number, max: number) =>
  4 + (16 * (valor - min)) / (max - min);
/** And back. */
export const valorDaCorrente = (mA: number, min: number, max: number) =>
  min + ((mA - 4) * (max - min)) / 16;
