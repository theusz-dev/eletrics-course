/**
 * Lesson 36.10: find out why the lights went out, from a house. Each case is
 * an outage with one cause, from the main breaker of the house to the
 * collapse of a region. The student only does what a resident may do safely:
 * look, ask, test outlets with an appliance or a multimeter, and use the
 * distributor's channels. Nobody touches the pole, the meter or a fallen
 * wire. Results are typical of each case.
 */

export interface OutageCheck {
  id: string;
  label: string;
  /** Result when the grid is normal and the house has energy. */
  normal: string;
}

export const CHECKS: OutageCheck[] = [
  {
    id: 'antes',
    label: 'Lembrar o que aconteceu antes de apagar',
    normal: 'Nada de diferente',
  },
  {
    id: 'quadro',
    label: 'Olhar o quadro de distribuição da casa',
    normal: 'Todos os disjuntores e o DR ligados',
  },
  {
    id: 'tomadas',
    label: 'Testar tomadas de 127 V e o chuveiro de 220 V',
    normal: 'Tudo funciona',
  },
  {
    id: 'medir',
    label: 'Medir com o multímetro numa tomada: fase-neutro e, no 220 V, fase-fase',
    normal: '127 V e 220 V',
  },
  {
    id: 'vizinhos',
    label: 'Perguntar se os vizinhos da mesma rua têm luz',
    normal: 'Têm',
  },
  {
    id: 'rua',
    label: 'Olhar a rua: postes de iluminação, outras ruas e o bairro',
    normal: 'Tudo aceso',
  },
  {
    id: 'poste',
    label: 'Olhar o poste do transformador, de longe, do chão',
    normal: 'Nada de diferente, sem barulho',
  },
  {
    id: 'distribuidora',
    label: 'Consultar o aplicativo ou o telefone da distribuidora',
    normal: 'Nenhuma ocorrência na região',
  },
  {
    id: 'noticias',
    label: 'Ouvir o rádio ou ver as notícias no celular',
    normal: 'Nada sobre energia',
  },
];

export interface Outage {
  id: string;
  label: string;
  /** Who is in the dark: house, street, neighbourhood or region. */
  reach: 'casa' | 'parte-da-casa' | 'rua' | 'bairro' | 'regiao';
  symptom: string;
  /** Results that differ from `normal`. */
  results: Record<string, string>;
  /** What the resident does. */
  action: string;
  explanation: string;
}

export const OUTAGES: Outage[] = [
  {
    id: 'geral-da-casa',
    label: 'Disjuntor geral da casa desarmado',
    reach: 'casa',
    symptom: 'Apagou tudo assim que o chuveiro e o forno elétrico foram ligados juntos.',
    results: {
      antes: 'Chuveiro, forno e ferro de passar ligados ao mesmo tempo',
      quadro: 'O disjuntor geral está na posição desligado',
      tomadas: 'Nada funciona',
      medir: '0 V em todas as tomadas',
    },
    action:
      'Desligue o chuveiro e o forno, religue o geral e volte a usar um de cada vez. Se ele desarmar de novo sem nada ligado, chame um eletricista.',
    explanation:
      'Só a sua casa está sem energia e o geral está desarmado: a soma das cargas passou da corrente dele. A rede da rua não tem nada com isso.',
  },
  {
    id: 'falta-de-fase',
    label: 'Falta de uma fase na entrada da casa',
    reach: 'parte-da-casa',
    symptom: 'Metade da casa apagou, a outra metade funciona e o chuveiro só sai frio.',
    results: {
      quadro: 'Todos os disjuntores ligados',
      tomadas: 'Algumas tomadas funcionam, outras não; o chuveiro de 220 V não esquenta',
      medir: '127 V em parte das tomadas, 0 V nas outras; no chuveiro, 0 V entre as fases',
      vizinhos: 'Uns têm luz normal, outros também estão com "meia luz"',
      distribuidora: 'Ocorrência aberta: falta de fase na rua',
    },
    action:
      'Desligue os aparelhos de 220 V e os motores (bomba, geladeira se estiver fraca) e avise a distribuidora. Não mexa no padrão nem no ramal.',
    explanation:
      'A casa bifásica recebe duas fases. Com uma delas faltando, só os circuitos da outra fase funcionam, e o que é de 220 V fica sem tensão. O problema está na rede ou no ramal, antes do medidor: é serviço da distribuidora.',
  },
  {
    id: 'elo-fusivel',
    label: 'Elo fusível do transformador do poste queimado',
    reach: 'rua',
    symptom: 'A rua toda apagou depois de um estalo forte no poste, mas a rua de trás tem luz.',
    results: {
      antes: 'Um estampido e um clarão no poste, durante a chuva',
      quadro: 'Todos os disjuntores ligados',
      tomadas: 'Nada funciona',
      medir: '0 V em todas as tomadas',
      vizinhos: 'A rua inteira, dos dois lados do poste, está sem luz',
      rua: 'As ruas próximas e a iluminação delas estão acesas',
      poste: 'Um dos tubos da chave fusível está pendurado, aberto, no alto do poste',
      distribuidora: 'Ocorrência aberta para a sua rua',
    },
    action:
      'Avise a distribuidora, de preferência com a foto do poste e o número da placa dele. Ninguém sobe ou mexe no poste.',
    explanation:
      'A chave fusível protege o transformador do poste. Quando o elo queima, o tubo cai e fica pendurado, o que se vê do chão. Só as casas daquele transformador apagam. Um raio ou um curto no próprio transformador costuma ser a causa.',
  },
  {
    id: 'religamento-bloqueado',
    label: 'Curto permanente no alimentador, disjuntor da subestação bloqueado',
    reach: 'bairro',
    symptom: 'A luz piscou, voltou, piscou de novo e apagou o bairro inteiro, num dia de vento.',
    results: {
      antes: 'Piscou duas vezes, com um segundo entre elas, e apagou de vez',
      quadro: 'Todos os disjuntores ligados',
      tomadas: 'Nada funciona',
      medir: '0 V em todas as tomadas',
      vizinhos: 'Ninguém tem luz',
      rua: 'O bairro inteiro está escuro; a cidade, lá longe, tem luz',
      distribuidora: 'Ocorrência no alimentador do bairro: árvore sobre a rede',
    },
    action:
      'Desligue aparelhos sensíveis e espere. Se vir fio caído, afaste todo mundo e avise a distribuidora e o 193.',
    explanation:
      'As piscadas são o religamento automático da subestação: o disjuntor abre o curto e tenta de novo. Uma árvore sobre os fios é falta permanente: no religamento o curto volta e o disjuntor bloqueia até a equipe tirar a árvore.',
  },
  {
    id: 'piscou',
    label: 'Falta transitória com religamento bem-sucedido',
    reach: 'bairro',
    symptom: 'A luz piscou uma vez durante a tempestade, os relógios zeraram e tudo voltou.',
    results: {
      antes: 'Um relâmpago perto, a luz sumiu por um segundo e voltou',
      vizinhos: 'Todos viram a piscada, e todos têm luz',
      distribuidora: 'Desligamento de 1 s no alimentador, religado automaticamente',
    },
    action: 'Nada a fazer além de acertar os relógios. Se aparelhos queimaram, há DPS para isso.',
    explanation:
      'Um raio ou um galho encostou um instante na rede, o disjuntor abriu e religou um segundo depois, com o problema já desaparecido. É o religamento fazendo o trabalho dele: sem ele, o bairro ficaria horas no escuro.',
  },
  {
    id: 'regional',
    label: 'Desligamento em cascata na transmissão (apagão regional)',
    reach: 'regiao',
    symptom: 'Apagaram o bairro, a cidade e as cidades vizinhas ao mesmo tempo, num dia comum.',
    results: {
      vizinhos: 'Ninguém tem luz',
      rua: 'A cidade inteira está escura, até os semáforos',
      quadro: 'Todos os disjuntores ligados',
      tomadas: 'Nada funciona',
      medir: '0 V em todas as tomadas',
      distribuidora: 'Aplicativo fora do ar ou com aviso de "ocorrência no sistema de transmissão"',
      noticias: 'Vários estados sem energia; o operador do sistema investiga um desligamento',
    },
    action:
      'Desligue os aparelhos para evitar o tranco da volta, poupe a bateria do celular e espere: a volta é feita em etapas, região por região.',
    explanation:
      'Quando uma linha importante sai e o resto do sistema não segura a perda, outras linhas e usinas desligam em sequência para se proteger, e a frequência cai. Os esquemas de alívio de carga cortam regiões inteiras para salvar o resto. Não há nada errado na sua casa nem na sua rua.',
  },
  {
    id: 'neutro',
    label: 'Neutro rompido na rede (não é falta de energia)',
    reach: 'casa',
    symptom: 'Umas lâmpadas brilham demais, outras quase apagam, e o aparelho de som queimou.',
    results: {
      quadro: 'Todos os disjuntores ligados',
      tomadas: 'Funcionam, mas umas com tensão muito alta e outras muito baixa',
      medir: 'Fase-neutro de 180 V numa tomada e 50 V noutra; fase-fase, 220 V normal',
      vizinhos: 'Alguns têm o mesmo problema',
      distribuidora: 'Ocorrência aberta: neutro rompido na rede secundária',
    },
    action:
      'Desligue o disjuntor geral para proteger os aparelhos e chame a distribuidora com urgência. Não use nada até a tensão normalizar.',
    explanation:
      'Fase-fase normal e fase-neutro variando com a carga é a marca do neutro rompido: sem ele, as cargas das duas fases ficam em série entre 220 V. A aula de sistemas trifásicos do módulo de corrente alternada mostra o porquê.',
  },
];

export const result = (o: Outage, check: string) =>
  o.results[check] ?? CHECKS.find((c) => c.id === check)!.normal;
