/**
 * Lesson 25.9: the bicycle that lost range. Four possible causes, each with
 * the readings a technician would take, computed from the pack model of
 * lesson 25.3. Unit-tested.
 */
import { agedPack, charge, freshPack, groupVoltages, ride, type Group } from './bms';
import { fmt } from './fmt';

export type Cause = 'grupo' | 'desbalanceada' | 'carregador' | 'freio';
export type Reading = 'total' | 'repouso' | 'subida' | 'capacidade' | 'carregador' | 'roda';

export const CAUSES: readonly (readonly [Cause, string])[] = [
  ['grupo', 'Um grupo de células perdeu capacidade'],
  ['desbalanceada', 'Grupos desbalanceados, células boas'],
  ['carregador', 'Carregador não completa a carga'],
  ['freio', 'A bateria está boa: o problema é mecânico'],
];

export const READINGS: readonly (readonly [Reading, string])[] = [
  ['total', 'Tensão da bateria logo depois da carga completa'],
  ['repouso', 'Tensão de cada grupo, em repouso, com a bateria cheia'],
  ['subida', 'Tensão de cada grupo puxando 25 A (subida forte)'],
  ['capacidade', 'Teste de capacidade: energia até o BMS cortar, a 10 A'],
  ['carregador', 'Tensão de saída do carregador, sem a bateria'],
  ['roda', 'Girar a roda com a mão, motor desligado'],
];

/** The pack as it comes back from a full charge with its own charger. */
function chargedPack(cause: Cause): Group[] {
  switch (cause) {
    case 'grupo':
      return charge(agedPack(6, 0.6, 3, 0.2));
    case 'desbalanceada': {
      const p = freshPack(0.2);
      p[3]!.q -= 2.4; // group 4 lags by 2,4 Ah: a balancing fault
      return charge(p);
    }
    case 'carregador':
      // Charger stops at 40 V: 4,0 V per group, about 80 % of the charge.
      return freshPack(0.8);
    case 'freio':
      return charge(freshPack(0.2));
  }
}

const list = (v: readonly number[]) => v.map((x, i) => `G${i + 1} ${fmt(x, 'V', 2)}`).join(' · ');

export interface Case {
  cause: Cause;
  pack: Group[];
  readings: Record<Reading, string>;
  /** Energy to the cut (Wh) at 10 A. */
  wh: number;
}

export function buildCase(cause: Cause): Case {
  const pack = chargedPack(cause);
  const rest = groupVoltages(pack, 0);
  const total = rest.reduce((a, b) => a + b, 0);
  const wh = ride(pack, 10).wh;
  const readings: Record<Reading, string> = {
    total: fmt(total, 'V', 1),
    repouso: list(rest),
    subida: list(groupVoltages(pack, 25)),
    capacidade: `${fmt(Math.round(wh / 5) * 5, 'Wh')} (a etiqueta diz 432 Wh)`,
    carregador: cause === 'carregador' ? fmt(40.1, 'V', 1) : fmt(42.0, 'V', 1),
    roda:
      cause === 'freio'
        ? 'A roda para depois de meia volta: a pastilha do freio raspa no disco, e o pneu está com metade da pressão.'
        : 'A roda gira livre por várias voltas.',
  };
  return { cause, pack, readings, wh };
}

export const FEEDBACK: Record<Cause, string> = {
  grupo:
    'O grupo 7 enche antes de todos (o BMS para a carga quando ele chega ao topo, e os outros ficam pela metade) e é o que mais cai na subida. Tem menos capacidade e mais resistência que os outros, e a bateria inteira passou a valer o que ele vale. Trocar um grupo exige células novas iguais, solda a ponto e balanceamento, serviço de oficina especializada; muitas vezes compensa trocar a bateria.',
  desbalanceada:
    'Um grupo fica abaixo dos outros já em repouso, mas na subida cai junto com eles: a resistência é normal, a carga é que está atrasada. Um ciclo de carga longo, até o BMS terminar de balancear, ou uma carga de equalização feita por quem entende, costuma resolver.',
  carregador:
    'A bateria para em 40 V porque o carregador entrega só 40,1 V. Todos os grupos estão iguais e a capacidade é o que cabe até 4,0 V por grupo. Carregador novo, da mesma tensão (42 V para 36 V), resolve.',
  freio:
    'A bateria entrega a capacidade da etiqueta e os grupos estão iguais. A bicicleta gasta mais porque o freio raspa e o pneu está murcho. Regular o freio e calibrar o pneu devolve a autonomia.',
};
