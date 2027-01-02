/**
 * Lesson 47.3: the same hello.c built by three compilers, with and without
 * -static, and what `file`, `readelf` and running it say on three machines.
 * The outputs follow GNU file 5.x and binutils readelf; ELF machine numbers
 * are from the ELF specification (EM_X86_64 = 62, EM_AARCH64 = 183).
 */
import type { TermLine } from '../embarcados/SerialTerminal';
import { err, mainCommand, out } from './shell';

export type Compilador = 'gcc' | 'aarch64-linux-gnu-gcc' | 'aarch64-buildroot-linux-musl-gcc';
export type Maquina = 'pc' | 'placa-debian' | 'placa-buildroot';

export const COMPILADORES: { id: Compilador; nome: string }[] = [
  { id: 'gcc', nome: 'gcc (o do computador)' },
  { id: 'aarch64-linux-gnu-gcc', nome: 'aarch64-linux-gnu-gcc (cruzado, glibc)' },
  {
    id: 'aarch64-buildroot-linux-musl-gcc',
    nome: 'aarch64-buildroot-linux-musl-gcc (do Buildroot, musl)',
  },
];

export const MAQUINAS: { id: Maquina; nome: string }[] = [
  { id: 'pc', nome: 'Computador (x86-64, glibc)' },
  { id: 'placa-debian', nome: 'Placa com Debian (ARM 64 bits, glibc)' },
  { id: 'placa-buildroot', nome: 'Placa com Buildroot (ARM 64 bits, musl)' },
];

interface Alvo {
  arch: 'x86-64' | 'aarch64';
  libc: 'glibc' | 'musl';
}

const ALVO: Record<Compilador, Alvo> = {
  gcc: { arch: 'x86-64', libc: 'glibc' },
  'aarch64-linux-gnu-gcc': { arch: 'aarch64', libc: 'glibc' },
  'aarch64-buildroot-linux-musl-gcc': { arch: 'aarch64', libc: 'musl' },
};

const MAQ: Record<Maquina, Alvo & { shell: 'bash' | 'sh' }> = {
  pc: { arch: 'x86-64', libc: 'glibc', shell: 'bash' },
  'placa-debian': { arch: 'aarch64', libc: 'glibc', shell: 'bash' },
  'placa-buildroot': { arch: 'aarch64', libc: 'musl', shell: 'sh' },
};

/** Dynamic loader path that the binary asks for. */
export function interpretador(c: Compilador): string {
  const a = ALVO[c];
  if (a.arch === 'x86-64') return '/lib64/ld-linux-x86-64.so.2';
  return a.libc === 'glibc' ? '/lib/ld-linux-aarch64.so.1' : '/lib/ld-musl-aarch64.so.1';
}

/** ELF e_machine number. */
export const maquinaElf = (c: Compilador) => (ALVO[c].arch === 'x86-64' ? 62 : 183);

export function file(c: Compilador, estatico: boolean): string {
  const a = ALVO[c];
  const arch = a.arch === 'x86-64' ? 'x86-64' : 'ARM aarch64';
  const tipo = estatico || a.libc === 'musl' ? 'executable' : 'pie executable';
  const link = estatico
    ? 'statically linked'
    : `dynamically linked, interpreter ${interpretador(c)}`;
  const gnu =
    a.libc === 'glibc' ? `, for GNU/Linux ${a.arch === 'x86-64' ? '3.2.0' : '3.7.0'}` : '';
  const ver = estatico && a.libc === 'glibc' ? 'GNU/Linux' : 'SYSV';
  return `hello: ELF 64-bit LSB ${tipo}, ${arch}, version 1 (${ver}), ${link}${gnu}, not stripped`;
}

export function readelfHeader(c: Compilador, estatico: boolean): string[] {
  const a = ALVO[c];
  const pie = !estatico && a.libc === 'glibc';
  return [
    'ELF Header:',
    '  Magic:   7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00',
    '  Class:                             ELF64',
    "  Data:                              2's complement, little endian",
    `  Type:                              ${pie ? 'DYN (Position-Independent Executable file)' : 'EXEC (Executable file)'}`,
    `  Machine:                           ${a.arch === 'x86-64' ? 'Advanced Micro Devices X86-64' : 'AArch64'}`,
    `  Entry point address:               ${pie ? (a.arch === 'x86-64' ? '0x1060' : '0x640') : a.arch === 'x86-64' ? '0x401650' : '0x400540'}`,
  ];
}

export function needed(c: Compilador, estatico: boolean): string[] {
  if (estatico) return [];
  const lib = ALVO[c].libc === 'glibc' ? 'libc.so.6' : 'libc.so';
  return [` 0x0000000000000001 (NEEDED)             Shared library: [${lib}]`];
}

export type Execucao = 'roda' | 'arquitetura' | 'sem-interpretador';

/** What happens when the binary runs on the machine. */
export function executar(c: Compilador, estatico: boolean, m: Maquina): Execucao {
  const a = ALVO[c];
  const alvo = MAQ[m];
  if (a.arch !== alvo.arch) return 'arquitetura';
  if (!estatico && a.libc !== alvo.libc) return 'sem-interpretador';
  return 'roda';
}

export function saidaExecucao(c: Compilador, estatico: boolean, m: Maquina): TermLine[] {
  const shell = MAQ[m].shell;
  switch (executar(c, estatico, m)) {
    case 'roda':
      return out('Ola da placa!');
    case 'arquitetura':
      return shell === 'bash'
        ? err('bash: ./hello: cannot execute binary file: Exec format error')
        : err(
            './hello: line 1: ELF\u00b7\u00b7\u00b7: not found',
            './hello: line 2: syntax error: unexpected "("',
          );
    case 'sem-interpretador':
      return shell === 'bash'
        ? err('bash: ./hello: No such file or directory')
        : err('-sh: ./hello: not found');
  }
}

export const EXPLICA: Record<Execucao, string> = {
  roda: 'Arquitetura e biblioteca C batem com as da máquina: o programa roda.',
  arquitetura:
    'O processador não entende as instruções: o binário é de outra arquitetura. No BusyBox, o shell ainda tenta ler o binário como se fosse um script, e as mensagens saem sem sentido.',
  'sem-interpretador':
    'A arquitetura está certa, mas o binário pede um carregador dinâmico (o "interpretador") que não existe nesta placa. O arquivo existe; o que falta é a biblioteca C que ele espera. Compile com a toolchain da imagem, ou com -static.',
};

/** The scripted shell of the widget. */
export function comando(line: string, c: Compilador, estatico: boolean, m: Maquina): TermLine[] {
  const w = mainCommand(line);
  const shell = MAQ[m].shell;
  const [cmd, ...args] = w;
  if (!cmd) return [];
  if (cmd === 'file' && args[0] === 'hello') return out(file(c, estatico));
  if (cmd === 'readelf' && args.includes('-h')) return out(...readelfHeader(c, estatico));
  if (cmd === 'readelf' && args.includes('-d')) {
    const n = needed(c, estatico);
    return n.length ? out(...n) : out('', 'There is no dynamic section in this file.');
  }
  if (cmd === './hello') return saidaExecucao(c, estatico, m);
  if (cmd === 'uname' && args[0] === '-m')
    return out(MAQ[m].arch === 'x86-64' ? 'x86_64' : 'aarch64');
  if (cmd === 'ls' && args.join(' ') === '/lib')
    return out(
      m === 'pc'
        ? '(no computador, o carregador fica em /lib64/ld-linux-x86-64.so.2)'
        : m === 'placa-debian'
          ? 'aarch64-linux-gnu  ld-linux-aarch64.so.1  libc.so.6  modules  systemd'
          : 'ld-musl-aarch64.so.1  libc.so  modules',
    );
  if (cmd === 'help' || cmd === 'ajuda')
    return out(
      'Experimente: file hello, readelf -h hello, readelf -d hello, ./hello, uname -m, ls /lib',
    );
  return shell === 'bash' ? err(`bash: ${cmd}: command not found`) : err(`-sh: ${cmd}: not found`);
}
