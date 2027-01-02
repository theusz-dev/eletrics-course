/**
 * Lesson 49.4: a Zephyr shell on the serial console of a field sensor, with
 * the sensor API, logging and the settings subsystem. Outputs follow the
 * Zephyr shell commands, shortened to fit a phone screen.
 */
import type { TermLine } from '../embarcados/SerialTerminal';

export interface Estado {
  /** Sensor wired and answering on I2C. */
  sensorLigado: boolean;
  /** Seconds between readings, kept by the settings subsystem (flash). */
  intervaloFlash: number;
  /** Value in RAM (what the firmware uses now). */
  intervalo: number;
  logNivel: 'err' | 'wrn' | 'inf' | 'dbg';
  leituras: number;
  boots: number;
}

export const SENSOR = 'sht4x@44';

export function inicial(sensorLigado = true): Estado {
  return {
    sensorLigado,
    intervaloFlash: 900,
    intervalo: 900,
    logNivel: 'inf',
    leituras: 0,
    boots: 1,
  };
}

const out = (text: string): TermLine => ({ kind: 'out', text });
const err = (text: string): TermLine => ({ kind: 'err', text });
const sys = (text: string): TermLine => ({ kind: 'sys', text });

/** Temperature and humidity for reading n, in the sensor_value style. */
export function leitura(n: number): { temp: number; umid: number } {
  const temp = 24.5 + ((n * 37) % 13) / 10;
  const umid = 61.2 + ((n * 53) % 17) / 10;
  return { temp: Math.round(temp * 100) / 100, umid: Math.round(umid * 100) / 100 };
}

/** struct sensor_value: integer part and millionths. */
export function sensorValue(x: number): { val1: number; val2: number } {
  const val1 = Math.trunc(x);
  return { val1, val2: Math.round((x - val1) * 1e6) };
}

export function bootLines(e: Estado): TermLine[] {
  const l: TermLine[] = [sys('*** Booting Zephyr OS build v4.5.0 ***')];
  if (!e.sensorLigado) l.push(err('[00:00:00.012,000] <err> SHT4X: Failed to read serial number'));
  l.push(out(`[00:00:00.015,000] <inf> app: intervalo lido das configuracoes: ${e.intervalo} s`));
  return l;
}

export const AJUDA = [
  'Comandos disponiveis:',
  '  device   kernel   log   sensor   settings   app',
  'Experimente: device list | sensor get sht4x@44 | kernel threads',
  '             app intervalo 300 | settings read app/intervalo | kernel reboot',
];

export function executar(e: Estado, linha: string): { estado: Estado; linhas: TermLine[] } {
  const p = linha.trim().split(/\s+/).filter(Boolean);
  const [a, b, c] = p;
  const s = { ...e };
  if (!a) return { estado: s, linhas: [] };

  if (a === 'help' || a === 'ajuda') return { estado: s, linhas: AJUDA.map(out) };

  if (a === 'device' && b === 'list') {
    return {
      estado: s,
      linhas: [
        'devices:',
        '- clock@40000000 (READY)',
        '- gpio@50000000 (READY)',
        '- uart@40002000 (READY)',
        '- i2c@40003000 (READY)',
        `- ${SENSOR} (${s.sensorLigado ? 'READY' : 'DISABLED'})`,
        '- flash-controller@4001e000 (READY)',
      ].map(out),
    };
  }

  if (a === 'sensor' && b === 'get') {
    if (c !== SENSOR) return { estado: s, linhas: [err(`Device unknown (${c ?? ''})`)] };
    if (!s.sensorLigado) return { estado: s, linhas: [err(`Device ${SENSOR} is not ready`)] };
    s.leituras++;
    const { temp, umid } = leitura(s.leituras);
    const f = (x: number) => x.toFixed(6);
    return {
      estado: s,
      linhas: [
        out(`channel type=13(ambient_temp) value=${f(temp)}`),
        out(`channel type=16(humidity) value=${f(umid)}`),
      ],
    };
  }

  if (a === 'kernel' && b === 'threads') {
    return {
      estado: s,
      linhas: [
        'Threads:',
        ' radio         prio 7   pending   pilha 1024 usada 612',
        ' medicao       prio 5   pending   pilha  768 usada 404',
        ' shell_uart    prio 14  queued    pilha 2048 usada 1130',
        ' sysworkq      prio -1  pending   pilha 1024 usada 280',
        ' idle          prio 15  ready     pilha  320 usada 64',
      ].map(out),
    };
  }

  if (a === 'kernel' && b === 'reboot') {
    s.boots++;
    s.intervalo = s.intervaloFlash;
    s.leituras = 0;
    s.logNivel = 'inf';
    return { estado: s, linhas: [sys('(reinicio)'), ...bootLines(s)] };
  }

  if (a === 'log' && b === 'enable' && c && ['err', 'wrn', 'inf', 'dbg'].includes(c)) {
    s.logNivel = c as Estado['logNivel'];
    const linhas = [out(`nivel de log do modulo app: ${c}`)];
    if (c === 'dbg')
      linhas.push(out('[00:01:12.430,000] <dbg> app: medicao: i2c ok, 2 bytes de CRC conferidos'));
    return { estado: s, linhas };
  }

  if (a === 'app' && b === 'intervalo') {
    if (c === undefined) return { estado: s, linhas: [out(`intervalo: ${s.intervalo} s`)] };
    const v = Number(c);
    if (!/^\d+$/.test(c) || v < 60 || v > 86400)
      return { estado: s, linhas: [err('valor invalido: use 60 a 86400 segundos')] };
    s.intervalo = v;
    s.intervaloFlash = v;
    return {
      estado: s,
      linhas: [out(`intervalo = ${v} s (gravado com settings_save_one)`)],
    };
  }

  if (a === 'settings' && b === 'read') {
    if (c !== 'app/intervalo') return { estado: s, linhas: [err('Failed to read setting')] };
    const v = s.intervaloFlash;
    const bytes = [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >> 24) & 0xff]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join(' ');
    return { estado: s, linhas: [out(`${bytes}   (uint32_t, little endian = ${v})`)] };
  }

  return {
    estado: s,
    linhas: [err(`${a}: command not found`), out('Digite help para ver os comandos.')],
  };
}
