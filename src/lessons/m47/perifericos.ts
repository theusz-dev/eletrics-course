/**
 * Lesson 47.7: a shell on the gateway board, logged in as the user "sensor",
 * with libgpiod 2 tools, i2c-tools and spidev. The TMP102 at 0x48 reads
 * 25,0625 °C: register 0x00 holds 0x1910 (12 bits, left-justified, MSB
 * first on the wire); an SMBus word read returns the low byte first, so
 * `i2cget ... w` prints 0x1019. The RTC at 0x68 has a kernel driver bound
 * (UU in i2cdetect), so i2cget refuses it.
 */
import type { TermLine } from '../embarcados/SerialTerminal';
import { err, isSudo, mainCommand, out, sys } from './shell';

export interface Estado {
  grupos: string[];
  /** Groups added with usermod, active only after logging in again. */
  pendentes: string[];
  led: boolean;
  botao: boolean;
}

export const INICIAL: Estado = { grupos: ['sensor'], pendentes: [], led: false, botao: false };

/** Register 0x00 of the sensor, as the chip sends it (MSB first). */
export const TEMP_REG = 0x1910;

/** 12-bit left-justified two's complement → °C. */
export function tmp102Celsius(reg16: number): number {
  const raw = (reg16 >> 4) & 0xfff;
  const signed = raw & 0x800 ? raw - 0x1000 : raw;
  return signed * 0.0625;
}

/** Swaps the two bytes (what an SMBus word read does to a MSB-first chip). */
export const trocaBytes = (w: number) => ((w & 0xff) << 8) | ((w >> 8) & 0xff);

const hex4 = (n: number) => `0x${n.toString(16).padStart(4, '0')}`;

const temGrupo = (s: Estado, g: string) => s.grupos.includes(g);

const GRADE = [
  '     0  1  2  3  4  5  6  7  8  9  a  b  c  d  e  f',
  '00:                         -- -- -- -- -- -- -- --',
  '10: -- -- -- -- -- -- -- -- -- -- -- -- -- -- -- --',
  '20: -- -- -- -- -- -- -- -- -- -- -- -- -- -- -- --',
  '30: -- -- -- -- -- -- -- -- -- -- -- -- -- -- -- --',
  '40: -- -- -- -- -- -- -- -- 48 -- -- -- -- -- -- --',
  '50: -- -- -- -- -- -- -- -- -- -- -- -- -- -- -- --',
  '60: -- -- -- -- -- -- -- -- UU -- -- -- -- -- -- --',
  '70: -- -- -- -- -- -- -- --',
];

const SEM_I2C = err(
  "Error: Could not open file `/dev/i2c-1' or `/dev/i2c/1': Permission denied",
  'Run as root?',
);
const SEM_GPIO = err('gpioset: unable to open chip gpiochip0: Permission denied');

/** Parses 0x48, 48 or 72 the way i2c-tools does (hex with 0x, else decimal). */
const num = (s: string | undefined) => (s === undefined ? NaN : Number(s));

export function comando(line: string, s: Estado): { linhas: TermLine[]; estado: Estado } {
  const w = mainCommand(line);
  const root = isSudo(line);
  const [cmd, ...a] = w;
  const r = (linhas: TermLine[], estado = s) => ({ linhas, estado });
  if (!cmd) return r([]);

  switch (cmd) {
    case 'id':
      return r(
        out(
          `uid=1000(sensor) gid=1000(sensor) groups=${s.grupos
            .map(
              (g) =>
                ({ sensor: '1000(sensor)', i2c: '27(i2c)', gpio: '28(gpio)', spi: '29(spi)' })[g] ??
                g,
            )
            .join(',')}`,
        ),
      );
    case 'ls': {
      const alvo = a.filter((x) => !x.startsWith('-')).join(' ');
      if (alvo.startsWith('/dev/i2c'))
        return r(out('crw-rw---- 1 root i2c 89, 1 Jan  1 00:00 /dev/i2c-1'));
      if (alvo.startsWith('/dev/gpiochip'))
        return r(out('crw-rw---- 1 root gpio 254, 0 Jan  1 00:00 /dev/gpiochip0'));
      if (alvo.startsWith('/dev/spidev'))
        return r(out('crw-rw---- 1 root spi 153, 0 Jan  1 00:00 /dev/spidev0.0'));
      return r(out('Experimente: ls -l /dev/i2c-1, ls -l /dev/gpiochip0, ls -l /dev/spidev0.0'));
    }
    case 'usermod': {
      if (!root)
        return r(
          err('usermod: Permission denied.', 'usermod: cannot lock /etc/passwd; try again later.'),
        );
      const i = a.indexOf('-aG');
      const gs = (i >= 0 ? (a[i + 1] ?? '') : '')
        .split(',')
        .filter((g) => ['i2c', 'gpio', 'spi'].includes(g));
      if (!gs.length) return r(err('Use: sudo usermod -aG i2c,gpio,spi sensor'));
      return r(
        sys(
          '(grupos gravados; valem no próximo login: digite su - sensor ou saia e entre de novo)',
        ),
        {
          ...s,
          pendentes: [...new Set([...s.pendentes, ...gs])],
        },
      );
    }
    case 'su':
    case 'newgrp':
    case 'login':
      return r(sys('(nova sessão do usuário sensor)'), {
        ...s,
        grupos: [...new Set([...s.grupos, ...s.pendentes])],
        pendentes: [],
      });
    case 'i2cdetect': {
      if (a.includes('-l'))
        return r(
          out(
            'i2c-0\ti2c       \t1c2ac00.i2c                     \tI2C adapter',
            'i2c-1\ti2c       \t1c2b000.i2c                     \tI2C adapter',
          ),
        );
      if (!root && !temGrupo(s, 'i2c')) return r(SEM_I2C);
      const bus = a.filter((x) => !x.startsWith('-'))[0];
      if (bus !== '1') return r(err(`Use o barramento 1: i2cdetect -y 1`));
      return r(out(...GRADE));
    }
    case 'i2cget': {
      if (!root && !temGrupo(s, 'i2c')) return r(SEM_I2C);
      const p = a.filter((x) => !x.startsWith('-'));
      const [bus, chip, reg, modo] = [p[0], num(p[1]), num(p[2] ?? '0'), p[3] ?? 'b'];
      if (bus !== '1')
        return r(
          err(
            'Error: Could not open file `/dev/i2c-' + (bus ?? '?') + "': No such file or directory",
          ),
        );
      if (chip === 0x68)
        return r(err('Error: Could not set address to 0x68: Device or resource busy'));
      if (chip !== 0x48) return r(err('Error: Read failed'));
      const valor = reg === 0 ? TEMP_REG : reg === 1 ? 0x60a0 : 0x0000;
      if (modo === 'w') return r(out(hex4(trocaBytes(valor))));
      return r(out(`0x${((valor >> 8) & 0xff).toString(16).padStart(2, '0')}`));
    }
    case 'gpiodetect':
      return r(out('gpiochip0 [gpio-placa] (64 lines)'));
    case 'gpioinfo':
      return r(
        out(
          'gpiochip0 - 64 lines:',
          '\tline  17:\t"LED_STATUS"\toutput',
          '\tline  22:\t"RS485_DE"\toutput consumer="serial"',
          '\tline  27:\t"BOTAO"\tinput active-low',
          '\t(... as outras linhas sem nome foram omitidas)',
        ),
      );
    case 'gpioset': {
      if (!root && !temGrupo(s, 'gpio')) return r(SEM_GPIO);
      const arg = a.find((x) => x.includes('='));
      const [linha, v] = (arg ?? '').split('=');
      if (!arg || !['17', 'LED_STATUS'].includes(linha!))
        return r(err('Use a linha 17 (LED_STATUS): gpioset -c gpiochip0 17=1'));
      const led = v === '1' || v === 'active' || v === 'on';
      return r(
        sys(`(LED ${led ? 'aceso' : 'apagado'}; o gpioset segura a linha até você apertar Ctrl+C)`),
        { ...s, led },
      );
    }
    case 'gpioget': {
      if (!root && !temGrupo(s, 'gpio'))
        return r(err('gpioget: unable to open chip gpiochip0: Permission denied'));
      const linha = a.find((x) => !x.startsWith('-') && x !== 'gpiochip0');
      if (!linha || !['27', 'BOTAO'].includes(linha))
        return r(err('Use a linha 27 (BOTAO): gpioget -c gpiochip0 27'));
      return r(out(`"${linha}"=${s.botao ? 'active' : 'inactive'}`));
    }
    case 'help':
    case 'ajuda':
      return r(
        out(
          'Comandos deste terminal: id, ls -l /dev/i2c-1, i2cdetect -y 1, i2cget -y 1 0x48 0x00 w,',
          'gpiodetect, gpioinfo, gpioset -c gpiochip0 17=1, gpioget -c gpiochip0 27,',
          'sudo usermod -aG i2c,gpio sensor, su - sensor',
        ),
      );
    default:
      return r(err(`-bash: ${cmd}: command not found`));
  }
}
