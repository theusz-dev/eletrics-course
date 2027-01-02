import { describe, expect, it } from 'vitest';
import { assemble, createCpu, run, step, readMem, hex32 } from './cpu';
import { runPipeline } from './pipeline';
import {
  EXAMPLES,
  PIPELINE_PROGRAM,
  STACK_PROGRAM,
  STACK_OPTIONS,
  STARTUP_PROGRAM,
  STARTUP_OPTIONS,
} from './programas';
import { exception } from './excecao';
import { cacheScenario, waitStates, effectiveMips } from './cache';
import {
  compare,
  coefficients,
  cyclesPerSample,
  cpuShare,
  worstAccumulator,
  SAFE,
  firSample,
} from './fir';
import { C_EXAMPLES } from './compilador';
const go = (src: string, o = {}) => {
  const p = assemble(src);
  expect(p.errors).toEqual([]);
  const c = createCpu(p, o);
  const trace = run(c);
  return { c, trace };
};

describe('assembler', () => {
  it('reports unknown instructions and labels in Portuguese', () => {
    const p = assemble('movx r0, #1\nb nada');
    expect(p.errors.map((e) => e.message)).toEqual([
      'instrução desconhecida: movx',
      'rótulo não definido: nada',
    ]);
  });
  it('assigns 16- and 32-bit sizes', () => {
    const p = assemble('movs r0, #1\nmov r0, #1000\nbl f\nf: bx lr');
    expect(p.instrs.map((i) => i.size)).toEqual([2, 4, 4, 2]);
    expect(p.labels.f).toBe(0x08000100 + 2 + 4 + 4);
  });
});

describe('arithmetic and flags', () => {
  it('adds and sets carry and overflow', () => {
    const { c } = go('ldr r0, =0x7FFFFFFF\nadds r1, r0, #1\nb .');
    expect(c.r[1]).toBe(0x80000000);
    expect(c.f).toEqual({ n: true, z: false, c: false, v: true });
  });
  it('subtracts with borrow semantics', () => {
    const { c } = go('movs r0, #3\ncmp r0, #5\nb .');
    expect(c.f.c).toBe(false); // borrow
    expect(c.f.n).toBe(true);
    const d = go('movs r0, #5\ncmp r0, #5\nb .');
    expect(d.c.f.z).toBe(true);
    expect(d.c.f.c).toBe(true);
  });
  it('signed and unsigned conditions differ', () => {
    const src = (cond: string) =>
      `ldr r0, =0xFFFFFFFF\nmovs r1, #1\ncmp r0, r1\nb${cond} sim\nmovs r2, #0\nb .\nsim: movs r2, #1\nb .`;
    expect(go(src('gt')).c.r[2]).toBe(0); // -1 > 1 is false
    expect(go(src('hi')).c.r[2]).toBe(1); // 0xFFFFFFFF > 1 unsigned
  });
  it('shifts put the last bit out in carry', () => {
    const { c } = go('movs r0, #3\nlsrs r1, r0, #1\nb .');
    expect(c.r[1]).toBe(1);
    expect(c.f.c).toBe(true);
  });
  it('multiplies, divides and saturates', () => {
    const { c } = go(
      'movs r0, #7\nmovs r1, #6\nmuls r0, r1, r0\nmovs r2, #4\nsdiv r3, r0, r2\nldr r4, =40000\nssat r5, #16, r4\nb .',
    );
    expect(c.r[0]).toBe(42);
    expect(c.r[3]).toBe(10);
    expect(c.r[5]).toBe(32767);
  });
});

describe('loops, memory and calls', () => {
  it('sums an array in RAM', () => {
    const src = `
      ldr r0, =0x20000000
      movs r1, #4
      movs r2, #0
    laco:
      ldr r3, [r0], #4
      adds r2, r2, r3
      subs r1, r1, #1
      bne laco
      b .`;
    const mem: Record<number, number> = {};
    [10, 20, 30, 40].forEach((v, i) => (mem[0x20000000 + 4 * i] = v));
    const { c } = go(src, { memory: mem });
    expect(c.r[2]).toBe(100);
    expect(c.r[0]).toBe(0x20000010);
  });
  it('calls and returns through the stack', () => {
    const src = `
    main:
      push {r4, lr}
      movs r0, #2
      movs r1, #3
      bl soma
      mov r4, r0
      pop {r4, pc}
    soma:
      adds r0, r0, r1
      bx lr`;
    const p = assemble(src);
    const c = createCpu(p);
    const sp0 = c.r[13]!;
    const t = run(c);
    expect(c.halted).toBe(true);
    expect(c.fault).toBeNull();
    expect(c.r[13]).toBe(sp0);
    expect(t.at(-1)!.note).toBe('A função principal retornou');
    expect(readMem(c, sp0 - 4, 4)).toBe(0xffffffff); // saved LR
  });
  it('faults on writes to flash and on wild addresses', () => {
    const w = go('ldr r0, =0x08000000\nmovs r1, #1\nstr r1, [r0]');
    expect(w.c.fault).toMatch(/só de leitura/);
    const x = go('ldr r0, =0x40000000\nldr r1, [r0]');
    expect(x.c.fault).toMatch(/HardFault/);
  });
  it('counts cycles', () => {
    const p = assemble('movs r0, #1\nldr r1, =0x20000000\nstr r0, [r1]\nb .');
    const c = createCpu(p);
    const s = step(c)!;
    expect(s.cycles).toBe(1);
    run(c);
    expect(c.cycles).toBe(1 + 2 + 2 + 3);
  });
  it('formats 32-bit hex', () => {
    expect(hex32(0x20000400)).toBe('0x20000400');
  });
});

describe('lesson programs', () => {
  it('every example assembles and stops cleanly', () => {
    for (const e of EXAMPLES) {
      const p = assemble(e.src);
      expect(p.errors, e.id).toEqual([]);
      const c = createCpu(p, e.options);
      run(c);
      expect(c.fault, e.id).toBeNull();
    }
  });
  it('the vector sum gives 14', () => {
    const e = EXAMPLES.find((x) => x.id === 'soma-vetor')!;
    const c = createCpu(assemble(e.src), e.options);
    run(c);
    expect(c.r[2]).toBe(14);
  });
  it('the bit example sets bit 5 and clears bits 0 and 1', () => {
    const e = EXAMPLES.find((x) => x.id === 'bits')!;
    const c = createCpu(assemble(e.src), e.options);
    run(c);
    expect(c.r[1]).toBe(0x2c);
    expect(c.r[3]).toBe(1);
  });
  it('the stack program returns 26 and restores r4 and sp', () => {
    const c = createCpu(assemble(STACK_PROGRAM), STACK_OPTIONS);
    const sp0 = c.r[13];
    run(c);
    expect(c.fault).toBeNull();
    expect(c.r[0]).toBe(26);
    expect(c.r[4]).toBe(0xaaaa);
    expect(c.r[13]).toBe(sp0);
  });
  it('the startup copies .data and zeroes .bss', () => {
    const c = createCpu(assemble(STARTUP_PROGRAM), STARTUP_OPTIONS);
    run(c);
    expect(readMem(c, 0x20000000, 4)).toBe(100);
    expect(readMem(c, 0x20000004, 4)).toBe(0x12345678);
    expect(readMem(c, 0x20000008, 4)).toBe(0x3f800000);
    expect(readMem(c, 0x2000000c, 4)).toBe(0);
    expect(readMem(c, 0x20000014, 4)).toBe(0);
    expect(c.fault).toBeNull();
  });
  it('the pipeline loses two cycles per taken branch', () => {
    const r = runPipeline(PIPELINE_PROGRAM);
    expect(r.steps).toBe(12);
    expect(r.rows.filter((x) => x.flushed).length).toBe(4);
  });
});

describe('exceptions', () => {
  it('stacks eight words and returns with 0xFFFFFFF9', () => {
    const e = exception('simples');
    expect(e.frameWords).toBe(8);
    expect(e.spBefore - e.spAfter).toBe(32);
    expect(e.excReturn).toBe(0xfffffff9);
    expect(e.totalOverhead).toBe(22);
  });
  it('uses the PSP inside a task and the extended frame with the FPU', () => {
    expect(exception('psp')).toMatchObject({ stack: 'PSP', excReturn: 0xfffffffd });
    expect(exception('fpu')).toMatchObject({ frameWords: 26, excReturn: 0xffffffe9 });
  });
  it('tail-chaining costs 6 cycles instead of unstacking and stacking again', () => {
    expect(exception('encadeada').totalOverhead).toBe(28);
  });
});

describe('cache and DMA', () => {
  const none = { clean: false, invalidate: false, noncacheable: false };
  it('sending without clean transmits stale bytes', () => {
    expect(cacheScenario('envio', none).ok).toBe(false);
    expect(cacheScenario('envio', { ...none, clean: true }).ok).toBe(true);
  });
  it('receiving without invalidate reads stale bytes', () => {
    expect(cacheScenario('recepcao', none).ok).toBe(false);
    expect(cacheScenario('recepcao', { ...none, invalidate: true }).ok).toBe(true);
  });
  it('a non-cacheable buffer needs no maintenance', () => {
    expect(cacheScenario('envio', { ...none, noncacheable: true }).ok).toBe(true);
    expect(cacheScenario('recepcao', { ...none, noncacheable: true }).ok).toBe(true);
  });
  it('flash wait states grow with the clock', () => {
    expect(waitStates(16)).toBe(0);
    expect(waitStates(168)).toBe(5);
    expect(effectiveMips(168, 0)).toBe(28);
    expect(effectiveMips(168, 1)).toBe(168);
  });
});

describe('FIR filter', () => {
  it('the safe options match the reference', () => {
    expect(compare('passa-baixas', 32, SAFE).ok).toBe(true);
  });
  it('unrolling without the tail fails only when taps are not a multiple of 4', () => {
    const o = { ...SAFE, unrollNoTail: true };
    expect(compare('passa-baixas', 32, o).ok).toBe(true);
    expect(compare('passa-baixas', 30, o).ok).toBe(false);
  });
  it('dropping saturation fails on the worst-case signal', () => {
    const r = compare('passa-baixas', 32, { ...SAFE, noSaturation: true });
    expect(r.ok).toBe(false);
    expect(r.first!.signal).toBeGreaterThanOrEqual(50);
  });
  it('a 32-bit accumulator is enough for gain 1 and overflows for gain 4', () => {
    expect(worstAccumulator(coefficients('passa-baixas', 32))).toBeLessThan(1);
    expect(worstAccumulator(coefficients('reforco', 32))).toBeGreaterThan(1);
    expect(compare('passa-baixas', 32, { ...SAFE, acc32: true }).ok).toBe(true);
    expect(compare('reforco', 32, { ...SAFE, acc32: true }).ok).toBe(false);
  });
  it('the filter passes DC with gain close to 1', () => {
    const h = coefficients('passa-baixas', 32);
    const x = new Array(64).fill(10000);
    expect(Math.abs(firSample(h, x, 63) - 9800)).toBeLessThan(5);
  });
  it('SIMD is several times faster than -O0', () => {
    expect(cyclesPerSample('o0', 32)).toBe(478);
    expect(cyclesPerSample('simd', 32)).toBe(76);
    expect(cpuShare(cyclesPerSample('o0', 32), 48000, 80)).toBeGreaterThan(0.25);
  });
});

describe('compiler listings', () => {
  it('every assembly line points at an existing C line', () => {
    for (const ex of C_EXAMPLES) {
      const n = ex.c.split('\n').length;
      for (const v of ex.variants)
        for (const l of v.asm) expect(l.c, `${ex.id} ${v.id} ${l.text}`).toBeLessThanOrEqual(n);
    }
  });
});
