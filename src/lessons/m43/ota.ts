/**
 * Lesson 43.7: an over-the-air update with two app partitions, signature
 * check and rollback, with faults injected at each stage.
 */

export type OtaFault = 'nenhum' | 'energia' | 'corrompida' | 'assinatura' | 'trava' | 'sem-rede';

export const OTA_FAULTS: readonly { id: OtaFault; name: string }[] = [
  { id: 'nenhum', name: 'Nenhuma falha' },
  { id: 'energia', name: 'Falta energia no meio do download' },
  { id: 'corrompida', name: 'A imagem chega corrompida' },
  { id: 'assinatura', name: 'Alguém troca a imagem por outra, sem a assinatura do fabricante' },
  { id: 'trava', name: 'A versão nova trava logo depois de ligar' },
  { id: 'sem-rede', name: 'A versão nova liga, mas não consegue se conectar' },
];

export interface OtaOptions {
  verifySignature: boolean;
  rollback: boolean;
}

export type OtaEnd = 'atualizado' | 'mantido' | 'rollback' | 'tijolo' | 'invadido';

export interface OtaLogLine {
  stage: string;
  text: string;
  kind: 'ok' | 'aviso' | 'erro';
}

export interface OtaResult {
  log: OtaLogLine[];
  running: string;
  slot: 'ota_0' | 'ota_1';
  end: OtaEnd;
}

export function runOta(fault: OtaFault, o: OtaOptions): OtaResult {
  const log: OtaLogLine[] = [];
  const add = (stage: string, text: string, kind: OtaLogLine['kind'] = 'ok') =>
    log.push({ stage, text, kind });
  add('início', 'Rodando v1.4.0 em ota_0. Servidor anuncia v1.5.0.');
  add('download', 'Apaga ota_1 e grava a imagem nova em blocos de 4 KB, conferindo cada bloco.');
  if (fault === 'energia') {
    add('download', 'Falta energia com 61 % gravados.', 'aviso');
    add('boot', 'O otadata ainda aponta para ota_0: liga em v1.4.0 e recomeça o download depois.');
    return { log, running: 'v1.4.0', slot: 'ota_0', end: 'mantido' };
  }
  add('verificação', 'Calcula o SHA-256 da imagem inteira e compara com o do manifesto.');
  if (fault === 'corrompida') {
    add(
      'verificação',
      'O hash não confere. Imagem descartada; ota_1 fica marcada como inválida.',
      'erro',
    );
    return { log, running: 'v1.4.0', slot: 'ota_0', end: 'mantido' };
  }
  if (o.verifySignature) {
    add('verificação', 'Confere a assinatura da imagem com a chave pública gravada no firmware.');
    if (fault === 'assinatura') {
      add(
        'verificação',
        'Assinatura inválida. Imagem recusada e o evento vai para o servidor.',
        'erro',
      );
      return { log, running: 'v1.4.0', slot: 'ota_0', end: 'mantido' };
    }
  } else if (fault === 'assinatura') {
    add('verificação', 'Sem verificação de assinatura, a imagem de outra pessoa passa.', 'aviso');
  }
  add('troca', 'Grava no otadata: próximo boot em ota_1, estado "pendente de verificação".');
  add('boot', 'Reinicia. O bootloader carrega ota_1.');
  if (fault === 'assinatura') {
    add('boot', 'Roda um firmware que não é do fabricante, com acesso às chaves e à rede.', 'erro');
    return { log, running: 'desconhecido', slot: 'ota_1', end: 'invadido' };
  }
  if (fault === 'trava' || fault === 'sem-rede') {
    add(
      'autoteste',
      fault === 'trava'
        ? 'A v1.5.0 trava antes de terminar o autoteste. O watchdog reinicia a placa.'
        : 'A v1.5.0 não conecta ao broker em 60 s. O autoteste falha.',
      'erro',
    );
    if (o.rollback) {
      add(
        'rollback',
        fault === 'trava'
          ? 'O bootloader vê ota_1 ainda pendente depois de um reinício: marca como inválida e volta para ota_0.'
          : 'O firmware chama a função de marcar inválida e reinicia: o bootloader volta para ota_0.',
        'aviso',
      );
      add('boot', 'Liga em v1.4.0 e avisa o servidor que a v1.5.0 falhou neste dispositivo.');
      return { log, running: 'v1.4.0', slot: 'ota_0', end: 'rollback' };
    }
    add(
      'boot',
      fault === 'trava'
        ? 'Sem rollback, o bootloader insiste em ota_1: a placa reinicia sem parar.'
        : 'Sem rollback, a placa fica na v1.5.0, sem rede, e não recebe mais atualizações.',
      'erro',
    );
    return { log, running: 'v1.5.0', slot: 'ota_1', end: 'tijolo' };
  }
  add('autoteste', 'A v1.5.0 conecta ao Wi-Fi e ao broker, lê o sensor e publica.');
  add('confirmação', 'Marca ota_1 como válida. A partir de agora, este é o firmware.');
  return { log, running: 'v1.5.0', slot: 'ota_1', end: 'atualizado' };
}

export const PARTITIONS: readonly { name: string; type: string; offset: string; size: string }[] = [
  { name: 'nvs', type: 'dados (configuração)', offset: '0x9000', size: '24 KB' },
  { name: 'otadata', type: 'dados (qual imagem ligar)', offset: '0xF000', size: '8 KB' },
  { name: 'phy_init', type: 'dados (calibração do rádio)', offset: '0x11000', size: '4 KB' },
  { name: 'ota_0', type: 'aplicação', offset: '0x20000', size: '1,5 MB' },
  { name: 'ota_1', type: 'aplicação', offset: '0x1A0000', size: '1,5 MB' },
];
