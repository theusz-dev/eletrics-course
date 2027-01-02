/**
 * Lesson 47.2: the boot of a generic ARM Linux board in slow motion, stage by
 * stage, with what the serial console prints. Each fault stops the boot at
 * the stage that depends on the broken piece. Times are typical of a board
 * booting from a microSD card with a trimmed kernel and systemd.
 */

export type EtapaId = 'rom' | 'spl' | 'uboot' | 'kernel' | 'rootfs' | 'init';

export interface Etapa {
  id: EtapaId;
  nome: string;
  onde: string;
  faz: string;
  carrega: string;
  /** Console lines when everything is right. */
  console: string[];
  /** Seconds since power-on when the stage ends (typical). */
  fim: number;
}

export type Falha = 'nenhuma' | 'sem-dtb' | 'console-errado' | 'root-errado' | 'sem-init';

export const FALHAS: { id: Falha; nome: string }[] = [
  { id: 'nenhuma', nome: 'Nenhuma: cartão gravado certo' },
  { id: 'sem-dtb', nome: 'O arquivo do device tree não foi copiado para o cartão' },
  { id: 'console-errado', nome: 'bootargs com console=ttyS1 em vez de ttyS0' },
  { id: 'root-errado', nome: 'bootargs com root=/dev/mmcblk0p3 (partição vazia)' },
  { id: 'sem-init', nome: 'Sistema de arquivos sem /sbin/init' },
];

export const BOOTARGS = 'console=ttyS0,115200 root=/dev/mmcblk0p2 rootwait ro';

export const ETAPAS: Etapa[] = [
  {
    id: 'rom',
    nome: 'ROM de boot',
    onde: 'Gravada dentro do processador na fábrica; ninguém muda',
    faz: 'Lê os pinos de boot, procura um programa válido no cartão, na eMMC, na SPI ou no USB, e copia a primeira etapa para a SRAM interna, porque a DRAM ainda não funciona.',
    carrega: 'SPL (algumas dezenas de KB)',
    console: ['(a ROM quase nunca escreve na serial; se nada aparecer, ela não achou o SPL)'],
    fim: 0.05,
  },
  {
    id: 'spl',
    nome: 'SPL, a primeira etapa do U-Boot',
    onde: 'Começo do cartão (setor fixo que a ROM conhece)',
    faz: 'Ajusta os clocks e a alimentação e treina a DRAM. Com a memória funcionando, carrega o U-Boot completo para ela.',
    carrega: 'U-Boot (cerca de 1 MB)',
    console: [
      'U-Boot SPL 2024.01 (Jan 01 2027 - 09:12:44 +0000)',
      'DRAM: 512 MiB',
      'Trying to boot from MMC1',
    ],
    fim: 0.4,
  },
  {
    id: 'uboot',
    nome: 'U-Boot',
    onde: 'Na DRAM, lido do cartão',
    faz: 'Inicia o cartão, a rede e o USB, espera 1 s por uma tecla, lê as variáveis (bootcmd, bootargs) e carrega o kernel e o device tree na memória.',
    carrega: 'Kernel (Image, ~9 MB) e device tree (placa.dtb, ~40 KB)',
    console: [
      'U-Boot 2024.01 (Jan 01 2027 - 09:12:44 +0000)',
      'Model: Placa de estudo Linux',
      'DRAM:  512 MiB',
      'MMC:   mmc@1c0f000: 0',
      'Hit any key to stop autoboot:  0',
      '9437696 bytes read in 412 ms (21.8 MiB/s)        <- Image',
      '40917 bytes read in 5 ms (7.8 MiB/s)             <- placa.dtb',
      '## Flattened Device Tree blob at 4fa00000',
      'Starting kernel ...',
    ],
    fim: 2.1,
  },
  {
    id: 'kernel',
    nome: 'Kernel Linux',
    onde: 'Na DRAM, no endereço onde o U-Boot o colocou',
    faz: 'Descompacta-se, lê o device tree para saber que hardware existe, inicia a memória virtual e o escalonador e chama o probe de cada driver que combina com um nó do device tree.',
    carrega: 'Drivers da placa e o sistema de arquivos raiz',
    console: [
      '[    0.000000] Booting Linux on physical CPU 0x0000000000 [0x410fd034]',
      '[    0.000000] Linux version 6.6.52 (dev@build) (aarch64-linux-gnu-gcc 13.2.0) #1 SMP PREEMPT',
      '[    0.000000] Machine model: Placa de estudo Linux',
      `[    0.000000] Kernel command line: ${BOOTARGS}`,
      '[    0.812331] mmc0: new high speed SDHC card at address aaaa',
      '[    0.818904] mmcblk0: mmc0:aaaa SD16G 14.8 GiB',
      '[    0.823117]  mmcblk0: p1 p2 p3',
      '[    0.904512] i2c i2c-1: registered',
    ],
    fim: 3.0,
  },
  {
    id: 'rootfs',
    nome: 'Sistema de arquivos raiz',
    onde: 'Partição 2 do cartão (mmcblk0p2)',
    faz: 'O kernel monta a partição indicada em root= como "/" e procura o primeiro programa do espaço do usuário.',
    carrega: '/sbin/init',
    console: [
      '[    1.102876] EXT4-fs (mmcblk0p2): mounted filesystem ro with ordered data mode',
      '[    1.110114] VFS: Mounted root (ext4 filesystem) readonly on device 179:2.',
      '[    1.118402] Run /sbin/init as init process',
    ],
    fim: 3.2,
  },
  {
    id: 'init',
    nome: 'init (systemd)',
    onde: 'Primeiro processo do espaço do usuário, PID 1',
    faz: 'Monta as outras partições, sobe os serviços na ordem das dependências (log, rede, aplicação) e abre o login no console serial.',
    carrega: 'Serviços: journald, rede, a aplicação, o login',
    console: [
      'Welcome to Placa Linux 2027.01!',
      '[  OK  ] Started Journal Service.',
      '[  OK  ] Mounted /data.',
      '[  OK  ] Reached target Network.',
      '[  OK  ] Started Serial Getty on ttyS0.',
      '',
      'placa login:',
    ],
    fim: 6.8,
  },
];

export interface Resultado {
  /** Stages that ran (and printed), in order. */
  etapas: { id: EtapaId; console: string[] }[];
  /** Stage where the boot stopped, or null when it reached the login. */
  parouEm: EtapaId | null;
  sintoma: string;
  explicacao: string;
}

const until = (id: EtapaId) => ETAPAS.slice(0, ETAPAS.findIndex((e) => e.id === id) + 1);

/** Runs the boot with one fault. */
export function boot(falha: Falha): Resultado {
  const normal = (e: Etapa) => ({ id: e.id, console: e.console });
  switch (falha) {
    case 'nenhuma':
      return {
        etapas: ETAPAS.map(normal),
        parouEm: null,
        sintoma: 'Chegou ao login em cerca de 7 s.',
        explicacao: 'Cada etapa achou o que precisava e passou o controle para a seguinte.',
      };
    case 'sem-dtb': {
      const uboot = ETAPAS.find((e) => e.id === 'uboot')!;
      const linhas = uboot.console.slice(0, 6);
      return {
        etapas: [
          ...until('spl').map(normal),
          {
            id: 'uboot',
            console: [
              ...linhas,
              "Failed to load 'placa.dtb'",
              'Bad Linux ARM64 Image magic!',
              'SCRIPT FAILED: continuing...',
              '=>',
            ],
          },
        ],
        parouEm: 'uboot',
        sintoma: 'Parou no prompt do U-Boot (=>).',
        explicacao:
          'Sem o device tree, o U-Boot não tem o que passar ao kernel, e o bootcmd falha. O prompt => é uma boa notícia: a placa, a DRAM e o cartão funcionam. Dali dá para listar o cartão (ls mmc 0:1) e ver o que falta.',
      };
    }
    case 'console-errado':
      return {
        etapas: until('uboot').map(normal),
        parouEm: 'uboot',
        sintoma: 'O console fica mudo depois de "Starting kernel ...".',
        explicacao:
          'O kernel provavelmente iniciou, mas escreve na ttyS1, que não está ligada ao seu adaptador. Parece que a placa travou. Confira os bootargs no U-Boot (printenv bootargs) antes de suspeitar do kernel.',
      };
    case 'root-errado': {
      const kernel = ETAPAS.find((e) => e.id === 'kernel')!;
      return {
        etapas: [
          ...until('uboot').map(normal),
          {
            id: 'kernel',
            console: [
              ...kernel.console.map((l) => l.replace('mmcblk0p2', 'mmcblk0p3')),
              '[    1.310442] VFS: Cannot open root device "mmcblk0p3" or unknown-block(179,3): error -22',
              '[    1.318721] Kernel panic - not syncing: VFS: Unable to mount root fs on unknown-block(179,3)',
            ],
          },
        ],
        parouEm: 'kernel',
        sintoma: 'Kernel panic: "Unable to mount root fs".',
        explicacao:
          'O kernel e os drivers estão bem; ele só não achou um sistema de arquivos na partição pedida em root=. As causas comuns são o número da partição, o nome do dispositivo (mmcblk0 é o cartão numa placa e a eMMC em outra) e um driver de sistema de arquivos que não foi compilado no kernel.',
      };
    }
    case 'sem-init':
      return {
        etapas: [
          ...until('kernel').map(normal),
          {
            id: 'rootfs',
            console: [
              ...ETAPAS.find((e) => e.id === 'rootfs')!.console,
              '[    1.121930] Kernel panic - not syncing: No working init found.  Try passing init= option to kernel.',
            ],
          },
        ],
        parouEm: 'rootfs',
        sintoma: 'Kernel panic: "No working init found".',
        explicacao:
          'A partição montou, mas não há /sbin/init, ou ele foi compilado para outra arquitetura, ou falta a biblioteca C de que ele precisa. É comum depois de copiar um sistema de arquivos incompleto.',
      };
  }
}

/** Seconds from power-on to the login prompt (typical). */
export const TEMPO_ATE_LOGIN = ETAPAS[ETAPAS.length - 1]!.fim;
