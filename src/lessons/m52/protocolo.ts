/**
 * Lesson 52.6: recover the serial protocol of the board without the source.
 * The board runs the production build of the 37.11 parser (AJUDA removed), so
 * the terminal answers exactly like the parser the student wrote in M37. The
 * strings, the command table and the struct accesses are what Ghidra shows
 * for that build. Pure, tested in m52.test.ts.
 */
import { MAX_LINHA, CANAIS, placaNova, tratarLinha, type Placa, type Saida } from '../m37/parser';

export { placaNova, type Placa };

/**
 * Room between the line buffer (0x20000020) and its length counter
 * (0x20000044) in version 1.3: lines up to this size only get "ERRO linha
 * longa"; longer ones overwrite the counter and the board resets (the bug
 * that version 1.4 fixes, lesson 52.7).
 */
export const FOLGA_LINHA = 36;

/** Production firmware 1.3: no help command, everything else as in 37.11. */
export function responder(linha: string, placa: Placa): Saida {
  if (linha.length > FOLGA_LINHA) return tratarLinha(linha, placa, 'linha-longa');
  const cmd = linha.trim().split(/\s+/)[0]?.toUpperCase();
  if (cmd === 'AJUDA' && linha.length <= MAX_LINHA) {
    return { placa, linhas: [{ kind: 'err', text: 'ERRO comando desconhecido' }] };
  }
  return tratarLinha(linha, placa, 'nenhum');
}

/** Strings found in .rodata, with their addresses. */
export const STRINGS_RODATA: { endereco: number; texto: string }[] = [
  { endereco: 0x08001a00, texto: 'LIGA' },
  { endereco: 0x08001a08, texto: 'DESLIGA' },
  { endereco: 0x08001a10, texto: 'PWM' },
  { endereco: 0x08001a14, texto: 'STATUS' },
  { endereco: 0x08001a1c, texto: 'OK' },
  { endereco: 0x08001a20, texto: 'ERRO linha longa' },
  { endereco: 0x08001a34, texto: 'ERRO canal invalido' },
  { endereco: 0x08001a48, texto: 'ERRO valor invalido' },
  { endereco: 0x08001a5c, texto: 'ERRO comando desconhecido' },
  { endereco: 0x08001a78, texto: 'C%u=%s:%u%%' },
];

/**
 * The command table at 0x080004C0 (right after the code): 4 entries of 12 bytes, as the raw words
 * Ghidra shows before a struct is applied: name pointer, minimum number of
 * arguments, handler pointer (Thumb, bit 0 set).
 */
export const TABELA_ENDERECO = 0x080004c0;
export const TABELA: { nome: number; args: number; funcao: number }[] = [
  { nome: 0x08001a00, args: 1, funcao: 0x08000369 },
  { nome: 0x08001a08, args: 1, funcao: 0x08000391 },
  { nome: 0x08001a10, args: 2, funcao: 0x080003b9 },
  { nome: 0x08001a14, args: 0, funcao: 0x08000411 },
];

export const textoEm = (addr: number) => STRINGS_RODATA.find((s) => s.endereco === addr)?.texto;

/** The struct the handlers touch at 0x20000060, as recovered from the offsets. */
export const STRUCT_CANAIS = `typedef struct {          /* em 0x20000060, 8 bytes */
    uint8_t ligado[4];    /* +0 a +3: LIGA e DESLIGA escrevem 1 ou 0 */
    uint8_t pwm[4];       /* +4 a +7: PWM escreve 0 a 100 */
} canais_t;`;

export interface Pergunta {
  id: string;
  texto: string;
  resposta: number;
  unidade?: string;
  como: string;
}

/** What the protocol document must state, found by probing the board. */
export const PERGUNTAS_PROTOCOLO: Pergunta[] = [
  {
    id: 'canais',
    texto: 'Quantos canais a placa aceita?',
    resposta: CANAIS,
    como: 'LIGA 4 responde OK e LIGA 5 responde ERRO canal invalido. No binário, a comparação é cmp r0, #4.',
  },
  {
    id: 'pwm',
    texto: 'Qual o maior valor aceito pelo PWM?',
    resposta: 100,
    unidade: '%',
    como: 'PWM 1 100 dá OK e PWM 1 101 dá ERRO valor invalido. O STATUS mostra o valor seguido de %.',
  },
  {
    id: 'linha',
    texto: 'Quantos caracteres cabem numa linha?',
    resposta: MAX_LINHA,
    como: 'Uma linha de 32 caracteres é aceita; com 33 vem ERRO linha longa. No binário, cmp r3, #0x20.',
  },
  {
    id: 'args',
    texto: 'Quantos argumentos o PWM exige?',
    resposta: 2,
    como: 'Na tabela, a entrada que aponta para "PWM" tem o número 2; PWM 1 sem valor responde ERRO valor invalido.',
  },
];

export function conferir(respostas: Record<string, number | undefined>) {
  return PERGUNTAS_PROTOCOLO.map((p) => ({ id: p.id, certo: respostas[p.id] === p.resposta }));
}
