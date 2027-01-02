/**
 * Lesson 48.1: the same small firmware (an LED on a pin and a sensor read
 * from a register) written in C and in C++, then with each C++ feature that
 * people fear. Sizes are real builds (see medidas.ts).
 */
import { deSize, type Tamanho } from './medidas';

export type Veredito = 'gratis' | 'quase' | 'caro' | 'proibitivo';

export interface Versao {
  id: string;
  nome: string;
  veredito: Veredito;
  tamanho: Tamanho;
  codigo: string;
  explicacao: string;
  /** What to pass to the compiler or avoid to keep it off. */
  como: string;
}

export const VERSOES: readonly Versao[] = [
  {
    id: 'c',
    nome: 'C puro',
    veredito: 'gratis',
    tamanho: deSize(1048, 8, 488),
    codigo: `typedef struct { uint8_t pino; } led_t;

static void led_ligar(led_t *l) {
    GPIOA_ODR |= 1u << l->pino;
}

led_t led;
led_iniciar(&led, 5);
led_ligar(&led);`,
    explicacao:
      'A referência. Uma struct com os dados e funções que recebem um ponteiro para ela: é o jeito de organizar um driver em C que você viu no M37.',
    como: 'gcc -Os',
  },
  {
    id: 'classe',
    nome: 'C++ com classe',
    veredito: 'gratis',
    tamanho: deSize(1048, 8, 488),
    codigo: `class Led {
public:
    explicit Led(uint8_t pino) : pino_(pino) { /* modo saída */ }
    void ligar() { GPIOA_ODR |= 1u << pino_; }
private:
    uint8_t pino_;
};

Led led(5);
led.ligar();`,
    explicacao:
      'Exatamente o mesmo tamanho. Um método é uma função que recebe um ponteiro escondido, o this, igual ao led_t * do C. O construtor é a função de iniciar, chamada sozinha. O private não gera código: só impede outro arquivo de mexer no pino.',
    como: 'g++ -Os -fno-exceptions -fno-rtti',
  },
  {
    id: 'template',
    nome: 'C++ com template',
    veredito: 'gratis',
    tamanho: deSize(1048, 8, 488),
    codigo: `template <uint8_t Pino>
struct Led {
    static_assert(Pino < 16, "o GPIOA tem 16 pinos");
    void ligar() { GPIOA_ODR |= 1u << Pino; }
};

Led<5> led;
led.ligar();`,
    explicacao:
      'Também igual. O número do pino virou parte do tipo: o compilador gera o código com a constante 5 dentro, e um pino 16 nem compila. Templates só ficam caros quando você gera muitas versões diferentes da mesma função grande.',
    como: 'g++ -Os -fno-exceptions -fno-rtti',
  },
  {
    id: 'virtual',
    nome: '+ função virtual',
    veredito: 'quase',
    tamanho: deSize(1136, 12, 496),
    codigo: `struct Saida {
    virtual void ligar() = 0;
    virtual void desligar() = 0;
};

class Led : public Saida {
    void ligar() override { ... }
};

void controlar(Saida &s) { s.ligar(); }   // chamada indireta`,
    explicacao:
      'Um pouco mais: a tabela de funções virtuais (vtable) vai para a flash, cada objeto ganha um ponteiro de 4 bytes para ela, e a chamada passa a ser indireta, o que impede o compilador de encaixar a função no lugar da chamada. Custa o mesmo que a tabela de ponteiros para função que você faria à mão em C.',
    como: 'Use quando precisa escolher o driver enquanto o programa roda; o 48.6 mostra a alternativa.',
  },
  {
    id: 'heap',
    nome: '+ new (heap)',
    veredito: 'caro',
    tamanho: deSize(2448, 88, 508),
    codigo: `Led *led = new Led(5);   // reserva no heap
led->ligar();`,
    explicacao:
      'Um new só já traz o malloc da biblioteca e o controle do heap: mais 1,4 kB de flash. O pior não é o tamanho: é a fragmentação e a falta de memória aparecendo depois de dias ligado. Em firmware, reserve tudo na inicialização ou use tamanho fixo (48.5).',
    como: 'Não use new nem containers que crescem; confira o .map para ver se malloc entrou.',
  },
  {
    id: 'rtti',
    nome: '+ RTTI (dynamic_cast)',
    veredito: 'caro',
    tamanho: deSize(3632, 96, 776),
    codigo: `void controlar(Saida &s) {
    if (auto *l = dynamic_cast<Led *>(&s))   // que tipo é você?
        l->piscar();
}`,
    explicacao:
      'RTTI é a informação de tipo guardada no programa para o dynamic_cast e o typeid funcionarem. Ela põe uma descrição de cada classe com virtual na flash e puxa código da biblioteca: mais 2,5 kB aqui. Quase nunca faz falta num firmware.',
    como: '-fno-rtti',
  },
  {
    id: 'excecao',
    nome: '+ exceções (throw)',
    veredito: 'caro',
    tamanho: deSize(12917, 104, 536),
    codigo: `int16_t ler() {
    if (I2C_SR & NACK) throw ErroSensor{1};
    return I2C_DR;
}

try { ler(); } catch (const ErroSensor &) { ... }`,
    explicacao:
      'Um único throw traz o mecanismo que desenrola a pilha, as tabelas que dizem como sair de cada função e o tratamento de tipos da exceção: mais 11,7 kB, mais de dez vezes o programa inteiro. E o tempo para lançar uma exceção não tem limite conhecido, o que não combina com tempo real.',
    como: '-fno-exceptions, e erros com tipos de resultado (48.5)',
  },
  {
    id: 'iostream',
    nome: '+ std::cout',
    veredito: 'proibitivo',
    tamanho: deSize(293896, 2012, 6580),
    codigo: `#include <iostream>

std::cout << "T=" << t << '\\n';`,
    explicacao:
      'A biblioteca de streams arrasta localização, formatação de todos os tipos e arquivos: 289 kB de flash e 8,4 kB de RAM, mais do que muitos microcontroladores inteiros têm. Nem liga com a newlib-nano; este número é com a newlib completa. Use snprintf num buffer (cerca de 4 kB) ou uma biblioteca de log pequena.',
    como: 'Nunca inclua <iostream> no firmware.',
  },
];

export const REFERENCIA = VERSOES[0]!;

export function versao(id: string): Versao {
  const v = VERSOES.find((x) => x.id === id);
  if (!v) throw new Error(`versão desconhecida: ${id}`);
  return v;
}

/** Flash as a share of a 64 kB part, the size of many small Cortex-M0+. */
export function fracaoDe64k(t: Tamanho): number {
  return t.flash / 65536;
}
