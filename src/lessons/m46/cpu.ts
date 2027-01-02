/**
 * A small Thumb-2 subset for module 46: an assembler for the instructions the
 * lessons use and a CPU that runs them one at a time, with registers, NZCV
 * flags, a byte memory with flash and RAM regions, and an approximate cycle
 * count (a Cortex-M4 with zero-wait-state memory). Pure, tested in cpu.test.ts.
 */

export type Cond =
  'eq' | 'ne' | 'hs' | 'lo' | 'mi' | 'pl' | 'hi' | 'ls' | 'ge' | 'lt' | 'gt' | 'le';
const CONDS: readonly Cond[] = [
  'eq',
  'ne',
  'hs',
  'lo',
  'mi',
  'pl',
  'hi',
  'ls',
  'ge',
  'lt',
  'gt',
  'le',
];
const COND_ALIAS: Record<string, Cond> = { cs: 'hs', cc: 'lo' };

export type Operand =
  | { k: 'reg'; r: number }
  | { k: 'imm'; v: number }
  | { k: 'label'; name: string }
  | { k: 'mem'; base: number; off: number; index?: number; shift?: number; wb?: boolean }
  | { k: 'list'; regs: number[] }
  | { k: 'lit'; v: number | string };

export interface Instr {
  line: number;
  text: string;
  op: string;
  cond?: Cond;
  s: boolean;
  args: Operand[];
  addr: number;
  size: 2 | 4;
}

export interface Program {
  instrs: Instr[];
  labels: Record<string, number>;
  errors: { line: number; message: string }[];
  base: number;
}

export const REG_NAMES = [
  'r0',
  'r1',
  'r2',
  'r3',
  'r4',
  'r5',
  'r6',
  'r7',
  'r8',
  'r9',
  'r10',
  'r11',
  'r12',
  'sp',
  'lr',
  'pc',
] as const;

function parseReg(t: string): number | null {
  const s = t.trim().toLowerCase();
  const alias: Record<string, number> = { sp: 13, lr: 14, pc: 15, fp: 11, ip: 12 };
  if (s in alias) return alias[s]!;
  const m = /^r(\d{1,2})$/.exec(s);
  if (m) {
    const n = Number(m[1]);
    return n <= 15 ? n : null;
  }
  return null;
}

function parseNum(t: string): number | null {
  const s = t.trim().toLowerCase().replace(/^#/, '');
  if (/^-?0x[0-9a-f]+$/.test(s)) return Number.parseInt(s, 16);
  if (/^-?\d+$/.test(s)) return Number.parseInt(s, 10);
  return null;
}

function splitArgs(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '[' || ch === '{') depth++;
    if (ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function parseOperand(t: string): Operand | string {
  const s = t.trim();
  if (s.startsWith('{')) {
    const regs: number[] = [];
    for (const part of s.slice(1, -1).split(',')) {
      const p = part.trim();
      const range = p.split('-');
      if (range.length === 2) {
        const a = parseReg(range[0]!);
        const b = parseReg(range[1]!);
        if (a === null || b === null) return `lista de registradores inválida: ${p}`;
        for (let r = a; r <= b; r++) regs.push(r);
      } else {
        const r = parseReg(p);
        if (r === null) return `registrador desconhecido: ${p}`;
        regs.push(r);
      }
    }
    return { k: 'list', regs: [...new Set(regs)].sort((a, b) => a - b) };
  }
  if (s.startsWith('[')) {
    const wb = s.endsWith('!');
    const inner = splitArgs(s.slice(1, wb ? -2 : -1));
    const base = parseReg(inner[0] ?? '');
    if (base === null) return `endereço inválido: ${s}`;
    if (inner.length === 1) return { k: 'mem', base, off: 0 };
    const idx = parseReg(inner[1]!);
    if (idx !== null) {
      const sh = /^lsl\s*#(\d)$/i.exec(inner[2]?.trim() ?? '');
      return { k: 'mem', base, off: 0, index: idx, shift: sh ? Number(sh[1]) : 0 };
    }
    const off = parseNum(inner[1]!);
    if (off === null) return `deslocamento inválido: ${inner[1]}`;
    return { k: 'mem', base, off, wb };
  }
  if (s.startsWith('=')) {
    const n = parseNum(s.slice(1));
    return { k: 'lit', v: n ?? s.slice(1).trim() };
  }
  if (s.startsWith('#')) {
    const n = parseNum(s);
    if (n === null) return `número inválido: ${s}`;
    return { k: 'imm', v: n };
  }
  const r = parseReg(s);
  if (r !== null) return { k: 'reg', r };
  if (/^[A-Za-z_.][\w.]*$/.test(s)) return { k: 'label', name: s };
  return `operando não reconhecido: ${s}`;
}

/** Mnemonics and their shape. */
const OPS = new Set([
  'mov',
  'mvn',
  'add',
  'sub',
  'rsb',
  'mul',
  'mla',
  'sdiv',
  'udiv',
  'and',
  'orr',
  'eor',
  'bic',
  'lsl',
  'lsr',
  'asr',
  'cmp',
  'cmn',
  'tst',
  'b',
  'bl',
  'bx',
  'cbz',
  'cbnz',
  'ldr',
  'ldrb',
  'ldrh',
  'ldrsh',
  'str',
  'strb',
  'strh',
  'push',
  'pop',
  'nop',
  'cpsid',
  'cpsie',
  'wfi',
  'bkpt',
  'dsb',
  'dmb',
  'isb',
  'smlabb',
  'smlad',
  'ssat',
  'uxth',
  'sxth',
]);

function splitMnemonic(m: string): { op: string; s: boolean; cond?: Cond } | null {
  const t = m.toLowerCase().replace(/\.(w|n)$/, '');
  if (OPS.has(t)) return { op: t, s: false };
  // op + s, op + cond, op + s + cond
  for (const op of OPS) {
    if (!t.startsWith(op)) continue;
    let rest = t.slice(op.length);
    let s = false;
    if (rest.startsWith('s') && !['b', 'bl', 'bx'].includes(op)) {
      const maybeCond = rest.slice(1);
      if (maybeCond === '' || CONDS.includes(maybeCond as Cond) || maybeCond in COND_ALIAS) {
        s = true;
        rest = maybeCond;
      }
    }
    if (rest === '') return { op, s };
    const c = (COND_ALIAS[rest] ?? rest) as Cond;
    if (CONDS.includes(c) && op === 'b') return { op, s, cond: c };
  }
  return null;
}

const isLow = (o: Operand | undefined) => !o || o.k !== 'reg' || o.r < 8;

function sizeOf(op: string, s: boolean, args: Operand[]): 2 | 4 {
  if (['bl', 'sdiv', 'udiv', 'mla', 'smlabb', 'smlad', 'ssat', 'dsb', 'dmb', 'isb'].includes(op))
    return 4;
  if (
    ['b', 'bx', 'cbz', 'cbnz', 'nop', 'cpsid', 'cpsie', 'wfi', 'bkpt', 'uxth', 'sxth'].includes(op)
  )
    return 2;
  if (op === 'push' || op === 'pop') {
    const l = args[0];
    return l && l.k === 'list' && l.regs.every((r) => r < 8 || r === 14 || r === 15) ? 2 : 4;
  }
  if (!args.every(isLow)) return op === 'mov' || op === 'add' || op === 'cmp' ? 2 : 4;
  const imm = args.find((a) => a.k === 'imm');
  if (imm && imm.k === 'imm' && (imm.v < 0 || imm.v > 255)) return 4;
  if (args.some((a) => a.k === 'lit')) return 4;
  const mem = args.find((a) => a.k === 'mem');
  if (mem && mem.k === 'mem' && (mem.off < 0 || mem.off > 124 || mem.base >= 8)) return 4;
  void s;
  return 2;
}

export function assemble(src: string, base = 0x08000100): Program {
  const instrs: Instr[] = [];
  const labels: Record<string, number> = {};
  const errors: Program['errors'] = [];
  let addr = base;
  src.split('\n').forEach((raw, i) => {
    const line = i + 1;
    let t = raw.replace(/(@|\/\/|;).*$/, '').trim();
    if (!t) return;
    const lab = /^([A-Za-z_.][\w.]*):\s*(.*)$/.exec(t);
    if (lab) {
      labels[lab[1]!] = addr;
      t = lab[2]!.trim();
      if (!t) return;
    }
    if (t.startsWith('.')) return; // directives are ignored
    const sp = t.search(/\s/);
    const mnem = sp < 0 ? t : t.slice(0, sp);
    const rest = sp < 0 ? '' : t.slice(sp + 1);
    const m = splitMnemonic(mnem);
    if (!m) {
      errors.push({ line, message: `instrução desconhecida: ${mnem}` });
      return;
    }
    const args: Operand[] = [];
    for (const a of splitArgs(rest)) {
      if ((m.op === 'cpsid' || m.op === 'cpsie') && a.toLowerCase() === 'i') continue;
      if (['dsb', 'dmb', 'isb'].includes(m.op) && a.toLowerCase() === 'sy') continue;
      if (a === '.') {
        args.push({ k: 'imm', v: addr });
        continue;
      }
      const o = parseOperand(a);
      if (typeof o === 'string') {
        errors.push({ line, message: o });
        return;
      }
      args.push(o);
    }
    const size = sizeOf(m.op, m.s, args);
    instrs.push({ line, text: t, op: m.op, cond: m.cond, s: m.s, args, addr, size });
    addr += size;
  });
  for (const ins of instrs)
    for (const a of ins.args)
      if (a.k === 'label' && !(a.name in labels))
        errors.push({ line: ins.line, message: `rótulo não definido: ${a.name}` });
  return { instrs, labels, errors, base };
}

export interface Region {
  name: string;
  start: number;
  size: number;
  writable: boolean;
}

export const DEFAULT_REGIONS: readonly Region[] = [
  { name: 'flash', start: 0x08000000, size: 0x2000, writable: false },
  { name: 'RAM', start: 0x20000000, size: 0x400, writable: true },
];

export interface Flags {
  n: boolean;
  z: boolean;
  c: boolean;
  v: boolean;
}

export interface Cpu {
  prog: Program;
  r: number[];
  f: Flags;
  mem: Map<number, number>;
  regions: readonly Region[];
  symbols: Record<string, number>;
  cycles: number;
  steps: number;
  halted: boolean;
  fault: string | null;
  primask: boolean;
  /** Index of the next instruction. */
  pcIndex: number;
}

export const RETURN_MAGIC = 0xfffffffe;

export interface CpuOptions {
  regions?: readonly Region[];
  symbols?: Record<string, number>;
  /** Initial bytes, address → value. */
  memory?: Record<number, number>;
  regs?: Partial<Record<number, number>>;
  sp?: number;
  entry?: string;
}

export function createCpu(prog: Program, o: CpuOptions = {}): Cpu {
  const r = new Array<number>(16).fill(0);
  const regions = o.regions ?? DEFAULT_REGIONS;
  const ram = regions.find((x) => x.writable)!;
  r[13] = o.sp ?? ram.start + ram.size;
  r[14] = RETURN_MAGIC | 1;
  for (const [k, v] of Object.entries(o.regs ?? {})) r[Number(k)] = (v ?? 0) >>> 0;
  const mem = new Map<number, number>();
  for (const [a, v] of Object.entries(o.memory ?? {})) mem.set(Number(a), v & 0xff);
  const entry = o.entry ? prog.labels[o.entry] : undefined;
  const pcIndex = entry !== undefined ? prog.instrs.findIndex((x) => x.addr === entry) : 0;
  r[15] = prog.instrs[pcIndex]?.addr ?? prog.base;
  return {
    prog,
    r,
    f: { n: false, z: false, c: false, v: false },
    mem,
    regions,
    symbols: { ...(o.symbols ?? {}) },
    cycles: 0,
    steps: 0,
    halted: prog.instrs.length === 0 || prog.errors.length > 0,
    fault: null,
    primask: false,
    pcIndex: Math.max(0, pcIndex),
  };
}

export function cloneCpu(c: Cpu): Cpu {
  return { ...c, r: [...c.r], f: { ...c.f }, mem: new Map(c.mem), symbols: { ...c.symbols } };
}

export interface MemAccess {
  addr: number;
  size: number;
  value: number;
}

export interface StepInfo {
  instr: Instr;
  cycles: number;
  changed: number[];
  flagsChanged: boolean;
  writes: MemAccess[];
  reads: MemAccess[];
  taken: boolean;
  note?: string;
}

class Fault extends Error {}

function region(c: Cpu, addr: number, size: number): Region {
  const rg = c.regions.find((x) => addr >= x.start && addr + size <= x.start + x.size);
  if (!rg)
    throw new Fault(
      `Acesso a 0x${(addr >>> 0).toString(16).toUpperCase().padStart(8, '0')}, fora de qualquer memória: HardFault`,
    );
  return rg;
}

export function readMem(c: Cpu, addr: number, size: number): number {
  region(c, addr, size);
  let v = 0;
  for (let i = size - 1; i >= 0; i--) v = (v << 8) | (c.mem.get(addr + i) ?? 0);
  return v >>> 0;
}

function writeMem(c: Cpu, addr: number, size: number, value: number) {
  const rg = region(c, addr, size);
  if (!rg.writable)
    throw new Fault(
      `Escrita em 0x${(addr >>> 0).toString(16).toUpperCase()}, na ${rg.name}, que é só de leitura: HardFault`,
    );
  for (let i = 0; i < size; i++) c.mem.set(addr + i, (value >>> (8 * i)) & 0xff);
}

function condOk(f: Flags, c?: Cond): boolean {
  switch (c) {
    case undefined:
      return true;
    case 'eq':
      return f.z;
    case 'ne':
      return !f.z;
    case 'hs':
      return f.c;
    case 'lo':
      return !f.c;
    case 'mi':
      return f.n;
    case 'pl':
      return !f.n;
    case 'hi':
      return f.c && !f.z;
    case 'ls':
      return !f.c || f.z;
    case 'ge':
      return f.n === f.v;
    case 'lt':
      return f.n !== f.v;
    case 'gt':
      return !f.z && f.n === f.v;
    case 'le':
      return f.z || f.n !== f.v;
  }
}

const u32 = (x: number) => x >>> 0;
const s32 = (x: number) => x | 0;

function addFlags(a: number, b: number, carryIn: number) {
  const r = a + b + carryIn;
  const res = u32(r);
  return {
    res,
    c: r > 0xffffffff,
    v: (~(a ^ b) & (a ^ res)) >>> 31 === 1,
  };
}

/** Run one instruction. */
export function step(c: Cpu): StepInfo | null {
  if (c.halted) return null;
  const ins = c.prog.instrs[c.pcIndex];
  if (!ins) {
    c.halted = true;
    c.fault = 'O programa acabou sem parar: o processador executaria o que vier depois na flash';
    return null;
  }
  const before = [...c.r];
  const fBefore = { ...c.f };
  const writes: MemAccess[] = [];
  const reads: MemAccess[] = [];
  let cycles = 1;
  let taken = false;
  let next = c.pcIndex + 1;
  let note: string | undefined;
  const A = ins.args;
  const reg = (i: number) => {
    const o = A[i];
    if (!o || o.k !== 'reg') throw new Fault(`${ins.text}: esperava um registrador`);
    return o.r;
  };
  const val = (o: Operand | undefined): number => {
    if (!o) throw new Fault(`${ins.text}: faltou um operando`);
    if (o.k === 'reg') return o.r === 15 ? u32(ins.addr + 4) : c.r[o.r]!;
    if (o.k === 'imm') return u32(o.v);
    if (o.k === 'lit') {
      if (typeof o.v === 'number') return u32(o.v);
      const s = c.symbols[o.v] ?? c.prog.labels[o.v];
      if (s === undefined) throw new Fault(`símbolo desconhecido: ${o.v}`);
      return u32(s);
    }
    throw new Fault(`${ins.text}: operando inválido`);
  };
  const setNZ = (x: number) => {
    c.f.n = x >>> 31 === 1;
    c.f.z = u32(x) === 0;
  };
  const jump = (target: number) => {
    const t = target & ~1;
    if (u32(t) === u32(RETURN_MAGIC)) {
      c.halted = true;
      note = 'A função principal retornou';
      return;
    }
    const idx = c.prog.instrs.findIndex((x) => x.addr === t);
    if (idx < 0) throw new Fault(`Desvio para 0x${u32(t).toString(16)}, onde não há instrução`);
    next = idx;
    taken = true;
  };
  const addrOf = (o: Operand | undefined) => {
    if (!o || o.k !== 'mem') throw new Fault(`${ins.text}: esperava um endereço entre colchetes`);
    return u32(
      c.r[o.base]! + o.off + (o.index !== undefined ? c.r[o.index]! << (o.shift ?? 0) : 0),
    );
  };
  /** Post-index ([rn], #imm) and pre-index with writeback ([rn, #imm]!). */
  const writeback = (o: Operand | undefined, post: Operand | undefined) => {
    if (!o || o.k !== 'mem') return;
    if (post && post.k === 'imm') c.r[o.base] = u32(c.r[o.base]! + post.v);
    else if (o.wb) c.r[o.base] = u32(c.r[o.base]! + o.off);
  };

  try {
    const op = ins.op;
    const three = A.length >= 3;
    switch (op) {
      case 'mov':
      case 'mvn': {
        const d = reg(0);
        let v = val(A[1]);
        if (op === 'mvn') v = u32(~v);
        c.r[d] = v;
        if (ins.s) setNZ(v);
        if (d === 15) jump(v);
        break;
      }
      case 'add':
      case 'sub':
      case 'rsb':
      case 'cmp':
      case 'cmn': {
        const isCmp = op === 'cmp' || op === 'cmn';
        const d = isCmp ? -1 : reg(0);
        const a = isCmp ? val(A[0]) : three ? val(A[1]) : c.r[d]!;
        const b = isCmp ? val(A[1]) : three ? val(A[2]) : val(A[1]);
        let r: { res: number; c: boolean; v: boolean };
        if (op === 'add' || op === 'cmn') r = addFlags(a, b, 0);
        else if (op === 'rsb') r = addFlags(b, u32(~a), 1);
        else r = addFlags(a, u32(~b), 1);
        if (!isCmp) c.r[d] = r.res;
        if (ins.s || isCmp) {
          setNZ(r.res);
          c.f.c = r.c;
          c.f.v = r.v;
        }
        break;
      }
      case 'mul': {
        const d = reg(0);
        const a = three ? val(A[1]) : c.r[d]!;
        const b = three ? val(A[2]) : val(A[1]);
        c.r[d] = u32(Math.imul(a, b));
        if (ins.s) setNZ(c.r[d]!);
        break;
      }
      case 'mla': {
        c.r[reg(0)] = u32(Math.imul(val(A[1]), val(A[2])) + val(A[3]));
        cycles = 2;
        break;
      }
      case 'smlabb': {
        const lo = (x: number) => (x << 16) >> 16;
        c.r[reg(0)] = u32(lo(val(A[1])) * lo(val(A[2])) + s32(val(A[3])));
        break;
      }
      case 'smlad': {
        const lo = (x: number) => (x << 16) >> 16;
        const hi = (x: number) => x >> 16;
        const a = val(A[1]);
        const b = val(A[2]);
        c.r[reg(0)] = u32(lo(a) * lo(b) + hi(a) * hi(b) + s32(val(A[3])));
        break;
      }
      case 'ssat': {
        const bits = val(A[1]);
        const x = s32(val(A[2]));
        const max = 2 ** (bits - 1) - 1;
        const min = -(2 ** (bits - 1));
        c.r[reg(0)] = u32(Math.max(min, Math.min(max, x)));
        break;
      }
      case 'uxth':
        c.r[reg(0)] = val(A[1]) & 0xffff;
        break;
      case 'sxth':
        c.r[reg(0)] = u32((val(A[1]) << 16) >> 16);
        break;
      case 'sdiv':
      case 'udiv': {
        const d = reg(0);
        const a = three ? val(A[1]) : c.r[d]!;
        const b = three ? val(A[2]) : val(A[1]);
        if (b === 0) c.r[d] = 0;
        else c.r[d] = op === 'sdiv' ? u32(Math.trunc(s32(a) / s32(b))) : u32(Math.floor(a / b));
        cycles = 6;
        break;
      }
      case 'and':
      case 'orr':
      case 'eor':
      case 'bic':
      case 'tst': {
        const isT = op === 'tst';
        const d = isT ? -1 : reg(0);
        const a = isT ? val(A[0]) : three ? val(A[1]) : c.r[d]!;
        const b = isT ? val(A[1]) : three ? val(A[2]) : val(A[1]);
        const res =
          op === 'and' || op === 'tst'
            ? u32(a & b)
            : op === 'orr'
              ? u32(a | b)
              : op === 'eor'
                ? u32(a ^ b)
                : u32(a & ~b);
        if (!isT) c.r[d] = res;
        if (ins.s || isT) setNZ(res);
        break;
      }
      case 'lsl':
      case 'lsr':
      case 'asr': {
        const d = reg(0);
        const a = three ? val(A[1]) : c.r[d]!;
        const n = (three ? val(A[2]) : val(A[1])) & 0xff;
        let res = a;
        let carry = c.f.c;
        if (n > 0) {
          if (op === 'lsl') {
            carry = n <= 32 ? ((a >>> (32 - n)) & 1) === 1 : false;
            res = n >= 32 ? 0 : u32(a << n);
          } else if (op === 'lsr') {
            carry = n <= 32 ? ((a >>> (n - 1)) & 1) === 1 : false;
            res = n >= 32 ? 0 : a >>> n;
          } else {
            carry = ((s32(a) >> Math.min(n - 1, 31)) & 1) === 1;
            res = u32(s32(a) >> Math.min(n, 31));
          }
        }
        c.r[d] = res;
        if (ins.s) {
          setNZ(res);
          c.f.c = carry;
        }
        break;
      }
      case 'b': {
        if (condOk(c.f, ins.cond)) {
          const t = A[0];
          const target =
            t && t.k === 'label' ? c.prog.labels[t.name]! : t && t.k === 'imm' ? t.v : NaN;
          if (u32(target) === ins.addr) {
            c.halted = true;
            note = 'Laço infinito em si mesmo: o programa parou aqui';
            cycles = 3;
            break;
          }
          jump(target);
          cycles = 3;
        }
        break;
      }
      case 'cbz':
      case 'cbnz': {
        const v = val(A[0]);
        if ((v === 0) === (op === 'cbz')) {
          const t = A[1];
          if (t && t.k === 'label') jump(c.prog.labels[t.name]!);
          cycles = 3;
        }
        break;
      }
      case 'bl': {
        const t = A[0];
        c.r[14] = u32((ins.addr + ins.size) | 1);
        if (t && t.k === 'label') jump(c.prog.labels[t.name]!);
        cycles = 4;
        break;
      }
      case 'bx': {
        jump(val(A[0]));
        cycles = 3;
        break;
      }
      case 'ldr':
      case 'ldrb':
      case 'ldrh':
      case 'ldrsh': {
        const d = reg(0);
        if (A[1]?.k === 'lit') {
          c.r[d] = val(A[1]);
          cycles = 2;
          break;
        }
        const post = A[2];
        const a = post ? u32(c.r[(A[1] as { base: number }).base]!) : addrOf(A[1]);
        const size = op === 'ldr' ? 4 : op === 'ldrb' ? 1 : 2;
        let v = readMem(c, a, size);
        if (op === 'ldrsh') v = u32((v << 16) >> 16);
        reads.push({ addr: a, size, value: v });
        writeback(A[1], post);
        c.r[d] = v;
        cycles = 2;
        if (d === 15) jump(v);
        break;
      }
      case 'str':
      case 'strb':
      case 'strh': {
        const post = A[2];
        const a = post ? u32(c.r[(A[1] as { base: number }).base]!) : addrOf(A[1]);
        const size = op === 'str' ? 4 : op === 'strb' ? 1 : 2;
        const v = val(A[0]) & (size === 4 ? 0xffffffff : size === 2 ? 0xffff : 0xff);
        writeMem(c, a, size, v);
        writeback(A[1], post);
        writes.push({ addr: a, size, value: u32(v) });
        cycles = 2;
        break;
      }
      case 'push': {
        const l = A[0];
        if (!l || l.k !== 'list') throw new Fault('push precisa de uma lista entre chaves');
        let sp = c.r[13]! - 4 * l.regs.length;
        c.r[13] = u32(sp);
        for (const r of l.regs) {
          writeMem(c, sp, 4, c.r[r]!);
          writes.push({ addr: sp, size: 4, value: c.r[r]! });
          sp += 4;
        }
        cycles = 1 + l.regs.length;
        break;
      }
      case 'pop': {
        const l = A[0];
        if (!l || l.k !== 'list') throw new Fault('pop precisa de uma lista entre chaves');
        let sp = c.r[13]!;
        let pcVal: number | null = null;
        for (const r of l.regs) {
          const v = readMem(c, sp, 4);
          reads.push({ addr: sp, size: 4, value: v });
          if (r === 15) pcVal = v;
          else c.r[r] = v;
          sp += 4;
        }
        c.r[13] = u32(sp);
        cycles = 1 + l.regs.length;
        if (pcVal !== null) {
          jump(pcVal);
          cycles += 3;
        }
        break;
      }
      case 'cpsid':
        c.primask = true;
        break;
      case 'cpsie':
        c.primask = false;
        break;
      case 'nop':
      case 'dsb':
      case 'dmb':
      case 'isb':
        if (op !== 'nop') cycles = op === 'isb' ? 4 : 2;
        break;
      case 'wfi':
        c.halted = true;
        note = 'WFI: o núcleo dorme até uma interrupção';
        break;
      case 'bkpt':
        c.halted = true;
        note = 'BKPT: o depurador assumiria aqui';
        break;
      default:
        throw new Fault(`instrução não suportada neste simulador: ${op}`);
    }
  } catch (e) {
    if (!(e instanceof Fault)) throw e;
    c.halted = true;
    c.fault = e.message;
    return {
      instr: ins,
      cycles: 0,
      changed: [],
      flagsChanged: false,
      writes,
      reads,
      taken: false,
      note: e.message,
    };
  }
  c.cycles += cycles;
  c.steps++;
  c.pcIndex = next;
  c.r[15] = c.prog.instrs[next]?.addr ?? u32(ins.addr + ins.size);
  const changed: number[] = [];
  for (let i = 0; i < 15; i++) if (c.r[i] !== before[i]) changed.push(i);
  const flagsChanged =
    fBefore.n !== c.f.n || fBefore.z !== c.f.z || fBefore.c !== c.f.c || fBefore.v !== c.f.v;
  return { instr: ins, cycles, changed, flagsChanged, writes, reads, taken, note };
}

export function run(c: Cpu, maxSteps = 10_000): StepInfo[] {
  const trace: StepInfo[] = [];
  while (!c.halted && trace.length < maxSteps) {
    const s = step(c);
    if (s) trace.push(s);
  }
  if (!c.halted) {
    c.halted = true;
    c.fault = `Parado depois de ${maxSteps} instruções: provavelmente um laço que não termina`;
  }
  return trace;
}

export const hex32 = (v: number) => '0x' + u32(v).toString(16).toUpperCase().padStart(8, '0');
