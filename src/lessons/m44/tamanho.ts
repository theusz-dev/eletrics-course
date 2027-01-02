/**
 * Lesson 44.6: the build script that reads `arm-none-eabi-size` and refuses a
 * firmware that does not fit the application slot. Sizes are typical values
 * for a Cortex-M4 project with 256 KB of flash and 64 KB of RAM. Pure; tested
 * in m44.test.ts.
 */

/** Flash layout: 32 KB bootloader, 224 KB application slot. */
export const FLASH_TOTAL = 256 * 1024;
export const BOOTLOADER = 32 * 1024;
export const SLOT_APP = FLASH_TOTAL - BOOTLOADER; // 229.376 bytes
export const RAM_TOTAL = 64 * 1024; // 65.536 bytes
/** The script warns above this fraction and fails above 100 %. */
export const AVISO = 0.9;

export type Recurso = 'tls' | 'tela' | 'log-debug' | 'printf-float';

export const RECURSOS: { id: Recurso; nome: string; text: number; data: number; bss: number }[] = [
  { id: 'tls', nome: 'TLS para o MQTT seguro', text: 71_300, data: 240, bss: 18_400 },
  { id: 'tela', nome: 'Tela com fontes e ícones', text: 22_000, data: 0, bss: 9_600 },
  { id: 'log-debug', nome: 'Logs de depuração ligados', text: 14_620, data: 0, bss: 1_024 },
  { id: 'printf-float', nome: 'printf com float (%f)', text: 8_950, data: 0, bss: 0 },
];

/** The application code, without the optional features, built with -Os. */
export const BASE = { text: 118_240, data: 1_208, bss: 21_480 };
/** -O0 makes the application code this much bigger (typical). */
export const FATOR_O0 = 1.45;

export interface Tamanho {
  text: number;
  data: number;
  bss: number;
  /** Flash used: .text + .data (the initial values of .data live in flash). */
  flash: number;
  /** RAM used: .data + .bss. */
  ram: number;
}

export function tamanho(recursos: readonly Recurso[], otimizacao: '-Os' | '-O0'): Tamanho {
  let text = otimizacao === '-O0' ? Math.round(BASE.text * FATOR_O0) : BASE.text;
  let data = BASE.data;
  let bss = BASE.bss;
  for (const r of RECURSOS) {
    if (!recursos.includes(r.id)) continue;
    text += r.text;
    data += r.data;
    bss += r.bss;
  }
  return { text, data, bss, flash: text + data, ram: data + bss };
}

export type Veredito = 'ok' | 'aviso' | 'recusado';

export interface Checagem {
  flash: Veredito;
  ram: Veredito;
  /** Exit code of the script: 1 makes the build (and the CI) fail. */
  codigo: 0 | 1;
  saida: string[];
}

const br = (n: number) => n.toLocaleString('pt-BR');
const pct = (a: number, b: number) => ((100 * a) / b).toFixed(1).replace('.', ',');

function veredito(usado: number, total: number): Veredito {
  if (usado > total) return 'recusado';
  if (usado > total * AVISO) return 'aviso';
  return 'ok';
}

/** What `checar_tamanho.py` prints for one build. */
export function checar(t: Tamanho, elf = 'build/sensor.elf'): Checagem {
  const flash = veredito(t.flash, SLOT_APP);
  const ram = veredito(t.ram, RAM_TOTAL);
  const dec = t.text + t.data + t.bss;
  const saida = [
    `$ arm-none-eabi-size ${elf}`,
    '   text    data     bss     dec     hex filename',
    `${String(t.text).padStart(7)} ${String(t.data).padStart(7)} ${String(t.bss).padStart(7)} ${String(dec).padStart(7)} ${dec.toString(16).padStart(7)} ${elf}`,
    '',
    `$ python checar_tamanho.py ${elf}`,
    `Flash: ${br(t.flash)} de ${br(SLOT_APP)} bytes (${pct(t.flash, SLOT_APP)} %)`,
    `RAM:   ${br(t.ram)} de ${br(RAM_TOTAL)} bytes (${pct(t.ram, RAM_TOTAL)} %)`,
  ];
  if (flash === 'recusado')
    saida.push(`ERRO: o firmware passa ${br(t.flash - SLOT_APP)} bytes do espaço da aplicação.`);
  else if (flash === 'aviso')
    saida.push(`AVISO: flash acima de ${AVISO * 100} %. Sobra pouco para a próxima versão.`);
  if (ram === 'recusado') saida.push(`ERRO: a RAM estática passa ${br(t.ram - RAM_TOTAL)} bytes.`);
  else if (ram === 'aviso')
    saida.push(`AVISO: RAM estática acima de ${AVISO * 100} %. Falta espaço para a pilha.`);
  const codigo = flash === 'recusado' || ram === 'recusado' ? 1 : 0;
  saida.push(codigo ? '$ echo $?  →  1  (build recusado)' : '$ echo $?  →  0  (build aceito)');
  return { flash, ram, codigo, saida };
}

export const CHECAR_PY = `import subprocess
import sys

SLOT_APP = 224 * 1024                  # a flash menos o bootloader
RAM = 64 * 1024
AVISO = 0.90

def tamanhos(elf):
    saida = subprocess.run(["arm-none-eabi-size", elf],
                           capture_output=True, text=True, check=True).stdout
    text, data, bss = map(int, saida.splitlines()[1].split()[:3])
    return text, data, bss

def main():
    text, data, bss = tamanhos(sys.argv[1])
    flash, ram = text + data, data + bss
    print(f"Flash: {flash} de {SLOT_APP} bytes ({100 * flash / SLOT_APP:.1f} %)")
    print(f"RAM:   {ram} de {RAM} bytes ({100 * ram / RAM:.1f} %)")
    if flash > SLOT_APP:
        print(f"ERRO: o firmware passa {flash - SLOT_APP} bytes do espaço da aplicação.")
        return 1
    if ram > RAM:
        print(f"ERRO: a RAM estática passa {ram - RAM} bytes.")
        return 1
    if flash > AVISO * SLOT_APP:
        print("AVISO: flash acima de 90 %.")
    return 0

if __name__ == "__main__":
    sys.exit(main())`;
