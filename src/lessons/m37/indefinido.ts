/**
 * Lesson 37.10: five programs with undefined behavior, what they typically do
 * at -O0 and -O2 with GCC for Cortex-M, and the tool that catches each one.
 * The outcomes at -O2 are possibilities the standard allows, seen in practice;
 * the text says "pode" where a compiler may differ.
 */

export interface Armadilha {
  id: string;
  titulo: string;
  codigo: string;
  /** Line with the bug (1-based). */
  linha: number;
  O0: string;
  O2: string;
  /** Works at -O0, fails at -O2 (the "Debug works, Release breaks" case). */
  quebraNoRelease: boolean;
  pega: string;
  mensagem: string;
  conserto: string;
}

export const ARMADILHAS: Armadilha[] = [
  {
    id: 'estouro',
    titulo: 'Estouro com sinal',
    codigo: `uint32_t dobrar_ate_estourar(void) {
    uint32_t vezes = 0;
    for (int32_t i = 1; i > 0; i = i * 2) {
        vezes++;
    }
    return vezes;
}`,
    linha: 3,
    O0: 'Devolve 31: depois de 2^30, a multiplicação dá a volta para negativo e o laço para.',
    O2: 'Pode nunca terminar: o compilador supõe que int32_t não estoura, então i > 0 é sempre verdade.',
    quebraNoRelease: true,
    pega: 'Sanitizador de comportamento indefinido, rodando o código no computador',
    mensagem:
      'runtime error: signed integer overflow: 1073741824 * 2 cannot be represented in type int',
    conserto: 'Use um contador sem sinal, ou conte as vezes sem depender do estouro.',
  },
  {
    id: 'lixo',
    titulo: 'Variável não inicializada',
    codigo: `uint32_t somar(const uint16_t *v, size_t n) {
    uint32_t total;
    for (size_t i = 0; i < n; i++) {
        total += v[i];
    }
    return total;
}`,
    linha: 2,
    O0: 'Na bancada, a pilha estava zerada e deu certo. Em campo, soma o que sobrou de outra função.',
    O2: 'total fica num registrador do processador com o valor que ele tiver: resultado imprevisível.',
    quebraNoRelease: false,
    pega: 'Aviso do compilador com -Wall (mais confiável com otimização ligada)',
    mensagem: "warning: 'total' is used uninitialized [-Wuninitialized]",
    conserto: 'uint32_t total = 0;',
  },
  {
    id: 'limite',
    titulo: 'Escrever além do vetor',
    codigo: `static uint8_t canais[4];
static uint8_t modo = 2;

void zerar_canais(void) {
    for (int i = 0; i <= 4; i++) {
        canais[i] = 0;
    }
}`,
    linha: 5,
    O0: 'Zera os canais e também o byte seguinte, que pode ser modo. O aparelho muda de modo sozinho.',
    O2: 'A mesma corrupção, ou outra: o compilador pode até tratar o laço como infinito.',
    quebraNoRelease: false,
    pega: 'Aviso do GCC com otimização ligada, e análise estática',
    mensagem: 'warning: iteration 4 invokes undefined behavior [-Waggressive-loop-optimizations]',
    conserto: 'for (size_t i = 0; i < N_ELEMENTOS(canais); i++)',
  },
  {
    id: 'nulo',
    titulo: 'Testar o ponteiro depois de usar',
    codigo: `int16_t ler_sensor(const int16_t *p) {
    int16_t v = *p;
    if (p == NULL) {
        return -1;
    }
    return v;
}`,
    linha: 2,
    O0: 'No Cortex-M, o endereço 0 é legível (flash): *p lê lixo, depois o teste vê NULL e devolve −1. Funciona por sorte.',
    O2: 'O compilador conclui que p não pode ser NULL (já foi usado) e apaga o teste: devolve lixo.',
    quebraNoRelease: true,
    pega: 'Análise estática (cppcheck, clang-tidy)',
    mensagem:
      "warning: Either the condition 'p==NULL' is redundant or there is possible null pointer dereference: p",
    conserto: 'Teste NULL antes de usar o ponteiro.',
  },
  {
    id: 'desloca',
    titulo: 'Deslocar 32 bits ou mais',
    codigo: `uint32_t mascara_do_pino(uint8_t pino) {
    return 1u << pino;     /* alguém chama com pino = 32 */
}`,
    linha: 2,
    O0: 'No Cortex-M, dá 0. No PC (x86), o mesmo código dá 1. O C não define nenhum dos dois.',
    O2: 'Se o valor for conhecido na compilação, o compilador pode calcular qualquer coisa.',
    quebraNoRelease: false,
    pega: 'Sanitizador de comportamento indefinido, nos testes no computador',
    mensagem: 'runtime error: shift exponent 32 is too large for 32-bit type unsigned int',
    conserto: 'Confira o limite: if (pino >= 32u) { return 0u; }',
  },
];
