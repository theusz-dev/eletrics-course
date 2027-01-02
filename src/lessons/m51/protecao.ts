/**
 * Lesson 51.5: a board with the read-protection levels that most
 * microcontrollers copy from the STM32 (level 0, 1 and 2), facing a debug
 * probe, plus the doors the protection does not close (a maintenance console
 * left in the firmware, an external flash). Pure, tested.
 */

export type NivelRdp = 0 | 1 | 2;
export type Acao =
  'conectar' | 'ler-flash' | 'ler-ram' | 'gravar' | 'voltar-nivel-0' | 'console' | 'flash-externa';
export type Efeito = 'permitido' | 'bloqueado' | 'apagado';

export const ACOES: readonly { id: Acao; nome: string }[] = [
  { id: 'conectar', nome: 'Conectar a sonda SWD' },
  { id: 'ler-flash', nome: 'Ler a flash interna' },
  { id: 'ler-ram', nome: 'Ler a RAM' },
  { id: 'gravar', nome: 'Gravar outro firmware' },
  { id: 'voltar-nivel-0', nome: 'Pedir a volta ao nível 0' },
  { id: 'console', nome: 'Abrir o console na serial' },
  { id: 'flash-externa', nome: 'Ler a flash externa com uma garra' },
];

export interface Placa {
  nivel: NivelRdp;
  /** The firmware still has the factory console on the UART. */
  console: boolean;
  /** Data in the external SPI flash is encrypted. */
  externaCripto: boolean;
  /** The firmware is still there (a regression to level 0 erases it). */
  firmware: boolean;
}

export const placaNova = (): Placa => ({
  nivel: 0,
  console: true,
  externaCripto: false,
  firmware: true,
});

export interface Resposta {
  efeito: Efeito;
  /** What the probe tool prints. */
  saida: string;
  explicacao: string;
  placa: Placa;
}

const FLASH = '0x08000000: 00 50 00 20 C1 01 00 08 ... "WIFI=MinhaCasa123"';

export function tentar(p: Placa, a: Acao): Resposta {
  const r = (efeito: Efeito, saida: string, explicacao: string, placa = p): Resposta => ({
    efeito,
    saida,
    explicacao,
    placa,
  });

  if (a === 'console') {
    if (!p.firmware)
      return r('bloqueado', '(nada responde)', 'A flash foi apagada: não há firmware rodando.');
    return p.console
      ? r(
          'permitido',
          'FAB> dump_config\nwifi_ssid=MinhaCasa\nwifi_senha=MinhaCasa123',
          'A proteção de leitura vale para a sonda. Um console que o próprio firmware oferece passa por cima de qualquer nível.',
        )
      : r('bloqueado', '(nada responde)', 'O firmware de produção não tem mais o console.');
  }
  if (a === 'flash-externa') {
    return p.externaCripto
      ? r(
          'bloqueado',
          '0x000000: 8F 3A D1 07 6C E2 ... (sem texto legível)',
          'A garra lê os bytes, mas estão cifrados com a chave que só o chip tem.',
        )
      : r(
          'permitido',
          '0x000000: "historico: 07:42 Joana; 18:10 Pedro ..."',
          'A memória externa é outro chip: a proteção do microcontrolador não vale para ela. Só a criptografia protege.',
        );
  }

  if (p.nivel === 2)
    return r(
      'bloqueado',
      'Error: no device found (SWD desligado)',
      'No nível 2 a porta de depuração está desligada para sempre. Nem você consegue reabrir: a placa não pode mais ser depurada.',
    );

  if (p.nivel === 0) {
    switch (a) {
      case 'conectar':
        return r(
          'permitido',
          'Info: Cortex-M4 r0p1, SWD conectado',
          'Sem proteção, qualquer sonda conecta.',
        );
      case 'ler-flash':
        return p.firmware
          ? r('permitido', FLASH, 'A flash inteira sai, com o firmware e os segredos dentro.')
          : r('permitido', '0x08000000: FF FF FF FF ...', 'A flash está apagada.');
      case 'ler-ram':
        return r(
          'permitido',
          '0x20000000: 4D 69 6E 68 61 43 61 73 ...',
          'A RAM também, com o que estiver nela agora.',
        );
      case 'gravar':
        return r(
          'permitido',
          'Programming Finished. Verified OK.',
          'Qualquer um grava outro firmware.',
          { ...p, firmware: true },
        );
      case 'voltar-nivel-0':
        return r('permitido', 'Já está no nível 0.', 'Nada muda.');
    }
  }

  // level 1
  switch (a) {
    case 'conectar':
      return r(
        'permitido',
        'Info: Cortex-M4 r0p1, SWD conectado (leitura protegida)',
        'No nível 1 a sonda ainda conecta, para você poder voltar o chip ao nível 0 na bancada.',
      );
    case 'ler-flash':
      return r(
        'bloqueado',
        'Error: flash read failed (read protection active)',
        'Com a sonda ligada, o chip bloqueia qualquer acesso à flash.',
      );
    case 'ler-ram':
      return r(
        'permitido',
        '0x20000000: 4D 69 6E 68 61 43 61 73 ...',
        'Em muitos chips, a RAM e os periféricos continuam acessíveis no nível 1. O que estiver na RAM naquele instante pode vazar, como uma chave já decifrada.',
      );
    case 'gravar':
      return r(
        'bloqueado',
        'Error: flash write failed (protected)',
        'A flash protegida também não aceita gravação pela sonda.',
      );
    case 'voltar-nivel-0':
      return r(
        'apagado',
        'Option bytes: RDP = 0xAA. Mass erase... done.',
        'O chip aceita voltar ao nível 0, mas apaga a flash inteira antes. O atacante fica com uma placa vazia, sem o seu firmware.',
        { ...p, nivel: 0, firmware: false },
      );
  }
}

export const OPCOES_C = `/* Na linha de produção, depois de gravar e testar */
#define RDP_NIVEL_1  0xBBu   /* qualquer valor além de 0xAA e 0xCC */
#define RDP_NIVEL_2  0xCCu   /* permanente */

flash_destravar_option_bytes();
FLASH->OPTR = (FLASH->OPTR & ~FLASH_OPTR_RDP_Msk) | RDP_NIVEL_1;
flash_gravar_option_bytes();   /* reinicia o chip */`;
