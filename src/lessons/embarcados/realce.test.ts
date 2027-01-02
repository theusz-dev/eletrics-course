import { describe, expect, it } from 'vitest';
import { looksLikeAssembly, tokenize, tokenizeLine } from './realce';

const kinds = (line: string, asm = false) =>
  tokenizeLine(line, false, asm)
    .tokens.filter((t) => t.text.trim())
    .map((t) => [t.kind, t.text.trim()]);

describe('listing tokenizer', () => {
  it('keeps every character of the line', () => {
    for (const l of [
      'GPIOA->MODER = (GPIOA->MODER & ~(3u << 10)) | (1u << 10);  /* saída */',
      '    ldr  r0, [r1, #4]   @ carrega',
      'def ler(porta: str) -> bytes:  # lê',
      '"aspas \\" dentro" \'x',
      '',
    ])
      for (const asm of [false, true])
        expect(
          tokenizeLine(l, false, asm)
            .tokens.map((t) => t.text)
            .join(''),
        ).toBe(l);
  });

  it('colors C', () => {
    expect(kinds('static uint32_t conta(void) { return 0x10u; }')).toEqual([
      ['chave', 'static'],
      ['tipo', 'uint32_t'],
      ['fn', 'conta'],
      ['texto', '('],
      ['tipo', 'void'],
      ['texto', ') {'],
      ['chave', 'return'],
      ['num', '0x10u'],
      ['texto', '; }'],
    ]);
    expect(kinds('#define LED 5')[0]).toEqual(['pre', '#define']);
  });

  it('carries a block comment to the next lines', () => {
    const [, b, c] = tokenize(['int a; /* começa', 'if (x)', 'fim */ int b;']);
    expect(b).toEqual([{ kind: 'com', text: 'if (x)' }]);
    expect(c![0]).toEqual({ kind: 'com', text: 'fim */' });
    expect(c!.some((t) => t.kind === 'tipo')).toBe(true);
  });

  it('tells assembly from C, and its immediates from comments', () => {
    const asm = ['laco:', '    adds r0, r0, #1  @ soma', '    bne laco'];
    expect(looksLikeAssembly(asm)).toBe(true);
    expect(looksLikeAssembly(['int a = 1;', 'a++;'])).toBe(false);
    expect(kinds(asm[1]!, true)).toEqual([
      ['chave', 'adds'],
      ['texto', 'r0, r0, #'],
      ['num', '1'],
      ['com', '@ soma'],
    ]);
  });
});
