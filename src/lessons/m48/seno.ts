/**
 * Lesson 48.3: a sine table for a DAC computed by the compiler. The model
 * runs the same Taylor series as the C++ in the lesson, so the values match
 * what g++ writes into .rodata (checked against a real build in m48.test.ts).
 */

/** The same double as the C++ literal 3.14159265358979323846. */
export const PI = Math.PI;

/** The constexpr seno() of the lesson, term by term, in double precision. */
export function seno(x0: number): number {
  let x = x0;
  if (x > PI) x -= 2 * PI;
  let termo = x;
  let soma = x;
  for (let n = 1; n < 12; ++n) {
    termo *= (-x * x) / (2 * n * (2 * n + 1));
    soma += termo;
  }
  return soma;
}

export type Bits = 8 | 12;

/** Midpoint and amplitude for an unsigned DAC of this resolution. */
export function escala(bits: Bits): { meio: number; amplitude: number } {
  const meio = 2 ** (bits - 1);
  return { meio, amplitude: meio - 1 };
}

/** tabela_seno<N>() of the lesson: static_cast<uintX_t>(meio + amp * seno(...) + 0.5). */
export function tabela(n: number, bits: Bits): number[] {
  const { meio, amplitude } = escala(bits);
  const t: number[] = [];
  for (let i = 0; i < n; ++i) t.push(Math.trunc(meio + amplitude * seno((2 * PI * i) / n) + 0.5));
  return t;
}

export function bytesPorValor(bits: Bits): 1 | 2 {
  return bits === 8 ? 1 : 2;
}

/** How the table sits in flash: little-endian bytes, 16 per line, like objdump -s. */
export function dumpRodata(valores: readonly number[], bits: Bits, linhas = 4): string[] {
  const b: number[] = [];
  for (const v of valores) {
    b.push(v & 0xff);
    if (bits === 12) b.push(v >> 8);
  }
  const out: string[] = [];
  for (let i = 0; i < Math.min(b.length, linhas * 16); i += 16) {
    const chunk = b.slice(i, i + 16).map((x) => x.toString(16).padStart(2, '0'));
    out.push(chunk.join(' '));
  }
  return out;
}

/** Output frequency of the DAC for a sample rate and table length. */
export function frequencia(amostrasPorSegundo: number, n: number): number {
  return amostrasPorSegundo / n;
}

/**
 * Flash added to an empty program, measured (Cortex-M4F, -Os): the
 * constexpr table of 64 uint16_t, the same loop calling std::sin in double
 * and calling sinf in float.
 */
export const CUSTO_MEDIDO = {
  constexpr: 156,
  sinDouble: 7380,
  sinFloat: 4192,
} as const;

export const CODIGO = (n: number, bits: Bits) => {
  const tipo = bits === 8 ? 'uint8_t' : 'uint16_t';
  const { meio, amplitude } = escala(bits);
  return `constexpr double seno(double x) {        // série de Taylor
    if (x > PI) x -= 2 * PI;
    double termo = x, soma = x;
    for (int n = 1; n < 12; ++n) {
        termo *= -x * x / ((2 * n) * (2 * n + 1));
        soma += termo;
    }
    return soma;
}

template <std::size_t N>
constexpr std::array<${tipo}, N> tabela_seno() {
    std::array<${tipo}, N> t{};
    for (std::size_t i = 0; i < N; ++i)
        t[i] = static_cast<${tipo}>(${meio} + ${amplitude} * seno(2 * PI * i / N) + 0.5);
    return t;
}

constexpr auto SENO = tabela_seno<${n}>();     // calculada ao compilar
static_assert(SENO[0] == ${meio});

// no timer do DAC:
DAC->${bits === 8 ? 'DHR8R1' : 'DHR12R1'} = SENO[i];
i = (i + 1) % SENO.size();`;
};
