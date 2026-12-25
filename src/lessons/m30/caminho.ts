/**
 * Lesson 30.1: the path of a message from a phone on home Wi-Fi to the
 * operator's network and back. Distances and delays are typical for a
 * fiber connection in a Brazilian city; the lesson says so.
 */

export interface Hop {
  id: string;
  label: string;
  /** What carries the bits. */
  medium: string;
  /** How a bit looks on that medium. */
  signal: 'radio' | 'eletrico' | 'luz';
  distance: string;
  /** Typical one-way delay of this stretch. */
  delay: string;
  text: string;
}

export const SIGNAL_LABEL: Record<Hop['signal'], string> = {
  radio: 'Ondas de rádio',
  eletrico: 'Tensão em pares de fios',
  luz: 'Pulsos de luz infravermelha',
};

export const HOPS: Hop[] = [
  {
    id: 'celular',
    label: 'Celular até o roteador',
    medium: 'Ar, pelo Wi-Fi',
    signal: 'radio',
    distance: 'Alguns metros',
    delay: '1 a 5 ms, mais com sinal fraco',
    text: 'O rádio do celular modula uma portadora de 2,4 GHz ou 5 GHz. É o trecho mais sensível da casa: paredes, distância e vizinhos no mesmo canal derrubam a velocidade.',
  },
  {
    id: 'roteador',
    label: 'Roteador',
    medium: 'Placa com processador, switch e rádios',
    signal: 'eletrico',
    distance: 'Dentro da caixa',
    delay: 'Menos de 1 ms',
    text: 'Recebe o pacote, troca o endereço de casa pelo endereço público (NAT) e manda para a ONU pelo cabo de rede. Também entrega endereços aos aparelhos (DHCP).',
  },
  {
    id: 'cabo',
    label: 'Cabo de rede até a ONU',
    medium: 'Quatro pares trançados de cobre',
    signal: 'eletrico',
    distance: '1 a 30 m',
    delay: 'Menos de 0,001 ms',
    text: 'Os bits viajam como diferenças de tensão entre os dois fios de cada par. Em gigabit, os quatro pares trabalham ao mesmo tempo, nos dois sentidos.',
  },
  {
    id: 'onu',
    label: 'ONU (o "modem" da fibra)',
    medium: 'Laser e fotodiodo',
    signal: 'luz',
    distance: 'Dentro da caixa',
    delay: 'Menos de 1 ms',
    text: 'É aqui que eletricidade vira luz. Um laser de 1310 nm manda os dados para a central; um fotodiodo recebe, em 1490 nm, o que vem de lá. As duas cores dividem a mesma fibra.',
  },
  {
    id: 'drop',
    label: 'Cabo drop até a caixa no poste',
    medium: 'Uma fibra de vidro mais fina que um fio de cabelo',
    signal: 'luz',
    distance: '50 a 300 m',
    delay: 'Cerca de 0,001 ms',
    text: 'O cabo preto que chega pela fachada. Dentro dele, uma única fibra e dois fios de aço ou de fibra de vidro que aguentam a tração do vão entre o poste e a casa.',
  },
  {
    id: 'cto',
    label: 'Caixa no poste (CTO) e divisores',
    medium: 'Divisores ópticos passivos',
    signal: 'luz',
    distance: 'Dentro da caixa',
    delay: 'Nenhum',
    text: 'O divisor reparte a luz de uma fibra entre 8 ou 16 casas, sem energia nenhuma. Por isso a rede se chama passiva: entre a central e a sua casa não há nada ligado na tomada.',
  },
  {
    id: 'rede',
    label: 'Cabos de distribuição até a central',
    medium: 'Cabos com dezenas a centenas de fibras',
    signal: 'luz',
    distance: '1 a 20 km',
    delay: '5 µs por quilômetro: 0,05 ms em 10 km',
    text: 'Os cabos seguem pelos postes e por dutos até a central da operadora, passando por caixas de emenda. A luz anda no vidro a cerca de dois terços da velocidade no vácuo.',
  },
  {
    id: 'olt',
    label: 'OLT, na central da operadora',
    medium: 'Placas com lasers e fotodiodos',
    signal: 'luz',
    distance: 'Dentro da central',
    delay: 'Menos de 1 ms',
    text: 'A OLT fala com até 64 ou 128 ONUs pela mesma fibra, uma de cada vez na subida. Daqui os dados vão por fibras e roteadores da operadora até o resto da internet.',
  },
];
