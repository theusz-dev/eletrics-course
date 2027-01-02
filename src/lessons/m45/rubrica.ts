/**
 * Lesson 45.8: the evaluation rubric of the final project (monitoring station
 * with sensors, RTOS, MQTT, OTA, tests and CI). The student rates each
 * criterion from 0 to 3. Pure; tested in m45.test.ts.
 */

export interface Criterio {
  id: string;
  nome: string;
  /** Must reach level 2 for the project to count as ready. */
  obrigatorio: boolean;
  /** Descriptions of levels 1, 2 and 3 (0 is "não tem"). */
  niveis: [string, string, string];
}

export const CRITERIOS: Criterio[] = [
  {
    id: 'funciona',
    nome: 'Funciona na placa',
    obrigatorio: true,
    niveis: [
      'Lê os sensores e mostra no terminal',
      'Publica as leituras por MQTT a cada intervalo configurado e se recupera sozinho quando o Wi-Fi cai',
      'Roda 7 dias seguidos sem travar, com o registro de reinícios e da causa de cada um',
    ],
  },
  {
    id: 'rtos',
    nome: 'Tarefas e sincronização',
    obrigatorio: true,
    niveis: [
      'Tudo num laço só',
      'Tarefas separadas para sensores, rede e interface, conversando por filas',
      'Além disso, pilha de cada tarefa medida, watchdog que confere se todas estão vivas',
    ],
  },
  {
    id: 'ota',
    nome: 'Atualização remota',
    obrigatorio: true,
    niveis: [
      'Grava pelo cabo',
      'Atualiza pela rede, com duas partições e volta para a versão anterior se a nova não confirmar que está boa',
      'Além disso, imagem assinada e recusa de versão mais antiga',
    ],
  },
  {
    id: 'testes',
    nome: 'Testes no computador',
    obrigatorio: true,
    niveis: [
      'Alguns testes manuais descritos no README',
      'Testes unitários da lógica (filtros, parser, máquina de estados) rodando no computador',
      'Além disso, dublês para os drivers e cobertura medida dos módulos de lógica',
    ],
  },
  {
    id: 'ci',
    nome: 'Integração contínua',
    obrigatorio: true,
    niveis: [
      'Build só na máquina do autor',
      'CI que compila com -Werror e roda os testes a cada push',
      'Além disso, análise estática e o binário gerado como artefato de cada versão',
    ],
  },
  {
    id: 'hardware',
    nome: 'Hardware documentado',
    obrigatorio: false,
    niveis: [
      'Fotos da montagem',
      'Esquema de ligação, lista de materiais e consumo medido',
      'Placa de circuito própria, com os arquivos de fabricação no repositório',
    ],
  },
  {
    id: 'readme',
    nome: 'README e decisões',
    obrigatorio: true,
    niveis: [
      'Diz o que é e como compilar',
      'Arquitetura com diagrama, decisões de projeto, limitações e como reproduzir',
      'Além disso, um relato de defeito difícil e as medições (tempo, memória, consumo)',
    ],
  },
  {
    id: 'seguranca',
    nome: 'Cuidados de segurança',
    obrigatorio: false,
    niveis: [
      'Senhas no código',
      'Senhas fora do repositório, MQTT com TLS e usuário próprio por dispositivo',
      'Além disso, porta de depuração travada na versão de produção (M51)',
    ],
  },
];

export interface Nota {
  pontos: number;
  maximo: number;
  /** Mandatory criteria still below level 2. */
  faltam: Criterio[];
  pronto: boolean;
}

export function avaliarProjeto(niveis: Readonly<Record<string, number>>): Nota {
  let pontos = 0;
  const faltam: Criterio[] = [];
  for (const c of CRITERIOS) {
    const n = Math.max(0, Math.min(3, niveis[c.id] ?? 0));
    pontos += n;
    if (c.obrigatorio && n < 2) faltam.push(c);
  }
  return { pontos, maximo: CRITERIOS.length * 3, faltam, pronto: faltam.length === 0 };
}
