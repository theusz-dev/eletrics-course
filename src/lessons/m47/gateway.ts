/**
 * Lesson 47.10: six gateway boards, each with one classic boot, device tree,
 * service or file system fault. The student reads the console, runs a few
 * commands (U-Boot or Linux, depending on how far the board gets) and picks
 * the diagnosis.
 */
import type { TermLine } from '../embarcados/SerialTerminal';
import { err, mainCommand, out, sys } from './shell';

export type Prompt = 'uboot' | 'linux';

export interface Opcao {
  texto: string;
  certo?: boolean;
  porque: string;
}

export interface Caso {
  placa: number;
  queixa: string;
  prompt: Prompt;
  /** Last console lines before the prompt. */
  console: string[];
  opcoes: [Opcao, Opcao, Opcao];
  responde: (cmd: string[], raw: string) => TermLine[] | null;
}

const BOOTARGS_OK = 'console=ttyS0,115200 root=/dev/mmcblk1p2 rootwait ro';

const uboot =
  (bootargs: string) =>
  (w: string[]): TermLine[] | null => {
    if (w[0] === 'printenv' && (w[1] === 'bootargs' || !w[1])) return out(`bootargs=${bootargs}`);
    if (w[0] === 'mmc' && w[1] === 'list')
      return out('mmc@1c0f000: 0 (SD)', 'mmc@1c11000: 1 (eMMC)');
    if (w[0] === 'ls' && w[1] === 'mmc')
      return out(
        '            boot/',
        '            etc/',
        '            sbin/',
        '            usr/',
        '            var/',
        '            data/',
      );
    if (w[0] === 'boot') return null;
    if (w[0] === 'help')
      return out('Comandos deste U-Boot: printenv bootargs, mmc list, ls mmc 1:2, boot');
    return err(`Unknown command '${w[0]}' - try 'help'`);
  };

const SERVICO_OK = [
  '● gateway.service - Gateway de sensores',
  '     Loaded: loaded (/etc/systemd/system/gateway.service; enabled)',
  '     Active: active (running) since Fri 2027-01-01 08:00:07 -03; 2h ago',
  '   Main PID: 312 (gateway)',
];

const linux =
  (extra: (w: string[]) => TermLine[] | null) =>
  (w: string[]): TermLine[] | null => {
    const e = extra(w);
    if (e) return e;
    const [cmd, a1] = w;
    if (cmd === 'systemctl' && a1 === 'status') return out(...SERVICO_OK);
    if (cmd === 'journalctl')
      return out('Jan 01 08:00:07 placa gateway[312]: publicando 31 medidores em MQTT');
    if (cmd === 'dmesg')
      return out(
        '[    1.004421] 1c28400.serial: ttyS2 at MMIO 0x1c28400 (irq = 34, base_baud = 1500000) is a 16550A',
      );
    if (cmd === 'ls' && a1?.startsWith('/dev/tty')) return out('/dev/ttyS0  /dev/ttyS2');
    if (cmd === 'cat' && a1 === '/proc/cmdline') return out(BOOTARGS_OK);
    if (cmd === 'mount')
      return out(
        '/dev/mmcblk1p2 on / type ext4 (ro,relatime)',
        '/dev/mmcblk1p4 on /data type ext4 (rw,relatime)',
      );
    if (cmd === 'help' || cmd === 'ajuda')
      return out(
        'Comandos: systemctl status gateway, journalctl -u gateway, dmesg, ls /dev/ttyS*, cat /proc/cmdline, mount, cat /etc/systemd/system/gateway.service',
      );
    if (cmd === 'cat' && a1 === '/etc/systemd/system/gateway.service') return out(...UNIDADE(true));
    return err(`-bash: ${cmd}: command not found`);
  };

export const UNIDADE = (ok: boolean) => [
  '[Unit]',
  'Description=Gateway de sensores',
  ...(ok ? ['Wants=network-online.target', 'After=network-online.target'] : []),
  '',
  '[Service]',
  'ExecStart=/usr/bin/gateway --config /etc/gateway.toml',
  'Restart=on-failure',
  'RestartSec=5',
  'WatchdogSec=30',
  '',
  '[Install]',
  'WantedBy=multi-user.target',
];

export const CASOS: Caso[] = [
  {
    placa: 1,
    queixa: 'A placa "trava" logo depois de ligar. O LED de atividade pisca normalmente.',
    prompt: 'uboot',
    console: [
      'U-Boot 2024.01',
      'Model: Gateway de sensores',
      'Hit any key to stop autoboot:  0',
      'Starting kernel ...',
      '',
      '(silêncio. Você reiniciou e apertou uma tecla para parar no U-Boot)',
    ],
    opcoes: [
      {
        texto:
          'Os bootargs mandam o console para a ttyS1; o kernel está rodando, mas escreve em outra serial',
        certo: true,
        porque:
          'O printenv mostra console=ttyS1. O LED de atividade piscando já indicava que o sistema estava vivo. Corrija para console=ttyS0,115200.',
      },
      {
        texto: 'O kernel está corrompido e trava ao iniciar',
        porque:
          'Um kernel corrompido costuma gerar erro no U-Boot (Bad Image magic) ou um panic visível. E o LED de atividade não piscaria.',
      },
      {
        texto: 'A DRAM está com defeito',
        porque: 'Com defeito na DRAM, nem o U-Boot chegaria a rodar direito, e ele rodou.',
      },
    ],
    responde: uboot('console=ttyS1,115200 root=/dev/mmcblk1p2 rootwait ro'),
  },
  {
    placa: 2,
    queixa: 'Gravaram a imagem na eMMC com o mesmo script das placas de teste, que usavam cartão.',
    prompt: 'uboot',
    console: [
      'Starting kernel ...',
      '[    1.310442] VFS: Cannot open root device "mmcblk0p2" or unknown-block(179,2): error -6',
      '[    1.318721] Kernel panic - not syncing: VFS: Unable to mount root fs on unknown-block(179,2)',
      '',
      '(Você reiniciou e parou no U-Boot)',
    ],
    opcoes: [
      {
        texto:
          'root= aponta para mmcblk0, que aqui é o slot de cartão vazio; o sistema está na eMMC, mmcblk1',
        certo: true,
        porque:
          'O mmc list mostra o cartão como 0 e a eMMC como 1, e o sistema está na eMMC. Use root=/dev/mmcblk1p2, ou melhor, root=PARTUUID=..., que não depende da ordem.',
      },
      {
        texto: 'Falta o driver de ext4 no kernel',
        porque:
          'Sem o driver de ext4, o erro seria com um dispositivo que existe. O erro -6 (ENXIO) diz que o dispositivo mmcblk0p2 nem existe.',
      },
      {
        texto: 'O device tree está errado e o kernel não acha a eMMC',
        porque:
          'Pode acontecer, mas aqui a eMMC aparece no mmc list, e o nome que o kernel não achou, mmcblk0p2, veio dos bootargs.',
      },
    ],
    responde: uboot('console=ttyS0,115200 root=/dev/mmcblk0p2 rootwait ro'),
  },
  {
    placa: 3,
    queixa: 'O serviço do gateway reinicia sem parar. Nenhum medidor Modbus é lido.',
    prompt: 'linux',
    console: ['placa login: root', '#'],
    opcoes: [
      {
        texto: 'A UART2 está com status = "disabled" no device tree, então /dev/ttyS2 não existe',
        certo: true,
        porque:
          'O ls /dev/ttyS* só mostra a ttyS0, e o dmesg não registra a ttyS2. Ligue a uart2 no device tree (ou num overlay) com status = "okay" e os pinos certos.',
      },
      {
        texto: 'O cabo RS-485 está invertido (A e B trocados)',
        porque:
          'Com A e B trocados, a serial existiria e o erro seria timeout, não "No such file or directory".',
      },
      {
        texto: 'Falta permissão para o usuário do serviço abrir a serial',
        porque: 'Falta de permissão dá "Permission denied". Aqui o arquivo nem existe.',
      },
    ],
    responde: (w) =>
      linux((x) => {
        if (x[0] === 'systemctl')
          return out(
            '● gateway.service - Gateway de sensores',
            '     Active: activating (auto-restart) (Result: exit-code)',
            '    Process: 401 ExecStart=/usr/bin/gateway (code=exited, status=1/FAILURE)',
          );
        if (x[0] === 'journalctl')
          return out(
            'gateway[401]: erro: não consegui abrir /dev/ttyS2: No such file or directory',
            'systemd[1]: gateway.service: Main process exited, code=exited, status=1/FAILURE',
            'systemd[1]: gateway.service: Scheduled restart job, restart counter is at 38.',
          );
        if (x[0] === 'ls' && x[1]?.startsWith('/dev/tty')) return out('/dev/ttyS0');
        if (x[0] === 'dmesg')
          return out(
            '[    0.998112] 1c28000.serial: ttyS0 at MMIO 0x1c28000 (irq = 33, base_baud = 1500000) is a 16550A',
          );
        return null;
      })(w),
  },
  {
    placa: 4,
    queixa:
      'O gateway manda as perguntas Modbus, o LED TX do conversor pisca, mas nenhum medidor responde.',
    prompt: 'linux',
    console: ['placa login: root', '#'],
    opcoes: [
      {
        texto:
          'O RS-485 da UART não foi ligado: o pino DE fica sempre em transmissão e o transceptor nunca escuta a resposta',
        certo: true,
        porque:
          'O dmesg não mostra o rs485 ativo na ttyS2, e o gpioinfo mostra RS485_DE preso em 1. No device tree, a uart2 precisa de rts-gpios (ou do pino de direção) e de linux,rs485-enabled-at-boot-time, ou a aplicação deve ligar o modo com TIOCSRS485.',
      },
      {
        texto: 'O baud rate do gateway está diferente do dos medidores',
        porque:
          'Com baud errado, os medidores até responderiam com erro ou lixo. Aqui a linha nunca volta para recepção, então nem a resposta chega.',
      },
      {
        texto: 'Os medidores estão sem endereço Modbus',
        porque:
          'Todos os 30 ao mesmo tempo? O padrão aparece em todos porque o problema é do gateway.',
      },
    ],
    responde: (w) =>
      linux((x) => {
        if (x[0] === 'journalctl')
          return out(
            'gateway[312]: modbus: timeout lendo o escravo 1',
            'gateway[312]: modbus: timeout lendo o escravo 2',
            'gateway[312]: modbus: timeout lendo o escravo 3',
          );
        if (x[0] === 'dmesg')
          return out(
            '[    1.004421] 1c28800.serial: ttyS2 at MMIO 0x1c28800 (irq = 35, base_baud = 1500000) is a 16550A',
            '(nenhuma linha sobre rs485)',
          );
        if (x[0] === 'gpioinfo')
          return out('\tline  22:\t"RS485_DE"\toutput active-high consumer="gpio-hog" (valor 1)');
        if (x[0] === 'help' || x[0] === 'ajuda')
          return out(
            'Comandos: systemctl status gateway, journalctl -u gateway, dmesg, gpioinfo, ls /dev/ttyS*',
          );
        return null;
      })(w),
  },
  {
    placa: 5,
    queixa:
      'Depois de cada queda de energia, o gateway fica sem publicar. Quando o técnico reinicia o serviço à mão, tudo volta.',
    prompt: 'linux',
    console: ['placa login: root', '#'],
    opcoes: [
      {
        texto: 'A unidade do systemd não espera a rede: falta Wants= e After=network-online.target',
        certo: true,
        porque:
          'O journal mostra a falha de DNS 3 s depois do boot, antes de a rede ter endereço. Com After=network-online.target (e Restart=on-failure com RestartSec), o serviço espera a rede e tenta de novo se ela cair.',
      },
      {
        texto: 'O broker MQTT fica fora do ar depois das quedas de energia',
        porque:
          'O broker está no servidor, longe da queda da fábrica. E reiniciar só o serviço resolve, então o problema é a ordem de partida no gateway.',
      },
      {
        texto: 'O relógio da placa volta para 1970 e o certificado TLS parece inválido',
        porque:
          'É um defeito real e comum em placas sem RTC, mas o erro seria de certificado, não de resolução de nome.',
      },
    ],
    responde: (w) =>
      linux((x) => {
        if (x[0] === 'systemctl')
          return out(
            '● gateway.service - Gateway de sensores',
            '     Active: failed (Result: exit-code) since Fri 2027-01-01 08:00:03 -03',
            '    Process: 298 ExecStart=/usr/bin/gateway (code=exited, status=2)',
          );
        if (x[0] === 'journalctl')
          return out(
            'Jan 01 08:00:03 placa gateway[298]: mqtt: broker.exemplo.com.br: Temporary failure in name resolution',
            "Jan 01 08:00:03 placa systemd[1]: gateway.service: Failed with result 'exit-code'.",
            'Jan 01 08:00:09 placa systemd-networkd[190]: eth0: Gained carrier',
            'Jan 01 08:00:11 placa systemd-networkd[190]: eth0: DHCPv4 address 192.168.0.42/24',
          );
        if (x[0] === 'cat' && x[1] === '/etc/systemd/system/gateway.service')
          return out(...UNIDADE(false).filter((l) => !l.startsWith('Restart')));
        return null;
      })(w),
  },
  {
    placa: 6,
    queixa:
      'Quando a internet cai, o gateway devia guardar as leituras e mandar depois. Nada é guardado.',
    prompt: 'linux',
    console: ['placa login: root', '#'],
    opcoes: [
      {
        texto:
          'A aplicação tenta gravar a fila em /var/lib/gateway, que está no sistema de arquivos raiz somente leitura',
        certo: true,
        porque:
          'O mount mostra a raiz montada com ro, e o journal mostra "Read-only file system". Dados que mudam vão para a partição /data (rw), que sobrevive às atualizações A/B.',
      },
      {
        texto: 'O cartão de memória está cheio',
        porque: 'Cartão cheio dá "No space left on device". A mensagem aqui é outra.',
      },
      {
        texto: 'A raiz deveria ser montada com rw para a aplicação funcionar',
        porque:
          'Isso "resolve" hoje e cria dois problemas: o cartão se desgasta e corrompe em quedas de energia, e a atualização A/B deixa de ser confiável. A raiz fica ro; os dados vão para /data.',
      },
    ],
    responde: (w) =>
      linux((x) => {
        if (x[0] === 'journalctl')
          return out(
            'gateway[312]: fila: não consegui abrir /var/lib/gateway/fila.db: Read-only file system',
            'gateway[312]: mqtt: conexão perdida, 118 leituras descartadas',
          );
        return null;
      })(w),
  },
];

/** Answers a line on the board of `caso`. */
export function comando(caso: Caso, line: string): TermLine[] {
  const w = mainCommand(line);
  if (!w.length) return [];
  const r = caso.responde(w, line);
  if (r === null)
    return [...sys('(a placa reinicia e para no mesmo ponto)'), ...out(...caso.console.slice(-3))];
  return r;
}
