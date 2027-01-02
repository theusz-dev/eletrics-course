/**
 * Lesson 49.9: one week of a LoRaWAN field station (soil moisture and rain
 * every 15 min), with faults the student turns on and firmware strategies
 * that handle them. Pure model: counts readings delivered, wrong readings
 * delivered and the battery estimate.
 */
import { calcular, PADRAO } from './bateria';

export type FalhaId = 'gateway' | 'downlink' | 'reset' | 'sensor';
export type EstrategiaId = 'fila' | 'validar' | 'sessao' | 'sentinela';

export const FALHAS: { id: FalhaId; nome: string }[] = [
  { id: 'gateway', nome: 'Dia 2: o gateway do sítio fica 12 h sem internet' },
  { id: 'downlink', nome: 'Dia 3: alguém manda pelo painel o intervalo 0 em vez de 30' },
  { id: 'reset', nome: 'Dia 4: um pico de tensão reinicia a placa' },
  { id: 'sensor', nome: 'Dia 5: um roedor solta o fio do sensor de solo por 6 h' },
];

export const ESTRATEGIAS: { id: EstrategiaId; nome: string }[] = [
  { id: 'fila', nome: 'Guardar as leituras na flash e mandar as atrasadas em lote' },
  { id: 'validar', nome: 'Recusar downlink fora da faixa de 5 min a 24 h' },
  { id: 'sessao', nome: 'Gravar o DevNonce e a sessão nas settings' },
  { id: 'sentinela', nome: 'Mandar um código de falha quando o sensor não responde' },
];

export interface Semana {
  total: number;
  entregues: number;
  erradas: number;
  anos: number;
  eventos: { dia: number; texto: string; ruim: boolean }[];
  pronto: boolean;
}

const POR_DIA = 96;

export function simularSemana(falhas: FalhaId[], estrategias: EstrategiaId[]): Semana {
  const tem = (s: EstrategiaId) => estrategias.includes(s);
  const total = 7 * POR_DIA;
  let perdidas = 0;
  let erradas = 0;
  let anos = calcular(PADRAO).anos;
  const eventos: Semana['eventos'] = [];
  let offlineDesde: number | null = null;

  if (falhas.includes('gateway')) {
    if (tem('fila')) {
      eventos.push({
        dia: 2,
        texto:
          '48 leituras ficaram na flash e subiram em 5 uplinks de 10 leituras quando a internet voltou.',
        ruim: false,
      });
      anos *= 0.995;
    } else {
      perdidas += 48;
      eventos.push({
        dia: 2,
        texto: '48 leituras foram transmitidas sem ninguém ouvindo e se perderam.',
        ruim: true,
      });
    }
  }

  if (falhas.includes('downlink')) {
    if (tem('validar')) {
      eventos.push({
        dia: 3,
        texto:
          'O firmware recusou o intervalo 0 e respondeu com um código de erro na porta de configuração.',
        ruim: false,
      });
    } else {
      anos = 0.06;
      eventos.push({
        dia: 3,
        texto:
          'O firmware aceitou intervalo 0 e passou a transmitir sem parar. A bateria, que duraria anos, agora dura umas três semanas.',
        ruim: true,
      });
    }
  }

  if (falhas.includes('reset')) {
    if (tem('sessao')) {
      eventos.push({
        dia: 4,
        texto:
          'A placa voltou, leu a sessão das settings e continuou com o FCnt seguinte. Nenhuma leitura perdida.',
        ruim: false,
      });
    } else {
      offlineDesde = 4;
      eventos.push({
        dia: 4,
        texto:
          'A placa voltou com DevNonce = 0 de novo. O servidor já tinha visto esse DevNonce e recusa todo join. A estação fica fora do ar até alguém ir ao sítio.',
        ruim: true,
      });
    }
  }

  if (falhas.includes('sensor')) {
    const caiu = offlineDesde !== null;
    if (!caiu) {
      if (tem('sentinela')) {
        eventos.push({
          dia: 5,
          texto:
            '24 leituras chegaram marcadas como "sensor sem resposta" e o painel gerou um alerta.',
          ruim: false,
        });
      } else {
        erradas += 24;
        eventos.push({
          dia: 5,
          texto:
            '24 leituras chegaram como umidade 0 %. O painel mandou ligar a irrigação à noite.',
          ruim: true,
        });
      }
    }
  }

  if (offlineDesde !== null) perdidas += (7 - offlineDesde) * POR_DIA;

  const entregues = total - perdidas;
  eventos.sort((a, b) => a.dia - b.dia);
  return {
    total,
    entregues,
    erradas,
    anos,
    eventos,
    pronto: entregues / total >= 0.99 && erradas === 0 && anos >= 5,
  };
}
