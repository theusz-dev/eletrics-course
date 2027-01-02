/**
 * Lesson 45.5: the path of a connected device from prototype to store, with
 * three decisions that change the schedule. Durations are typical values for a
 * small Brazilian company with an outsourced factory, labeled as typical in
 * the lesson; real projects vary a lot. Pure; tested in m45.test.ts.
 */

export type Radio = 'nenhum' | 'modulo' | 'proprio';
export type Gravacao = 'manual' | 'jiga';

export interface Escolhas {
  preTesteEmc: boolean;
  radio: Radio;
  gravacao: Gravacao;
  /** Units in the first production run. */
  lote: number;
}

export interface Etapa {
  id: string;
  nome: string;
  semanas: number;
  oQue: string;
}

/** Seconds to program, test and label one unit. */
export const SEGUNDOS_POR_UNIDADE: Record<Gravacao, number> = { manual: 180, jiga: 20 };

/** Extra weeks when the accredited lab fails the product. */
export const REPROVACAO = { comPreTeste: 3, semPreTeste: 10 };

export function etapas(e: Escolhas): Etapa[] {
  const lista: Etapa[] = [
    {
      id: 'conceito',
      nome: 'Prova de conceito',
      semanas: 4,
      oQue: 'Placas de desenvolvimento e jumpers: prova que a ideia funciona.',
    },
    {
      id: 'evt',
      nome: 'Protótipo na placa própria',
      semanas: 8,
      oQue: 'Primeira placa do produto, bring-up e firmware de verdade. Quase sempre há uma segunda revisão.',
    },
  ];
  if (e.preTesteEmc)
    lista.push({
      id: 'pre-emc',
      nome: 'Pré-teste de EMC',
      semanas: 2,
      oQue: 'Uma tarde numa câmara alugada ou com um kit de sondas de campo próximo: acha o problema enquanto mudar a placa ainda é barato.',
    });
  lista.push(
    {
      id: 'dvt',
      nome: 'Validação do projeto',
      semanas: 6,
      oQue: 'Testes de temperatura, queda, vida útil e de todas as funções, com o gabinete final.',
    },
    {
      id: 'laboratorio',
      nome: 'Ensaios em laboratório acreditado',
      semanas: 4,
      oQue: 'EMC (emissão e imunidade) e segurança elétrica, com relatório oficial.',
    },
  );
  if (e.radio !== 'nenhum')
    lista.push({
      id: 'anatel',
      nome: 'Homologação na Anatel',
      semanas: e.radio === 'modulo' ? 4 : 12,
      oQue:
        e.radio === 'modulo'
          ? 'Com um módulo de rádio já homologado, o caminho costuma ser mais curto. Quem confirma o que vale para o seu caso é o organismo de certificação.'
          : 'Rádio desenhado na própria placa: ensaios completos de radiofrequência, certificação por um organismo designado e só então a homologação.',
    });
  lista.push(
    {
      id: 'piloto',
      nome: 'Lote piloto',
      semanas: 6,
      oQue: 'Algumas centenas de unidades na fábrica, para acertar a montagem, a gravação e o teste final.',
    },
    {
      id: 'producao',
      nome: 'Produção e estoque na loja',
      semanas: 4 + Math.ceil(horasDeGravacao(e) / 40),
      oQue: 'Montagem do lote, gravação do firmware, número de série, teste final, embalagem e envio.',
    },
  );
  return lista;
}

/** Hours of programming and final test for the whole run. */
export function horasDeGravacao(e: Escolhas): number {
  return (e.lote * SEGUNDOS_POR_UNIDADE[e.gravacao]) / 3600;
}

export interface Prazo {
  semanas: number;
  /** Total if the accredited lab fails the first attempt. */
  seReprovar: number;
}

export function prazo(e: Escolhas): Prazo {
  const semanas = etapas(e).reduce((s, x) => s + x.semanas, 0);
  return {
    semanas,
    seReprovar: semanas + (e.preTesteEmc ? REPROVACAO.comPreTeste : REPROVACAO.semPreTeste),
  };
}
