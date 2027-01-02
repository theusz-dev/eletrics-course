/**
 * Lesson 37.1: what each stage of the toolchain makes from a short blink
 * program, and the Intel HEX records a programmer reads. Addresses are
 * typical of a Cortex-M4 with flash at 0x0800_0000 and RAM at 0x2000_0000.
 */

export const BLINK_C = `#include <stdint.h>

#define LED_PINO   5
#define GPIOA_ODR  (*(volatile uint32_t *)0x40020014u)

static uint32_t piscadas = 0;

int main(void) {
    for (;;) {
        GPIOA_ODR ^= (1u << LED_PINO);
        piscadas++;
        for (volatile uint32_t i = 0; i < 100000u; i++) { }
    }
}`;

export interface Stage {
  id: 'pre' | 'cc' | 'as' | 'ld' | 'bin';
  tool: string;
  command: string;
  input: string;
  output: string;
  /** What comes out, as a listing. */
  listing: string;
  explain: string;
}

/** Bytes of three instructions of the loop, as stored in flash (Thumb-2). */
export const LOOP_BYTES = [0x13, 0x68, 0x83, 0xf0, 0x20, 0x03, 0x13, 0x60];

/** Address of those bytes in flash (typical). */
export const LOOP_ADDRESS = 0x080001c4;

const hex = (n: number, d = 2) => n.toString(16).toUpperCase().padStart(d, '0');

/** Checksum of an Intel HEX record: two's complement of the byte sum. */
export function hexChecksum(bytes: readonly number[]): number {
  const sum = bytes.reduce((s, b) => s + b, 0);
  return (0x100 - (sum & 0xff)) & 0xff;
}

/** One Intel HEX record: `:LLAAAATT<data>CC`. */
export function hexRecord(type: number, address16: number, data: readonly number[]): string {
  const body = [data.length, (address16 >> 8) & 0xff, address16 & 0xff, type, ...data];
  return `:${body.map((b) => hex(b)).join('')}${hex(hexChecksum(body))}`;
}

/** The records that put `data` at a 32-bit address, plus the end record. */
export function intelHex(address: number, data: readonly number[]): string[] {
  const upper = (address >>> 16) & 0xffff;
  return [
    hexRecord(0x04, 0, [(upper >> 8) & 0xff, upper & 0xff]),
    hexRecord(0x00, address & 0xffff, data),
    hexRecord(0x01, 0, []),
  ];
}

export const STAGES: Stage[] = [
  {
    id: 'pre',
    tool: 'Pré-processador',
    command: 'arm-none-eabi-gcc -E main.c -o main.i',
    input: 'main.c',
    output: 'main.i',
    listing: `/* ...umas 200 linhas vindas do stdint.h... */
typedef unsigned int uint32_t;

static uint32_t piscadas = 0;

int main(void) {
    for (;;) {
        (*(volatile uint32_t *)0x40020014u) ^= (1u << 5);
        piscadas++;
        for (volatile uint32_t i = 0; i < 100000u; i++) { }
    }
}`,
    explain:
      'Só troca texto: cola o conteúdo do #include, substitui LED_PINO por 5 e GPIOA_ODR pela expressão inteira, e apaga os comentários. Ainda é C.',
  },
  {
    id: 'cc',
    tool: 'Compilador',
    command: 'arm-none-eabi-gcc -mcpu=cortex-m4 -mthumb -O1 -S main.i -o main.s',
    input: 'main.i',
    output: 'main.s',
    listing: `main:
        ldr     r2, =0x40020014   @ endereço do registrador
        ldr     r1, =piscadas
.L3:    ldr     r3, [r2]          @ lê GPIOA_ODR
        eor     r3, r3, #32       @ inverte o bit 5
        str     r3, [r2]          @ escreve de volta
        ldr     r3, [r1]
        adds    r3, r3, #1        @ piscadas++
        str     r3, [r1]
        @ ...laço de espera...
        b       .L3`,
    explain:
      'Traduz o C para assembly, as instruções do processador escritas em texto. É aqui que aparecem os erros e avisos de C, e é aqui que a otimização (-O1, -O2) muda o código. Trecho simplificado.',
  },
  {
    id: 'as',
    tool: 'Montador',
    command: 'arm-none-eabi-as main.s -o main.o',
    input: 'main.s',
    output: 'main.o',
    listing: `Símbolos de main.o:
  main       .text    função, 40 bytes (endereço ainda 0)
  piscadas   .bss     4 bytes, zerada no boot

Bytes de três instruções do laço:
  13 68         ldr  r3, [r2]
  83 F0 20 03   eor  r3, r3, #32
  13 60         str  r3, [r2]`,
    explain:
      'Transforma cada instrução no número que o processador entende (código de máquina). O arquivo objeto ainda não sabe em que endereço vai morar: cada arquivo .c vira um .o separado.',
  },
  {
    id: 'ld',
    tool: 'Ligador',
    command: 'arm-none-eabi-gcc main.o startup.o -T placa.ld -o firmware.elf -Wl,-Map=firmware.map',
    input: 'main.o, startup.o, placa.ld',
    output: 'firmware.elf, firmware.map',
    listing: `Trecho do firmware.map:
  .isr_vector  0x08000000   tabela de vetores (startup.o)
  .text        0x080001C4   main             (main.o)
               0x080001EC   Reset_Handler    (startup.o)
  .bss         0x20000000   piscadas         (main.o)

text    data     bss     dec
 540       0       4     544   firmware.elf`,
    explain:
      'Junta todos os .o e as bibliotecas, e decide o endereço final de cada função e variável seguindo o linker script (placa.ld), que descreve onde começa a flash e a RAM daquele chip. Endereços típicos.',
  },
  {
    id: 'bin',
    tool: 'Conversão e gravação',
    command: 'arm-none-eabi-objcopy -O ihex firmware.elf firmware.hex',
    input: 'firmware.elf',
    output: 'firmware.hex (ou .bin), gravado na flash',
    listing: intelHex(LOOP_ADDRESS, LOOP_BYTES).join('\n'),
    explain:
      'O .elf tem o programa e também nomes, endereços e informação de depuração. O gravador só precisa dos bytes: o .bin é a imagem crua; o .hex é texto, com o endereço e uma soma de verificação em cada linha. Acima, as três instruções do laço em formato Intel HEX.',
  },
];
