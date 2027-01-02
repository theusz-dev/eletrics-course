/**
 * Lesson 52.4: the 4 MB image read from the external SPI flash (U2) of the
 * module's board, as 64 blocks of 64 KB. Each block is generated from its
 * region (deterministic), so the entropy bars, the hex dump and the strings
 * the widget shows are computed, not typed. Pure, tested in m52.test.ts.
 */

export const TAMANHO_FLASH = 4 * 1024 * 1024;
export const BLOCO = 64 * 1024;
export const N_BLOCOS = TAMANHO_FLASH / BLOCO;
/** Bytes generated per block to compute entropy and show the dump. */
export const AMOSTRA = 8192;

export type Regiao = 'tabela' | 'config' | 'firmware' | 'registros' | 'compactado' | 'vazio';

export const REGIOES: { id: Regiao; texto: string }[] = [
  { id: 'tabela', texto: 'Tabela de partições' },
  { id: 'config', texto: 'Configuração em texto' },
  { id: 'firmware', texto: 'Imagem de firmware (código)' },
  { id: 'registros', texto: 'Registros de eventos (dados com estrutura)' },
  { id: 'compactado', texto: 'Dados compactados ou cifrados' },
  { id: 'vazio', texto: 'Apagado (0xFF)' },
];

export interface Particao {
  nome: string;
  inicio: number;
  tamanho: number;
  regiao: Regiao;
}

/** What is really in the image. Block 0 holds the table and the config. */
export const PARTICOES: Particao[] = [
  { nome: 'tabela', inicio: 0x000000, tamanho: 0x1000, regiao: 'tabela' },
  { nome: 'config', inicio: 0x001000, tamanho: 0x1000, regiao: 'config' },
  { nome: 'ota', inicio: 0x010000, tamanho: 0x040000, regiao: 'firmware' },
  { nome: 'eventos', inicio: 0x050000, tamanho: 0x0b0000, regiao: 'registros' },
  { nome: 'idiomas', inicio: 0x100000, tamanho: 0x080000, regiao: 'compactado' },
];

/** Region of each 64 KB block (block 0 is table + config + erased rest). */
export function regiaoDoBloco(b: number): Regiao {
  if (b === 0) return 'tabela';
  const addr = b * BLOCO;
  const p = PARTICOES.find((x) => addr >= x.inicio && addr < x.inicio + x.tamanho);
  return p ? p.regiao : 'vazio';
}

/** Small deterministic PRNG (mulberry32). */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const u32le = (v: number) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];

const CONFIG_TXT =
  'id=7\nnome=estufa-norte\nbaud485=19200\nzona1=irrigacao\nzona2=ventilador\nzona3=nebulizador\nzona4=reserva\nintervalo=600\nmodo=auto\n';

/** Thumb-2 code looks like this: many 16-bit words with a few common top bytes. */
const OPCODES = [
  0xb5, 0x10, 0x46, 0x68, 0x60, 0x4b, 0xf0, 0x00, 0xbd, 0x2b, 0xd1, 0x20, 0xf8, 0x4a, 0x1c, 0xe7,
  0x30, 0x70, 0x78, 0x42, 0x80, 0x88, 0x23, 0x01, 0xf7, 0xff, 0x9a, 0x21, 0x03, 0xd0, 0x2d, 0xe9,
];
const FW_STRINGS = ['CTRL-4 v1.4', 'ERRO comando desconhecido', 'flash EF4016 ok', 'OK', 'STATUS'];

/** The sample bytes of block `b` (its first AMOSTRA bytes). */
export function amostra(b: number): number[] {
  const r = regiaoDoBloco(b);
  const rand = prng(0x52000 + b);
  const out: number[] = [];
  switch (r) {
    case 'tabela': {
      // "PTBL", version, count, then 16-byte entries: name (8), start, size.
      out.push(...ascii('PTBL'), 1, 0, PARTICOES.length, 0);
      for (const p of PARTICOES) {
        out.push(...ascii(p.nome.padEnd(8, '\0')), ...u32le(p.inicio), ...u32le(p.tamanho));
      }
      while (out.length < 0x1000) out.push(0xff);
      out.push(...ascii(CONFIG_TXT));
      break;
    }
    case 'firmware': {
      if (b === PARTICOES[2]!.inicio / BLOCO) {
        // Update header: magic "CT4F", version 1.4, size, then the vector table.
        out.push(...ascii('CT4F'), 1, 4, 0, 0, ...u32le(0x3a40), ...u32le(0x9e3779b9));
        out.push(...u32le(0x20010000), ...u32le(0x080001ed), ...u32le(0x0800023d));
      }
      let k = 0;
      while (out.length < AMOSTRA) {
        if (rand() < 0.004) {
          out.push(...ascii(FW_STRINGS[k++ % FW_STRINGS.length]!), 0);
          continue;
        }
        const x = rand();
        out.push(
          x < 0.62 ? OPCODES[Math.floor(rand() * OPCODES.length)]! : Math.floor(rand() * 256),
        );
      }
      break;
    }
    case 'registros': {
      // 16-byte records: timestamp (grows), zone, event, value, padding.
      let ts = 1_790_000_000 + b * 3600;
      while (out.length < AMOSTRA) {
        ts += 600;
        const zona = 1 + Math.floor(rand() * 4);
        const ev = Math.floor(rand() * 3);
        const v = Math.floor(rand() * 100);
        out.push(0xa5, 0x5a, ...u32le(ts), zona, ev, v, 0, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff);
      }
      break;
    }
    case 'compactado': {
      if (b === PARTICOES[4]!.inicio / BLOCO) out.push(0x1f, 0x8b, 0x08, 0x00);
      while (out.length < AMOSTRA) out.push(Math.floor(rand() * 256));
      break;
    }
    case 'config':
    case 'vazio':
      break;
  }
  while (out.length < AMOSTRA) out.push(0xff);
  return out.slice(0, AMOSTRA);
}

/** Shannon entropy in bits per byte (0 to 8). */
export function entropia(bytes: readonly number[]): number {
  if (bytes.length === 0) return 0;
  const count = new Array<number>(256).fill(0);
  for (const b of bytes) count[b]!++;
  let h = 0;
  for (const c of count) {
    if (!c) continue;
    const p = c / bytes.length;
    h -= p * Math.log2(p);
  }
  return h;
}

/** Printable runs of at least `min` characters, as the `strings` tool finds them. */
export function strings(bytes: readonly number[], min = 4): { offset: number; texto: string }[] {
  const out: { offset: number; texto: string }[] = [];
  let start = -1;
  let cur = '';
  bytes.forEach((b, i) => {
    const ok = (b >= 32 && b < 127) || b === 10;
    if (ok) {
      if (start < 0) start = i;
      cur += b === 10 ? '\n' : String.fromCharCode(b);
    }
    if (!ok || i === bytes.length - 1) {
      for (const part of cur.split('\n')) {
        if (part.length >= min) out.push({ offset: start + cur.indexOf(part), texto: part });
      }
      start = -1;
      cur = '';
    }
  });
  return out;
}

/** `xxd`-style lines: address, 16 bytes in hex and the ASCII column. */
export function hexdump(bytes: readonly number[], base: number, lines = 4): string[] {
  const out: string[] = [];
  for (let l = 0; l < lines; l++) {
    const row = bytes.slice(l * 16, l * 16 + 16);
    const hex = row.map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const txt = row.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    out.push(`${(base + l * 16).toString(16).padStart(6, '0')}  ${hex}  ${txt}`);
  }
  return out;
}

/** Cached entropy of each block. */
let cache: number[] | undefined;
export function entropias(): number[] {
  cache ??= Array.from({ length: N_BLOCOS }, (_, b) => entropia(amostra(b)));
  return cache;
}

/** JEDEC ID answer of the chip to command 0x9F. */
export const JEDEC = { fabricante: 0xef, tipo: 0x40, capacidade: 0x16 };

/** Capacity in bytes from the JEDEC capacity byte (2^n). */
export const capacidadeJedec = (n: number) => 2 ** n;

/** Regions the student must label, with the blocks that show each one. */
export const PERGUNTAS_FLASH: { bloco: number; certo: Regiao }[] = [
  { bloco: 0, certo: 'tabela' },
  { bloco: 1, certo: 'firmware' },
  { bloco: 5, certo: 'registros' },
  { bloco: 16, certo: 'compactado' },
  { bloco: 40, certo: 'vazio' },
];
