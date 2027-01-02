/**
 * Lesson 48.5: four ways to report that a sensor read failed, compared on
 * the same program. Sizes are real builds (see medidas.ts); the expected
 * version uses std::expected from C++23 (g++ 12 or newer).
 */
import { deSize, type Tamanho } from './medidas';

export type Estrategia = 'codigo' | 'excecao' | 'optional' | 'expected';
export type Falha = 'nenhuma' | 'nack' | 'tempo' | 'fora';

export const FALHAS: readonly { id: Falha; nome: string }[] = [
  { id: 'nenhuma', nome: 'Leitura boa (1.234)' },
  { id: 'nack', nome: 'Sensor não respondeu (NACK)' },
  { id: 'tempo', nome: 'Barramento travado (tempo esgotado)' },
  { id: 'fora', nome: 'Valor fora da faixa (2.100)' },
];

export interface Info {
  nome: string;
  tamanho: Tamanho;
  /** Bytes of the ler() function alone. */
  funcao: number;
  codigo: string;
  /** Does the caller learn why it failed? */
  motivo: boolean;
  /** Can the caller forget to check and still compile? */
  esquecer: string;
  /** Is the time to report an error bounded and small? */
  tempo: string;
  veredito: string;
}

export const ESTRATEGIAS: Record<Estrategia, Info> = {
  codigo: {
    nome: 'Código de retorno (estilo C)',
    tamanho: deSize(1076, 8, 488),
    funcao: 88,
    codigo: `int ler(int16_t *saida) {            // 0 = ok, negativo = erro
    if (I2C_SR & NACK)  return -1;
    if (I2C_SR & TEMPO) return -2;
    int16_t v = I2C_DR;
    if (v > 2000)       return -3;
    *saida = v;
    return 0;
}

int16_t t;
if (ler(&t) == 0) usar(t);`,
    motivo: true,
    esquecer:
      'Sim. ler(&t); usar(t); compila, e t fica com lixo. [[nodiscard]] na função faz o compilador avisar.',
    tempo: 'Curto e fixo: um return.',
    veredito: 'Barato e conhecido, mas o valor e o erro andam separados, e nada obriga a conferir.',
  },
  excecao: {
    nome: 'Exceção (throw)',
    tamanho: deSize(12905, 104, 536),
    funcao: 0,
    codigo: `int16_t ler() {
    if (I2C_SR & NACK)  throw ErroSensor{Erro::Nack};
    if (I2C_SR & TEMPO) throw ErroSensor{Erro::Tempo};
    int16_t v = I2C_DR;
    if (v > 2000)       throw ErroSensor{Erro::ForaDaFaixa};
    return v;
}

try { usar(ler()); }
catch (const ErroSensor &e) { tratar(e.erro); }`,
    motivo: true,
    esquecer:
      'Sim, e pior: sem try em lugar nenhum, a exceção sobe até o topo e chama std::terminate, que no microcontrolador trava ou reinicia.',
    tempo: 'Longo e sem limite conhecido: desenrolar a pilha percorre tabelas.',
    veredito:
      'Limpa no papel, cara na flash e imprevisível no tempo. Quase todo firmware compila com -fno-exceptions.',
  },
  optional: {
    nome: 'std::optional (C++17)',
    tamanho: deSize(1088, 8, 488),
    funcao: 100,
    codigo: `std::optional<int16_t> ler() {
    if (I2C_SR & (NACK | TEMPO)) return std::nullopt;
    int16_t v = I2C_DR;
    if (v > 2000)                return std::nullopt;
    return v;
}

if (auto t = ler()) usar(*t);`,
    motivo: false,
    esquecer:
      'Mais difícil: o valor está dentro do optional e você precisa tirar de lá. *t sem conferir ainda compila, mas salta aos olhos na revisão.',
    tempo: 'Curto e fixo.',
    veredito:
      'Ótimo quando "não tem valor" basta. Aqui perde o motivo: NACK e tempo esgotado ficam iguais.',
  },
  expected: {
    nome: 'std::expected (C++23)',
    tamanho: deSize(1108, 8, 488),
    funcao: 120,
    codigo: `std::expected<int16_t, Erro> ler() {
    if (I2C_SR & NACK)  return std::unexpected(Erro::Nack);
    if (I2C_SR & TEMPO) return std::unexpected(Erro::Tempo);
    int16_t v = I2C_DR;
    if (v > 2000)       return std::unexpected(Erro::ForaDaFaixa);
    return v;
}

auto t = ler();
if (t) usar(*t); else tratar(t.error());`,
    motivo: true,
    esquecer:
      'Mais difícil: o valor e o erro vêm juntos, e o tipo lembra quem chama que pode falhar.',
    tempo: 'Curto e fixo: o resultado volta em registradores.',
    veredito:
      'O melhor dos dois: o motivo do erro, sem heap e sem exceção, por 32 bytes a mais que o código de retorno. Antes do C++23, uma classe Resultado de 30 linhas faz o mesmo.',
  },
};

export const ORDEM: readonly Estrategia[] = ['codigo', 'excecao', 'optional', 'expected'];

const NOME_ERRO: Record<Exclude<Falha, 'nenhuma'>, string> = {
  nack: 'Erro::Nack',
  tempo: 'Erro::Tempo',
  fora: 'Erro::ForaDaFaixa',
};

const CODIGO_ERRO: Record<Exclude<Falha, 'nenhuma'>, number> = { nack: -1, tempo: -2, fora: -3 };

/** What the caller sees for one strategy and one failure. */
export function resultado(e: Estrategia, f: Falha): string {
  if (f === 'nenhuma') {
    if (e === 'codigo') return 'ler() devolve 0 e t = 1.234';
    if (e === 'excecao') return 'ler() devolve 1.234; o catch não roda';
    return 'ler() devolve um resultado com 1.234 dentro; if (t) é verdadeiro';
  }
  switch (e) {
    case 'codigo':
      return `ler() devolve ${CODIGO_ERRO[f]}; t não é escrito`;
    case 'excecao':
      return `throw ErroSensor{${NOME_ERRO[f]}}; a pilha é desenrolada até o catch`;
    case 'optional':
      return 'ler() devolve std::nullopt; o motivo se perdeu';
    case 'expected':
      return `ler() devolve std::unexpected(${NOME_ERRO[f]}); t.error() diz o motivo`;
  }
}

export function sabeOMotivo(e: Estrategia, f: Falha): boolean {
  return f === 'nenhuma' || ESTRATEGIAS[e].motivo;
}
