import { describe, expect, it } from 'vitest';
import { assemble, createCpu, run, step, readMem, hex32 } from './cpu';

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
