/**
 * A small tokenizer for the listings of the embedded systems track: C and
 * C++, ARM assembly, Python and the odd linker map. It only has to color
 * short teaching snippets, so it works line by line, carrying just the state
 * of a block comment.
 */

export type TokenKind = 'texto' | 'chave' | 'tipo' | 'num' | 'str' | 'com' | 'pre' | 'fn';

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  (
    'auto break case const constexpr continue default do else enum extern for goto if inline namespace ' +
    'new delete noexcept operator private protected public return sizeof static struct switch template this ' +
    'typedef typename union using virtual volatile while class ' +
    'def import from as with try except finally raise in not and or is lambda pass yield assert None True False ' +
    'NULL nullptr true false'
  ).split(' '),
);

const TYPES = new Set(
  'void char short int long float double signed unsigned bool size_t ssize_t FILE TaskHandle_t QueueHandle_t SemaphoreHandle_t TickType_t BaseType_t'.split(
    ' ',
  ),
);

/** Thumb-2 mnemonics seen in the lessons, with optional condition or width suffix. */
const ASM =
  /^(?:push|pop|mov|movs|movw|movt|mvn|mvns|ldr|ldrb|ldrh|ldrsb|ldrsh|ldrd|str|strb|strh|strd|ldm|ldmia|stm|stmia|add|adds|addw|sub|subs|subw|mul|muls|mla|mls|smlad|smlabb|smull|umull|sdiv|udiv|and|ands|orr|orrs|eor|eors|bic|bics|lsl|lsls|lsr|lsrs|asr|asrs|ror|cmp|cmn|tst|teq|b|bl|bx|blx|beq|bne|bgt|bge|blt|ble|bhi|bhs|blo|bls|bcc|bcs|bmi|bpl|cbz|cbnz|it|ite|itt|nop|wfi|wfe|svc|bkpt|cpsid|cpsie|dmb|dsb|isb|mrs|msr)(?:\.[nw])?$/i;

const RULES: readonly [TokenKind | 'palavra', RegExp][] = [
  ['str', /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y],
  ['num', /\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[uUlLfF]*\b/y],
  ['palavra', /[A-Za-z_][A-Za-z0-9_]*(?:\.[nw]\b)?/y],
];

/** Tokens of one line. `inBlock`: the line starts inside a block comment. */
export function tokenizeLine(
  line: string,
  inBlock = false,
  asm = false,
): { tokens: Token[]; inBlock: boolean } {
  const tokens: Token[] = [];
  const push = (kind: TokenKind, text: string) => {
    if (!text) return;
    const last = tokens[tokens.length - 1];
    if (last?.kind === kind) last.text += text;
    else tokens.push({ kind, text });
  };
  let i = 0;
  let block = inBlock;
  const directive =
    !inBlock &&
    /^\s*#\s*(?:include|define|undef|if|ifdef|ifndef|else|elif|endif|pragma|error|warning)\b/.exec(
      line,
    );
  if (directive) {
    push('pre', directive[0]);
    i = directive[0].length;
  }
  while (i < line.length) {
    if (block) {
      const end = line.indexOf('*/', i);
      const to = end < 0 ? line.length : end + 2;
      push('com', line.slice(i, to));
      block = end < 0;
      i = to;
      continue;
    }
    const rest = line.slice(i, i + 2);
    if (rest === '/*') {
      const end = line.indexOf('*/', i + 2);
      const to = end < 0 ? line.length : end + 2;
      push('com', line.slice(i, to));
      block = end < 0;
      i = to;
      continue;
    }
    // `#` opens a comment in Python and device files, but an immediate (#3) in assembly.
    const hash =
      line[i] === '#' &&
      !asm &&
      (i === 0 || /\s/.test(line[i - 1]!)) &&
      !/[\d-]/.test(line[i + 1] ?? '');
    const at = line[i] === '@' && (asm || (i > 0 && /\s/.test(line[i - 1]!)));
    if (rest === '//' || hash || at) {
      push('com', line.slice(i));
      break;
    }
    let matched = false;
    for (const [kind, rule] of RULES) {
      rule.lastIndex = i;
      const m = rule.exec(line);
      if (!m) continue;
      const word = m[0];
      if (kind !== 'palavra') push(kind, word);
      else if (asm && ASM.test(word) && !/\S/.test(line.slice(0, i).replace(/^[\w.$]+:/, '')))
        push('chave', word);
      else if (KEYWORDS.has(word)) push('chave', word);
      else if (
        TYPES.has(word) ||
        /^(?:u?int\d+|[A-Z][A-Za-z0-9]*Typedef|[a-z0-9_]+)_t$/.test(word) ||
        /_TypeDef$/.test(word)
      )
        push('tipo', word);
      else if (!asm && /^\s*\(/.test(line.slice(i + word.length))) push('fn', word);
      else push('texto', word);
      i += word.length;
      matched = true;
      break;
    }
    if (!matched) push('texto', line[i++]!);
  }
  return { tokens, inBlock: block };
}

/** Heuristic: most lines that are not labels or comments start with a mnemonic. */
export function looksLikeAssembly(lines: readonly string[]): boolean {
  let hits = 0;
  let total = 0;
  for (const l of lines) {
    const code = l
      .replace(/[@;].*$/, '')
      .replace(/^[\w.$]+:/, '')
      .trim();
    if (!code || code.startsWith('.')) continue;
    total++;
    if (ASM.test(code.split(/\s+/)[0]!) && !/[;{}()]/.test(code)) hits++;
  }
  return total > 0 && hits / total > 0.5;
}

export function tokenize(lines: readonly string[]): Token[][] {
  const asm = looksLikeAssembly(lines);
  let inBlock = false;
  return lines.map((l) => {
    const r = tokenizeLine(l, inBlock, asm);
    inBlock = r.inBlock;
    return r.tokens;
  });
}
