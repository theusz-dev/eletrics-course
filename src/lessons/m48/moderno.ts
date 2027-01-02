/**
 * Lesson 48.7: four everyday C snippets rewritten with C++17 and C++20,
 * each with the mistake the C version lets through.
 */

export interface Trecho {
  id: string;
  recurso: string;
  padrao: 'C++17' | 'C++20';
  problema: string;
  c: string;
  cpp: string;
  /** The mistake to try. */
  tentativa: string;
  emC: string;
  emCpp: string;
  custo: string;
}

export const TRECHOS: readonly Trecho[] = [
  {
    id: 'span',
    recurso: 'std::span',
    padrao: 'C++20',
    problema: 'Ponteiro e tamanho viajando separados',
    c: `uint16_t media(const uint16_t *v, size_t n);

uint16_t amostras[32];
media(amostras, 64);          // 64 bytes ou 64 elementos?`,
    cpp: `uint16_t media(std::span<const uint16_t> v);

std::array<uint16_t, 32> amostras;
media(amostras);              // o tamanho vai junto`,
    tentativa: 'Passar o tamanho errado',
    emC: 'Compila. A função lê 32 posições além do fim do vetor e soma o que estiver na RAM depois dele.',
    emCpp:
      'Não há tamanho para errar: o span guarda o ponteiro e o tamanho de quem foi passado. v.size() vale 32.',
    custo: 'Dois registradores, ponteiro e tamanho, exatamente o que a versão em C passa.',
  },
  {
    id: 'optional',
    recurso: 'std::optional',
    padrao: 'C++17',
    problema: 'Valor mágico para dizer "não tem"',
    c: `int16_t ultima_leitura(void);   // -1 = ainda não leu

int16_t t = ultima_leitura();
ajustar_aquecedor(t);          // e se t for -1?`,
    cpp: `std::optional<int16_t> ultima_leitura();

if (auto t = ultima_leitura())
    ajustar_aquecedor(*t);`,
    tentativa: 'Usar antes da primeira leitura',
    emC: 'O aquecedor recebe −1 como se fosse uma temperatura. Pior: um dia −1 °C vira uma leitura válida, e o código confunde as duas.',
    emCpp:
      'O tipo diz que pode faltar. if (t) é falso antes da primeira leitura, e nenhum valor da faixa é sacrificado.',
    custo: 'O valor mais um byte que diz se há valor. Nada de heap.',
  },
  {
    id: 'variant',
    recurso: 'std::variant',
    padrao: 'C++17',
    problema: 'union com uma etiqueta que ninguém confere',
    c: `typedef struct {
    uint8_t tipo;              // 0 = temperatura, 1 = umidade
    union { int16_t temp; uint8_t umid; };
} medida_t;

m.tipo = 1; m.temp = 250;      // etiqueta e dado não combinam`,
    cpp: `struct Temperatura { int16_t centesimos; };
struct Umidade     { uint8_t porcento; };
using Medida = std::variant<Temperatura, Umidade>;

Medida m = Temperatura{2500};  // a etiqueta muda sozinha`,
    tentativa: 'Ler o campo errado',
    emC: 'Compila. Ler m.umid depois de escrever m.temp devolve o byte baixo de 250 e ninguém avisa.',
    emCpp:
      'std::visit obriga a tratar os dois tipos; esquecer um dá erro de compilação. std::get do tipo errado, com -fno-exceptions, aborta em vez de devolver lixo.',
    custo: 'O maior dos tipos mais a etiqueta, como a struct do C.',
  },
  {
    id: 'concepts',
    recurso: 'concepts',
    padrao: 'C++20',
    problema: 'Macro que aceita qualquer coisa',
    c: `#define LIMITAR(x, lo, hi) ((x) < (lo) ? (lo) : (x) > (hi) ? (hi) : (x))

uint8_t duty = LIMITAR(leitura++, 0, 100);   // leitura++ roda até três vezes`,
    cpp: `template <std::integral T>
constexpr T limitar(T x, T lo, T hi) {
    return x < lo ? lo : x > hi ? hi : x;
}

auto duty = limitar<int>(leitura++, 0, 100);   // roda uma vez`,
    tentativa: 'Passar uma expressão com efeito colateral, ou um float',
    emC: 'A macro repete o texto: leitura++ acontece até três vezes, e float passa calado.',
    emCpp:
      'É uma função: cada argumento é avaliado uma vez. Com float, o compilador recusa com "constraints not satisfied" e mostra a regra que falhou: is_integral_v<float> é false.',
    custo: 'Nenhum: constexpr e inline, o compilador gera o mesmo código da macro.',
  },
];

/** Support in the compilers used for ARM firmware, as documented by each vendor. */
export const SUPORTE: readonly { compilador: string; cpp17: string; cpp20: string }[] = [
  {
    compilador: 'GCC (Arm GNU Toolchain) 10 ou mais novo',
    cpp17: 'completo',
    cpp20: 'quase completo',
  },
  {
    compilador: 'Clang / LLVM Embedded Toolchain for Arm',
    cpp17: 'completo',
    cpp20: 'quase completo',
  },
  {
    compilador: 'Arm Compiler 6 (Keil MDK, baseado no Clang)',
    cpp17: 'completo',
    cpp20: 'parcial',
  },
  { compilador: 'IAR Embedded Workbench for Arm 9.x', cpp17: 'completo', cpp20: 'parcial' },
  {
    compilador: 'IAR Embedded Workbench for Arm 10.x',
    cpp17: 'completo',
    cpp20: 'padrão, sem módulos e corrotinas',
  },
];

export function trecho(id: string): Trecho {
  const t = TRECHOS.find((x) => x.id === id);
  if (!t) throw new Error(`trecho desconhecido: ${id}`);
  return t;
}
