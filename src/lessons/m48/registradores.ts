/**
 * Lesson 48.4: five mistakes that a C compiler accepts and a typed C++
 * register layer refuses. The C++ error messages are the ones g++ 13
 * prints for the header in the lesson, without file and line, and with the
 * long std::chrono template names shortened.
 */

export interface Caso {
  id: string;
  titulo: string;
  /** What the programmer meant. */
  intencao: string;
  c: string;
  /** What happens on the board with the C line. */
  naPlaca: string;
  cpp: string;
  /** g++ message (see the note at the top). */
  erro: string;
  /** What the typed API does so that the mistake cannot compile. */
  porque: string;
}

export const CASOS: readonly Caso[] = [
  {
    id: 'pino-16',
    titulo: 'Pino que não existe',
    intencao: 'Ligar o LED do pino 6 da porta A',
    c: 'gpio_ligar(GPIOA, 16);          /* digitou 16 em vez de 6 */',
    naPlaca:
      'Compila. gpio_ligar escreve 1u << 16 no BSRR, e o bit 16 desse registrador é o que desliga o pino 0: o LED do pino 6 continua apagado e o que estava no pino 0 desliga.',
    cpp: 'Pino<Porta::A, 16>::ligar();',
    erro: 'error: static assertion failed: cada porta tem 16 pinos, de 0 a 15',
    porque:
      'O número do pino é parte do tipo, e um static_assert dentro do template confere o limite durante a compilação.',
  },
  {
    id: 'argumentos-trocados',
    titulo: 'Argumentos trocados',
    intencao: 'Pôr o pino 5 em modo saída',
    c: 'gpio_modo(GPIO_MODO_SAIDA, 5);   /* a ordem certa é (pino, modo) */',
    naPlaca:
      'Compila sem aviso: os dois são inteiros. Configura o pino 1 no modo 5, que nem existe; o campo de 2 bits recebe 01 e o bit vizinho é corrompido.',
    cpp: 'Pino<Porta::A, 5>::modo(1);',
    erro: "error: cannot convert 'int' to 'Modo'",
    porque:
      'Modo é um enum class: ele não vira inteiro sozinho e inteiro nenhum vira Modo sem um cast explícito.',
  },
  {
    id: 'campo-errado',
    titulo: 'Valor de outro registrador',
    intencao: 'Pôr o pino 5 em modo saída',
    c: 'GPIOA->MODER |= VELOCIDADE_ALTA << (2 * 5);   /* constante do OSPEEDR */',
    naPlaca:
      'Compila. VELOCIDADE_ALTA vale 0b10, que no MODER significa "função alternativa": o pino vai para o periférico e o LED não acende.',
    cpp: 'Pino<Porta::A, 5>::modo(Velocidade::Alta);',
    erro: "error: cannot convert 'Velocidade' to 'Modo'",
    porque:
      'Cada campo tem o seu tipo. Velocidade e Modo têm os mesmos números por dentro, mas são tipos diferentes.',
  },
  {
    id: 'unidade-sem',
    titulo: 'Número sem unidade',
    intencao: 'Esperar meio segundo',
    c: 'esperar(500);                     /* milissegundos? microssegundos? */',
    naPlaca:
      'Compila. Se esperar() conta em microssegundos, o LED pisca mil vezes mais rápido do que você queria e parece aceso o tempo todo.',
    cpp: 'esperar(500);',
    erro: "error: could not convert '500' from 'int' to 'std::chrono::milliseconds'",
    porque:
      'esperar() recebe std::chrono::milliseconds, que não aceita um inteiro solto. Você escreve esperar(500ms), e a unidade fica no código.',
  },
  {
    id: 'unidade-errada',
    titulo: 'Unidade que perde informação',
    intencao: 'Esperar 500 microssegundos',
    c: 'esperar_ms(500 / 1000);           /* 500 µs viram 0 ms */',
    naPlaca:
      'Compila. A divisão inteira dá 0: a espera some, e o sensor que precisava de 500 µs para converter devolve lixo.',
    cpp: 'esperar(500us);',
    erro: "error: could not convert '500us' from 'microseconds' to 'milliseconds'",
    porque:
      'O std::chrono converte sozinho só quando não perde nada: esperar(2s) vira 2000ms sem você fazer conta. De µs para ms ele recusa e obriga a escolher como arredondar.',
  },
];

/** The typed layer shown in the lesson. */
export const CABECALHO = `enum class Porta : uint8_t { A, B, C };
enum class Modo : uint32_t { Entrada = 0b00, Saida = 0b01,
                             Alternativa = 0b10, Analogica = 0b11 };
enum class Velocidade : uint32_t { Baixa, Media, Alta, MuitoAlta };

template <Porta P, uint8_t N>
struct Pino {
    static_assert(N < 16, "cada porta tem 16 pinos, de 0 a 15");

    static void modo(Modo m) {
        auto &r = reg(0x00);                          // MODER
        r = (r & ~(0b11u << (2 * N))) | (uint32_t(m) << (2 * N));
    }
    static void ligar()    { reg(0x18) = 1u << N; }         // BSRR
    static void desligar() { reg(0x18) = 1u << (N + 16); }
};

void esperar(std::chrono::milliseconds t);`;

export function caso(id: string): Caso {
  const c = CASOS.find((x) => x.id === id);
  if (!c) throw new Error(`caso desconhecido: ${id}`);
  return c;
}
