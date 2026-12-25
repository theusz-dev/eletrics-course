/**
 * Lesson 21.3: one automation rule (when, if, then), evaluated against the
 * state of the house, and the same rule written as Home Assistant YAML.
 */
export const GATILHOS = {
  presenca: 'Alguém passa na sala',
  porta: 'A porta da rua abre',
  horario: 'O relógio marca 18h',
} as const;
export const CONDICOES = {
  noite: 'é noite (das 18h às 6h)',
  vazia: 'não há ninguém em casa',
  apagada: 'a luz está apagada',
} as const;
export const ACOES = {
  acender: 'Acender a luz da sala',
  sirene: 'Tocar a sirene',
  avisar: 'Mandar um aviso ao celular',
} as const;

export type Gatilho = keyof typeof GATILHOS;
export type Condicao = keyof typeof CONDICOES;
export type Acao = keyof typeof ACOES;

export interface Regra {
  quando: Gatilho;
  se: Condicao[];
  entao: Acao;
}

export interface Mundo {
  hora: number;
  alguemEmCasa: boolean;
  luz: boolean;
}

export const ehNoite = (hora: number) => hora >= 18 || hora < 6;

export function vale(c: Condicao, m: Mundo): boolean {
  if (c === 'noite') return ehNoite(m.hora);
  if (c === 'vazia') return !m.alguemEmCasa;
  return !m.luz;
}

export interface Execucao {
  disparou: boolean;
  explicacao: string;
}

export function avaliar(regra: Regra, evento: Gatilho, mundo: Mundo): Execucao {
  if (evento !== regra.quando)
    return { disparou: false, explicacao: 'Esse evento não é o gatilho da regra.' };
  const falhou = regra.se.filter((c) => !vale(c, mundo));
  if (falhou.length)
    return {
      disparou: false,
      explicacao: `O gatilho aconteceu, mas falta: ${falhou.map((c) => CONDICOES[c]).join('; ')}.`,
    };
  return { disparou: true, explicacao: `Regra executada: ${ACOES[regra.entao].toLowerCase()}.` };
}

const YAML_GATILHO: Record<Gatilho, string[]> = {
  presenca: ['- trigger: state', '  entity_id: binary_sensor.presenca_sala', "  to: 'on'"],
  porta: ['- trigger: state', '  entity_id: binary_sensor.porta_da_rua', "  to: 'on'"],
  horario: ['- trigger: time', "  at: '18:00:00'"],
};
const YAML_CONDICAO: Record<Condicao, string[]> = {
  noite: ['- condition: time', "  after: '18:00:00'", "  before: '06:00:00'"],
  vazia: ['- condition: state', '  entity_id: zone.home', "  state: '0'"],
  apagada: ['- condition: state', '  entity_id: light.sala', "  state: 'off'"],
};
const YAML_ACAO: Record<Acao, string[]> = {
  acender: ['- action: light.turn_on', '  target:', '    entity_id: light.sala'],
  sirene: ['- action: siren.turn_on', '  target:', '    entity_id: siren.alarme'],
  avisar: ['- action: notify.notify', '  data:', '    message: Movimento na casa'],
};

export function yaml(regra: Regra): string {
  const indent = (lines: string[]) => lines.map((l) => `  ${l}`);
  return [
    'triggers:',
    ...indent(YAML_GATILHO[regra.quando]),
    ...(regra.se.length
      ? ['conditions:', ...regra.se.flatMap((c) => indent(YAML_CONDICAO[c]))]
      : []),
    'actions:',
    ...indent(YAML_ACAO[regra.entao]),
  ].join('\n');
}
