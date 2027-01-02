/**
 * Lesson 45.6: checklist of a firmware portfolio repository. Items are grouped
 * by what a recruiter or an engineer sees first. Pure; tested in m45.test.ts.
 */

export type Grupo = 'primeiros-30-segundos' | 'engenheiro-abre-o-codigo' | 'diferenciais';

export const GRUPOS: { id: Grupo; nome: string; quem: string }[] = [
  {
    id: 'primeiros-30-segundos',
    nome: 'Os primeiros 30 segundos',
    quem: 'O que um recrutador vê na página do repositório sem rolar muito.',
  },
  {
    id: 'engenheiro-abre-o-codigo',
    nome: 'Quando um engenheiro abre o código',
    quem: 'A pessoa que vai entrevistar você costuma abrir dois ou três arquivos.',
  },
  {
    id: 'diferenciais',
    nome: 'O que separa você dos outros',
    quem: 'Poucos candidatos júnior têm; quem tem é lembrado.',
  },
];

export interface Item {
  id: string;
  grupo: Grupo;
  texto: string;
  porque: string;
}

export const ITENS: Item[] = [
  {
    id: 'frase',
    grupo: 'primeiros-30-segundos',
    texto: 'Uma frase no topo dizendo o que o projeto faz e em que placa',
    porque: 'Sem ela, a pessoa não sabe se vale continuar lendo.',
  },
  {
    id: 'foto',
    grupo: 'primeiros-30-segundos',
    texto: 'Foto ou GIF curto da placa funcionando',
    porque: 'Prova que saiu do computador. É o item que mais chama atenção.',
  },
  {
    id: 'selo-ci',
    grupo: 'primeiros-30-segundos',
    texto: 'Selo de CI passando (build e testes)',
    porque: 'Mostra, sem abrir nada, que você sabe automatizar.',
  },
  {
    id: 'como-rodar',
    grupo: 'primeiros-30-segundos',
    texto: 'Como compilar, gravar e rodar os testes, com os comandos exatos',
    porque: 'Se não dá para reproduzir, parece que só funciona na sua máquina.',
  },
  {
    id: 'esquema',
    grupo: 'engenheiro-abre-o-codigo',
    texto: 'Esquema de ligação (PDF ou imagem) e lista de materiais',
    porque: 'Firmware sem hardware descrito não pode ser avaliado.',
  },
  {
    id: 'estrutura',
    grupo: 'engenheiro-abre-o-codigo',
    texto: 'Pastas separando lógica, drivers e código da placa',
    porque: 'É a primeira coisa que mostra se você pensa em arquitetura (M41).',
  },
  {
    id: 'testes',
    grupo: 'engenheiro-abre-o-codigo',
    texto: 'Testes unitários que rodam no computador',
    porque: 'Raro em candidatos júnior e pedido em quase toda vaga pleno.',
  },
  {
    id: 'commits',
    grupo: 'engenheiro-abre-o-codigo',
    texto: 'Histórico de commits pequenos, com mensagens claras',
    porque: 'Um único commit "versão final" esconde como você trabalha.',
  },
  {
    id: 'avisos',
    grupo: 'engenheiro-abre-o-codigo',
    texto: 'Compila sem avisos com -Wall -Wextra -Werror',
    porque: 'O entrevistador vai compilar. Avisos passam a impressão de descuido.',
  },
  {
    id: 'medicoes',
    grupo: 'diferenciais',
    texto: 'Medições: tempo de ISR no osciloscópio, consumo, uso de RAM e flash',
    porque: 'Números medidos mostram que você confere, não supõe.',
  },
  {
    id: 'decisoes',
    grupo: 'diferenciais',
    texto: 'Seção "Decisões de projeto" e "Limitações conhecidas"',
    porque: 'Mostra senso crítico; é o assunto preferido das entrevistas.',
  },
  {
    id: 'defeito',
    grupo: 'diferenciais',
    texto: 'Relato de um defeito difícil que você achou e como achou',
    porque: 'Vira a melhor resposta para "conte um problema que você resolveu".',
  },
];

export interface Placar {
  porGrupo: Record<Grupo, { marcados: number; total: number }>;
  /** Items of the first group still missing. */
  faltaNoTopo: Item[];
  pronto: boolean;
}

/** Ready = the whole first group plus at least 3 of the engineer's group. */
export function placar(marcados: ReadonlySet<string>): Placar {
  const porGrupo = Object.fromEntries(
    GRUPOS.map((g) => {
      const itens = ITENS.filter((i) => i.grupo === g.id);
      return [
        g.id,
        { marcados: itens.filter((i) => marcados.has(i.id)).length, total: itens.length },
      ];
    }),
  ) as Placar['porGrupo'];
  const faltaNoTopo = ITENS.filter(
    (i) => i.grupo === 'primeiros-30-segundos' && !marcados.has(i.id),
  );
  const pronto = faltaNoTopo.length === 0 && porGrupo['engenheiro-abre-o-codigo'].marcados >= 3;
  return { porGrupo, faltaNoTopo, pronto };
}
