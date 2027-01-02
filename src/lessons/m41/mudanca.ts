/**
 * Lesson 41.1: the same change requests applied to two firmwares that do the
 * same thing. One is a single main.c with globals; the other is split into
 * layers. For each change we list the places touched and whether the change
 * can be checked without the board.
 */

export type Firmware = 'espaguete' | 'camadas';

export interface Place {
  file: string;
  what: string;
}

export interface Impact {
  places: Place[];
  lines: number;
  /** The change can be checked by a test on the computer. */
  testable: boolean;
  /** Something unrelated can break. */
  risk: string;
}

export interface ChangeRequest {
  id: string;
  label: string;
  ask: string;
  impact: Record<Firmware, Impact>;
}

export const FIRMWARE_FILES: Record<Firmware, readonly string[]> = {
  espaguete: ['main.c (1.840 linhas, 37 variáveis globais)'],
  camadas: [
    'app/termostato.c',
    'app/console.c',
    'servicos/registro.c',
    'drivers/sht.c',
    'drivers/flash.c',
    'bsp/placa_a.c',
    'hal/i2c_stm32.c',
    'hal/gpio_stm32.c',
    'hal/uart_stm32.c',
  ],
};

export const CHANGES: readonly ChangeRequest[] = [
  {
    id: 'sensor',
    label: 'Trocar o modelo do sensor',
    ask: 'O sensor de temperatura saiu de linha. O substituto tem outro endereço, outro comando e outra fórmula.',
    impact: {
      espaguete: {
        places: [
          { file: 'main.c', what: 'o endereço 0x44 escrito em 6 lugares' },
          { file: 'main.c', what: 'a fórmula de conversão copiada no laço e no console' },
          { file: 'main.c', what: 'o tempo de espera misturado com o pisca do LED' },
          { file: 'main.c', what: 'a interrupção do timer, que lê o sensor "de carona"' },
        ],
        lines: 85,
        testable: false,
        risk: 'O pisca do LED e o console dividem as mesmas variáveis globais com a leitura.',
      },
      camadas: {
        places: [{ file: 'drivers/sht.c', what: 'um driver novo com a mesma interface' }],
        lines: 120,
        testable: true,
        risk: 'Nenhum fora do driver: a aplicação só conhece sensor_ler().',
      },
    },
  },
  {
    id: 'pino',
    label: 'Mudar o LED de pino',
    ask: 'Na placa nova, o LED de status foi para outro pino e acende com 0 em vez de 1.',
    impact: {
      espaguete: {
        places: [
          { file: 'main.c', what: 'GPIOA->BSRR espalhado em 11 lugares' },
          { file: 'main.c', what: 'a inicialização do GPIO' },
          { file: 'main.c', what: 'o tratamento de erro, que pisca o LED à mão' },
        ],
        lines: 24,
        testable: false,
        risk: 'Esquecer um dos 11 lugares deixa o LED invertido só num modo de erro.',
      },
      camadas: {
        places: [{ file: 'bsp/placa_b.c', what: 'o pino e a polaridade do LED, num lugar só' }],
        lines: 3,
        testable: true,
        risk: 'Nenhum: o resto chama led_status(true).',
      },
    },
  },
  {
    id: 'mqtt',
    label: 'Mandar os dados pela rede',
    ask: 'O cliente quer as medidas num servidor, por Wi-Fi, além do console serial.',
    impact: {
      espaguete: {
        places: [
          { file: 'main.c', what: 'o printf das medidas, no meio do laço de controle' },
          { file: 'main.c', what: 'um novo estado no switch gigante do laço' },
          { file: 'main.c', what: 'a espera da rede, que bloqueia o controle' },
          { file: 'main.c', what: 'o buffer da serial, reaproveitado para a rede' },
        ],
        lines: 210,
        testable: false,
        risk: 'Enquanto a rede conecta, o controle de temperatura para.',
      },
      camadas: {
        places: [
          {
            file: 'servicos/publicador.c',
            what: 'um serviço novo que assina o evento "nova medida"',
          },
          { file: 'main.c', what: 'uma linha para ligar o serviço' },
        ],
        lines: 180,
        testable: true,
        risk: 'Baixo: o termostato nem sabe que o publicador existe.',
      },
    },
  },
  {
    id: 'modo',
    label: 'Criar um modo noturno',
    ask: 'Das 22 h às 6 h, o termostato deve aceitar 2 °C a mais e apagar o display.',
    impact: {
      espaguete: {
        places: [
          { file: 'main.c', what: 'três flags novas, combinadas com as cinco que já existem' },
          { file: 'main.c', what: 'ifs no laço, no console e na interrupção do botão' },
        ],
        lines: 60,
        testable: false,
        risk: 'Combinações de flags que ninguém testou: noturno com erro, noturno com manutenção.',
      },
      camadas: {
        places: [
          {
            file: 'app/termostato.c',
            what: 'um estado novo na máquina de estados, com entrada e saída',
          },
        ],
        lines: 40,
        testable: true,
        risk: 'Baixo: a máquina de estados deixa explícito o que acontece em cada estado.',
      },
    },
  },
];

export function summary(f: Firmware, c: ChangeRequest) {
  const i = c.impact[f];
  const files = new Set(i.places.map((p) => p.file)).size;
  return { places: i.places.length, files, lines: i.lines, testable: i.testable };
}
