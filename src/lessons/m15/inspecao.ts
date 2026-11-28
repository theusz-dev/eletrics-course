/*
 * Lesson 15.3: inspect the timer board. Each round shows the board with one
 * of the defects the 3D part can draw (`relay-timer-board`, prop `defect`);
 * the student names it, then reads what causes it, how to confirm it with
 * the meter and how to fix it. The order of the rounds comes from a seed.
 */
import type { TimerDefect } from '../../three/parts/relay-timer-board';

export type BoardDefect = Exclude<TimerDefect, 'nenhum' | 'todos'>;

export interface DefectInfo {
  id: BoardDefect;
  /** Short name, used as the answer option. */
  name: string;
  /** Where to look on the board. */
  where: string;
  /** What gives it away to the eye. */
  sign: string;
  /** How to confirm it with the meter, with the board unplugged. */
  confirm: string;
  /** Why it happens and what else to check. */
  cause: string;
  /** The repair. */
  fix: string;
}

export const DEFECTS: DefectInfo[] = [
  {
    id: 'capacitor-estufado',
    name: 'Capacitor eletrolítico estufado',
    where: 'C1, o capacitor grande ao lado da entrada de 12 V',
    sign: 'O topo, que devia ser plano, abaulou; às vezes a cruz da válvula abre e sai um líquido marrom.',
    confirm:
      'Fora da placa, no capacímetro: a capacitância caiu muito abaixo dos 470 µF, ou ele está em curto.',
    cause:
      'Calor, tensão acima da nominal ou simples idade: o eletrólito ferve e gera gás. É o defeito mais comum em fontes.',
    fix: 'Troque por um de mesma capacitância e tensão igual ou maior, respeitando a polaridade.',
  },
  {
    id: 'resistor-queimado',
    name: 'Resistor queimado',
    where: 'R4, o resistor de base do transistor Q1',
    sign: 'Corpo escurecido no meio, faixas ilegíveis, às vezes rachado; a placa embaixo fica marrom.',
    confirm:
      'Medindo com uma perna levantada: OL (aberto) ou um valor bem diferente do código de cores.',
    cause:
      'O resistor é quase sempre vítima: alguma peça em volta (aqui, Q1 em curto) fez passar corrente demais por ele.',
    fix: 'Ache e troque a causa (teste Q1) e só depois troque R4 por um de mesmo valor e potência.',
  },
  {
    id: 'fusivel-queimado',
    name: 'Fusível rompido',
    where: 'F1, nos clipes ao lado do borne de entrada',
    sign: 'O filamento partiu; se o vidro ficou escuro ou espelhado, o rompimento foi violento (curto).',
    confirm: 'Continuidade entre as tampas, fora dos clipes: OL e sem bip.',
    cause:
      'O fusível fez o trabalho dele. Um rompimento violento indica curto logo depois dele, quase sempre no filtro ou na proteção de entrada.',
    fix: 'Meça a resistência da alimentação para o GND antes de trocar; só então ponha outro de mesma corrente e tipo.',
  },
  {
    id: 'solda-fria',
    name: 'Solda fria',
    where: 'Embaixo da placa, num terminal do borne J2 da carga',
    sign: 'A solda ficou fosca e granulada, como uma bolinha, com um anel escuro em volta do terminal.',
    confirm:
      'Com a carga ligada, a tensão cai no borne quando você mexe no fio; sem energia, a continuidade falha ao forçar o terminal.',
    cause:
      'O terminal esquenta e esfria a cada uso; o borne leva corrente alta e é puxado pelo fio. A solda trinca em volta da perna.',
    fix: 'Limpe, ponha fluxo e refaça a solda com estanho novo até ela ficar lisa e brilhante, em forma de cone.',
  },
  {
    id: 'trilha-rompida',
    name: 'Trilha rompida',
    where: 'Na trilha larga que leva o contato NA do relé até o borne J2',
    sign: 'Uma linha fina atravessando o cobre, com a máscara escurecida em volta (a trilha esquentou).',
    confirm: 'Continuidade entre as duas pontas da trilha: OL, mesmo com as soldas boas.',
    cause:
      'Corrente acima do que a trilha aguenta, ou a placa foi torcida. A trilha esquenta, o cobre afina e parte.',
    fix: 'Raspe a máscara dos dois lados e solde um fio por cima (jumper). Se foi excesso de corrente, reduza a carga.',
  },
];

export const defectInfo = (id: BoardDefect): DefectInfo => DEFECTS.find((d) => d.id === id)!;

/** The five defects in an order fixed by the seed (Fisher-Yates on a small LCG). */
export function roundOrder(seed: number): BoardDefect[] {
  const out = DEFECTS.map((d) => d.id);
  let s = (Math.abs(Math.floor(seed)) * 2_654_435_761) % 4_294_967_296 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    const j = Math.floor((s / 4_294_967_296) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
