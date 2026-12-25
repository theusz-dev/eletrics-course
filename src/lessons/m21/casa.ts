/**
 * Lessons 21.1 and 21.9: what still works in the house when the internet, the
 * router, the hub or the power fails.
 */
export interface Casa {
  internet: boolean;
  /** Mains power. */
  energia: boolean;
  /** Router and hub have a battery backup. */
  nobreak: boolean;
  /** The local hub (automation server and Zigbee radio) is running. */
  central: boolean;
}

export const CASA_NORMAL: Casa = { internet: true, energia: true, nobreak: false, central: true };

export type Funcao =
  'interruptor' | 'app-local' | 'app-nuvem' | 'presenca' | 'voz' | 'sirene' | 'aviso';

export const FUNCOES: Record<Funcao, string> = {
  interruptor: 'Acender a luz no interruptor da parede',
  'app-local': 'Acender pelo celular, pela central de casa',
  'app-nuvem': 'Acender pelo aplicativo do fabricante (nuvem)',
  presenca: 'Luz acender sozinha com o sensor Zigbee',
  voz: 'Pedir ao assistente de voz',
  sirene: 'Sirene do alarme tocar (tem bateria própria)',
  aviso: 'Aviso do alarme chegar ao celular na rua',
};

export interface Resultado {
  ok: boolean;
  motivo: string;
}

const ok = (motivo: string): Resultado => ({ ok: true, motivo });
const nao = (motivo: string): Resultado => ({ ok: false, motivo });

export function testar(casa: Casa, funcao: Funcao): Resultado {
  const roteador = casa.energia || casa.nobreak;
  const central = casa.central && roteador;
  const lampada = casa.energia;
  switch (funcao) {
    case 'interruptor':
      return lampada ? ok('Só precisa de energia na lâmpada.') : nao('A lâmpada está sem energia.');
    case 'app-local':
      if (!lampada) return nao('A lâmpada está sem energia.');
      return central
        ? ok('Tudo acontece dentro da rede de casa.')
        : nao('A central não está funcionando.');
    case 'presenca':
      if (!lampada) return nao('A lâmpada está sem energia.');
      return central
        ? ok('O sensor fala com a central pelo rádio Zigbee, sem passar pela internet.')
        : nao('A regra mora na central, que está parada.');
    case 'app-nuvem':
    case 'voz':
      if (!lampada) return nao('A lâmpada está sem energia.');
      return casa.internet
        ? ok('O pedido vai até o servidor do fabricante e volta.')
        : nao('O pedido precisa ir à nuvem, e não há internet.');
    case 'sirene':
      return ok('A central de alarme tem bateria e sirene próprias.');
    case 'aviso':
      if (!casa.internet) return nao('Sem internet o aviso não sai de casa.');
      return roteador
        ? ok('O roteador está ligado e há internet.')
        : nao('O roteador está sem energia: falta um nobreak.');
  }
}
