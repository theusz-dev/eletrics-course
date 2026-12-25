/**
 * Lesson 21.4: what happens with each way of wiring a smart relay in the
 * 4×2 box.
 */
export type Modelo = 'com-neutro' | 'sem-neutro';
export type Fio = 'nada' | 'fase' | 'neutro' | 'retorno';

export interface Ligacao {
  modelo: Modelo;
  /** Terminal L (supply). */
  l: Fio;
  /** Terminal N (only on the model with neutral). */
  n: Fio;
  /** Terminal of the switched output. */
  saida: Fio;
}

export const FIOS: Record<Fio, string> = {
  nada: 'sem fio',
  fase: 'Fase',
  neutro: 'Neutro',
  retorno: 'Retorno da lâmpada',
};

export type Situacao = 'funciona' | 'curto' | 'perigosa' | 'parada' | 'fantasma';

export interface Veredito {
  situacao: Situacao;
  texto: string;
}

const v = (situacao: Situacao, texto: string): Veredito => ({ situacao, texto });
const rede = (f: Fio) => f === 'fase' || f === 'neutro';

export function avaliarCaixa({ modelo, l, n, saida }: Ligacao): Veredito {
  if (rede(l) && rede(saida) && l !== saida)
    return v(
      'curto',
      'Quando o relé fecha, ele junta fase e neutro: curto-circuito. O disjuntor desarma e o relé pode queimar.',
    );
  if (modelo === 'sem-neutro') {
    if (l === 'fase' && saida === 'retorno')
      return v(
        'fantasma',
        'Funciona, mas o relé se alimenta por uma corrente pequena que passa pela lâmpada. Uma lâmpada LED pode piscar ou ficar fracamente acesa.',
      );
    if (l === 'retorno' && saida === 'fase')
      return v('parada', 'Entrada e saída estão trocadas: siga os bornes do manual.');
    return v('parada', 'Sem caminho da fase até a lâmpada passando pelo relé, nada funciona.');
  }
  if (!rede(l) || !rede(n) || l === n)
    return v('parada', 'A eletrônica do relé precisa de fase em um borne e neutro no outro.');
  if (saida !== 'retorno')
    return v('parada', 'A saída não está ligada ao retorno: a lâmpada não recebe nada.');
  if (l === 'neutro')
    return v(
      'perigosa',
      'A lâmpada acende e apaga, mas o relé corta o neutro: o soquete continua com fase mesmo apagado. Quem trocar a lâmpada pode levar choque.',
    );
  return v('funciona', 'O relé é alimentado o tempo todo e corta a fase que vai para a lâmpada.');
}
