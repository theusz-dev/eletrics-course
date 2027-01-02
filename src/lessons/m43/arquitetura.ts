/**
 * Lesson 43.1: an IoT product as a chain of blocks (device, Wi-Fi router,
 * internet, broker, backend, phone app). Each block can fail; each design
 * choice decides whether a function degrades, is delayed or is lost.
 */

export type Block = 'wifi' | 'internet' | 'broker' | 'backend' | 'app';

export const BLOCKS: readonly { id: Block; name: string; failure: string }[] = [
  { id: 'wifi', name: 'Roteador Wi-Fi', failure: 'O roteador reinicia ou a casa fica sem luz' },
  { id: 'internet', name: 'Internet', failure: 'A operadora cai' },
  { id: 'broker', name: 'Broker MQTT', failure: 'O broker reinicia numa atualização' },
  { id: 'backend', name: 'Servidor da aplicação', failure: 'O servidor sai do ar por um defeito' },
  { id: 'app', name: 'Aplicativo no celular', failure: 'O celular está sem sinal' },
];

export interface Design {
  /** Device keeps readings in flash when it cannot publish. */
  localBuffer: boolean;
  /** Control logic (turn the heater on) runs on the device, not in the cloud. */
  localControl: boolean;
  /** Broker keeps messages for the backend and the device while they are away. */
  persistentSessions: boolean;
}

export type Outcome = 'ok' | 'atrasa' | 'perde' | 'para';

export interface FunctionResult {
  id: 'historico' | 'valor-atual' | 'controle' | 'comando';
  name: string;
  outcome: Outcome;
  why: string;
}

export function evaluate(down: ReadonlySet<Block>, d: Design): FunctionResult[] {
  const uplinkDown = down.has('wifi') || down.has('internet') || down.has('broker');
  const res: FunctionResult[] = [];

  // readings reach the history database
  let hist: FunctionResult;
  if (uplinkDown)
    hist = d.localBuffer
      ? {
          id: 'historico',
          name: 'Medidas chegam ao histórico',
          outcome: 'atrasa',
          why: 'O dispositivo guarda as medidas na flash e envia quando a conexão volta.',
        }
      : {
          id: 'historico',
          name: 'Medidas chegam ao histórico',
          outcome: 'perde',
          why: 'Sem onde guardar, as medidas feitas sem conexão se perdem.',
        };
  else if (down.has('backend'))
    hist = d.persistentSessions
      ? {
          id: 'historico',
          name: 'Medidas chegam ao histórico',
          outcome: 'atrasa',
          why: 'O broker guarda as mensagens para o servidor e entrega quando ele volta.',
        }
      : {
          id: 'historico',
          name: 'Medidas chegam ao histórico',
          outcome: 'perde',
          why: 'O broker entrega a quem estiver inscrito; com o servidor fora, ninguém recebe.',
        };
  else
    hist = {
      id: 'historico',
      name: 'Medidas chegam ao histórico',
      outcome: 'ok',
      why: 'Todos os elos do dispositivo ao servidor estão de pé.',
    };
  res.push(hist);

  // the app shows the current value
  const viewDown = uplinkDown || down.has('backend') || down.has('app');
  res.push({
    id: 'valor-atual',
    name: 'Aplicativo mostra o valor atual',
    outcome: viewDown ? 'para' : 'ok',
    why: viewDown
      ? 'O valor atual precisa de todos os elos, do sensor até a tela do celular.'
      : 'O valor chega ao aplicativo em poucos segundos.',
  });

  // local control (heater)
  const cloudPath = uplinkDown || down.has('backend');
  res.push({
    id: 'controle',
    name: 'Termostato liga o aquecedor',
    outcome: d.localControl || !cloudPath ? 'ok' : 'para',
    why: d.localControl
      ? 'A decisão roda no próprio dispositivo; a nuvem só recebe o histórico.'
      : cloudPath
        ? 'A decisão está no servidor: sem ele, o aquecedor fica como estava.'
        : 'O servidor decide e manda o comando de volta.',
  });

  // a command from the app reaches the device
  let cmd: FunctionResult;
  if (down.has('app') || down.has('broker') || down.has('backend'))
    cmd = {
      id: 'comando',
      name: 'Comando do aplicativo chega ao dispositivo',
      outcome: down.has('app') ? 'para' : 'perde',
      why: down.has('app')
        ? 'O comando nem sai do celular.'
        : 'O caminho do comando passa pelo broker e pelo servidor.',
    };
  // The phone has its own way to the cloud, so only the house is cut off here.
  else if (down.has('wifi') || down.has('internet'))
    cmd = d.persistentSessions
      ? {
          id: 'comando',
          name: 'Comando do aplicativo chega ao dispositivo',
          outcome: 'atrasa',
          why: 'O broker guarda o comando na sessão do dispositivo e entrega quando ele volta.',
        }
      : {
          id: 'comando',
          name: 'Comando do aplicativo chega ao dispositivo',
          outcome: 'perde',
          why: 'O dispositivo está desconectado e o broker não guarda nada para ele.',
        };
  else
    cmd = {
      id: 'comando',
      name: 'Comando do aplicativo chega ao dispositivo',
      outcome: 'ok',
      why: 'O comando chega em menos de um segundo.',
    };
  res.push(cmd);
  return res;
}
