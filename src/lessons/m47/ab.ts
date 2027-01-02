/**
 * Lesson 47.9: an A/B update step by step, with a power cut at any step.
 * Compared with writing the new image over the only root partition. The
 * boot counter follows U-Boot's bootcount/bootlimit/altbootcmd scheme; the
 * update tools (RAUC, SWUpdate, Mender) implement the same idea.
 */

export type Modo = 'ab' | 'unica';

export interface Passo {
  id: string;
  nome: string;
  explica: string;
}

export const PASSOS: Record<Modo, Passo[]> = {
  ab: [
    {
      id: 'baixar',
      nome: 'Baixar a versão 2',
      explica:
        'A imagem nova chega pela rede e é conferida pela assinatura. O sistema continua rodando da partição A.',
    },
    {
      id: 'gravar',
      nome: 'Gravar na partição B',
      explica: 'A versão 2 é escrita na partição B, que está parada. A partição A nem é tocada.',
    },
    {
      id: 'conferir',
      nome: 'Conferir a partição B',
      explica: 'Lê o que foi gravado e compara o hash com o do pacote. Só segue se bater.',
    },
    {
      id: 'trocar',
      nome: 'Trocar o slot no bootloader',
      explica:
        'Grava no ambiente do U-Boot: slot=B, upgrade_available=1, bootcount=0. O ambiente tem duas cópias, então a troca é atômica: vale a antiga ou a nova, nunca metade.',
    },
    {
      id: 'reiniciar',
      nome: 'Reiniciar na B',
      explica: 'O U-Boot soma 1 ao bootcount e inicia a partição B.',
    },
    {
      id: 'testar',
      nome: 'Testar a versão 2',
      explica:
        'Um serviço confere se a aplicação subiu, se a rede funciona e se o servidor responde.',
    },
    {
      id: 'confirmar',
      nome: 'Confirmar a B',
      explica:
        'Grava upgrade_available=0. A partir daqui, B é o sistema bom, e A vira a reserva para a próxima atualização.',
    },
  ],
  unica: [
    { id: 'baixar', nome: 'Baixar a versão 2', explica: 'A imagem nova chega pela rede.' },
    {
      id: 'gravar',
      nome: 'Gravar por cima do sistema',
      explica:
        'A versão 2 é escrita na mesma partição de onde o sistema está rodando. Por alguns minutos, ela tem metade da versão 1 e metade da versão 2.',
    },
    { id: 'reiniciar', nome: 'Reiniciar', explica: 'A placa inicia o que estiver na partição.' },
  ],
};

export type Desfecho = 'v1' | 'v2' | 'rollback' | 'tijolo';

export interface Simulacao {
  desfecho: Desfecho;
  slot: 'A' | 'B';
  versao: 1 | 2 | null;
  texto: string;
  /** Console of the next boot. */
  console: string[];
}

export const BOOTLIMIT = 3;

/**
 * `corte`: index of the step during which the power is cut (−1 = no cut).
 * `v2Quebrada`: version 2 has a bug that stops the application from starting.
 */
export function simular(modo: Modo, corte: number, v2Quebrada: boolean): Simulacao {
  const passos = PASSOS[modo];
  const id = corte >= 0 ? passos[corte]?.id : undefined;

  if (modo === 'unica') {
    if (id === 'gravar')
      return {
        desfecho: 'tijolo',
        slot: 'A',
        versao: null,
        texto:
          'A partição ficou com metade de cada versão. O kernel não acha um sistema inteiro e a placa não inicia. Alguém vai precisar ir até ela com um cabo serial ou trocar o cartão.',
        console: [
          'Starting kernel ...',
          '[    1.410023] EXT4-fs error (device mmcblk0p2): bad inode',
          '[    1.502118] Kernel panic - not syncing: No working init found.',
        ],
      };
    if (id === 'baixar')
      return {
        desfecho: 'v1',
        slot: 'A',
        versao: 1,
        texto: 'Nada foi gravado ainda. A placa volta com a versão 1 e baixa de novo.',
        console: ['placa login:'],
      };
    if (v2Quebrada)
      return {
        desfecho: 'tijolo',
        slot: 'A',
        versao: 2,
        texto:
          'A gravação terminou, mas a versão 2 tem um defeito e a aplicação não sobe. Não há outra versão para onde voltar: o produto está parado até alguém mandar uma correção, se a rede ainda funcionar.',
        console: ['[FAILED] Failed to start Gateway de sensores.', 'placa login:'],
      };
    return {
      desfecho: 'v2',
      slot: 'A',
      versao: 2,
      texto: 'Deu certo desta vez. O risco estava na janela da gravação.',
      console: ['[  OK  ] Started Gateway de sensores.', 'placa login:'],
    };
  }

  const antesDaTroca = id === 'baixar' || id === 'gravar' || id === 'conferir';
  if (antesDaTroca)
    return {
      desfecho: 'v1',
      slot: 'A',
      versao: 1,
      texto:
        'A troca ainda não foi gravada, então o U-Boot inicia a partição A, inteira. A atualização recomeça do zero, e a B meio gravada é sobrescrita.',
      console: ['slot=A', 'Starting kernel ...', 'placa login:'],
    };
  if (id === 'trocar')
    return {
      desfecho: 'v1',
      slot: 'A',
      versao: 1,
      texto:
        'O corte pegou a gravação do ambiente. Como ele tem duas cópias com contador, o U-Boot usa a última cópia inteira, que ainda diz slot=A. Nenhum estado intermediário é possível.',
      console: [
        'Loading Environment from MMC... *** Warning - bad CRC, using redundant copy',
        'slot=A',
        'Starting kernel ...',
        'placa login:',
      ],
    };
  if (v2Quebrada) {
    const boots = Array.from(
      { length: BOOTLIMIT },
      (_, i) =>
        `slot=B bootcount=${i + 1}  [FAILED] Failed to start Gateway de sensores.  (watchdog reinicia)`,
    );
    return {
      desfecho: 'rollback',
      slot: 'A',
      versao: 1,
      texto: `A versão 2 nunca chega a ser confirmada. A cada boot o U-Boot soma 1 ao contador; ao passar de ${BOOTLIMIT} (bootlimit), ele roda o altbootcmd, que volta para a partição A. O produto se recupera sozinho e avisa o servidor que a atualização falhou.`,
      console: [
        ...boots,
        `bootcount=${BOOTLIMIT + 1} > bootlimit=${BOOTLIMIT}: executando altbootcmd`,
        'slot=A',
        'placa login:',
      ],
    };
  }
  if (id === 'reiniciar' || id === 'testar')
    return {
      desfecho: 'v2',
      slot: 'B',
      versao: 2,
      texto:
        'A placa volta na partição B com bootcount=2, ainda abaixo do limite. O teste roda de novo, passa e a B é confirmada.',
      console: [
        'slot=B bootcount=2',
        'Starting kernel ...',
        '[  OK  ] Started Gateway de sensores.',
        'upgrade_available=0',
        'placa login:',
      ],
    };
  if (id === 'confirmar')
    return {
      desfecho: 'v2',
      slot: 'B',
      versao: 2,
      texto:
        'Se o corte pegou a confirmação antes de gravar, a B é testada mais uma vez e confirmada. Se pegou depois, a B já é o sistema bom. Nos dois casos termina na versão 2.',
      console: [
        'slot=B',
        'Starting kernel ...',
        '[  OK  ] Started Gateway de sensores.',
        'placa login:',
      ],
    };
  return {
    desfecho: 'v2',
    slot: 'B',
    versao: 2,
    texto: 'Sem cortes: a versão 2 está rodando da partição B e a A fica como reserva.',
    console: [
      'slot=B',
      'Starting kernel ...',
      '[  OK  ] Started Gateway de sensores.',
      'placa login:',
    ],
  };
}
