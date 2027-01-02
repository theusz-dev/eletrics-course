/**
 * Lesson 53.8: a fault-injection campaign on the workshop heater. The
 * student picks which safety mechanisms the firmware and the board have, and
 * each of eight injected faults ends in one of three ways: the firmware puts
 * the heater in its safe state, only the hardware thermal cutoff saves it, or
 * it overheats.
 *
 * The firmware always has a high-temperature cutoff at 75 °C that opens every
 * relay it drives; it trusts the same sensor as the controller.
 */

export type Watchdog = 'nenhum' | 'simples' | 'janela';

export interface Mecanismos {
  faixa: boolean;
  segundoSensor: boolean;
  monitorRele: boolean;
  segundoRele: boolean;
  watchdog: Watchdog;
  crcFlash: boolean;
  testeRam: boolean;
  limitador: boolean;
}

export const NENHUM: Mecanismos = {
  faixa: false,
  segundoSensor: false,
  monitorRele: false,
  segundoRele: false,
  watchdog: 'nenhum',
  crcFlash: false,
  testeRam: false,
  limitador: false,
};

export const TODOS: Mecanismos = {
  faixa: true,
  segundoSensor: true,
  monitorRele: true,
  segundoRele: true,
  watchdog: 'janela',
  crcFlash: true,
  testeRam: true,
  limitador: true,
};

export const MECANISMOS: {
  id: Exclude<keyof Mecanismos, 'watchdog'>;
  nome: string;
  tipo: string;
}[] = [
  { id: 'faixa', nome: 'Verificação de faixa do sensor', tipo: 'firmware' },
  { id: 'segundoSensor', nome: 'Segundo sensor comparado', tipo: 'placa e firmware' },
  { id: 'monitorRele', nome: 'Medição da corrente do aquecedor', tipo: 'placa e firmware' },
  { id: 'segundoRele', nome: 'Segundo relé em série', tipo: 'placa' },
  { id: 'crcFlash', nome: 'CRC da flash no boot e a cada minuto', tipo: 'firmware' },
  { id: 'testeRam', nome: 'Teste de RAM em operação', tipo: 'firmware' },
  { id: 'limitador', nome: 'Limitador térmico de hardware (80 °C)', tipo: 'placa' },
];

export type Fim = 'seguro' | 'limitador' | 'perigo';

export interface Resultado {
  fim: Fim;
  texto: string;
}

export interface Falha {
  id: string;
  nome: string;
  efeito: string;
  avaliar: (m: Mecanismos) => { detectado?: string; corte?: boolean };
}

export const FALHAS: Falha[] = [
  {
    id: 'ntc-aberto',
    nome: 'Sensor A com fio rompido',
    efeito: 'A leitura vai para −40 °C e o controle liga direto.',
    avaliar: (m) =>
      m.faixa
        ? {
            detectado:
              'A verificação de faixa viu −40 °C, impossível dentro de casa, em menos de 1 s.',
          }
        : m.segundoSensor
          ? { detectado: 'O sensor B discordou do A por mais de 2 s.' }
          : {},
  },
  {
    id: 'ntc-solto',
    nome: 'Sensor A descolado do aquecedor',
    efeito: 'Lê 25 °C, o ar da sala: um valor plausível.',
    avaliar: (m) =>
      m.segundoSensor ? { detectado: 'O sensor B discordou do A por mais de 2 s.' } : {},
  },
  {
    id: 'ntc-deriva',
    nome: 'Sensor A com deriva lenta',
    efeito: 'Lê meio grau a menos a cada segundo.',
    avaliar: (m) =>
      m.segundoSensor
        ? { detectado: 'A diferença entre os sensores passou de 5 °C em cerca de 12 s.' }
        : {},
  },
  {
    id: 'rele-colado',
    nome: 'Relé principal colado',
    efeito: 'O firmware manda desligar e o aquecedor continua ligado.',
    avaliar: (m) => {
      const detectado = m.monitorRele
        ? 'A corrente continuou passando com o comando desligado: relé colado, em 1 s.'
        : m.segundoRele
          ? 'O corte por temperatura em 75 °C percebeu o excesso.'
          : 'O corte por temperatura em 75 °C percebeu o excesso, mas o único relé é o que colou.';
      return { detectado, corte: m.segundoRele };
    },
  },
  {
    id: 'laco-travado',
    nome: 'Firmware preso esperando um periférico',
    efeito: 'O laço principal para e o relé fica como estava, ligado.',
    avaliar: (m) =>
      m.watchdog !== 'nenhum'
        ? {
            detectado:
              'O watchdog não foi alimentado e reiniciou o chip; no reinício os relés começam abertos.',
          }
        : {},
  },
  {
    id: 'laco-acelerado',
    nome: 'Firmware perdido num laço curto que alimenta o watchdog',
    efeito: 'Um ponteiro corrompido faz o programa repetir só o trecho que alimenta o watchdog.',
    avaliar: (m) =>
      m.watchdog === 'janela'
        ? { detectado: 'O watchdog de janela foi alimentado cedo demais e reiniciou o chip.' }
        : {},
  },
  {
    id: 'flash',
    nome: 'Bit trocado na flash, no código do controle',
    efeito: 'Uma instrução muda e o controle faz algo imprevisível.',
    avaliar: (m) =>
      m.crcFlash ? { detectado: 'O CRC da flash não bateu com o gravado na fábrica.' } : {},
  },
  {
    id: 'ram',
    nome: 'Célula de RAM com um bit preso em 1',
    efeito: 'A variável do estado do relé nunca chega a "desligado".',
    avaliar: (m) =>
      m.testeRam ? { detectado: 'O teste de RAM em operação achou a célula que não muda.' } : {},
  },
];

export function injetar(f: Falha, m: Mecanismos): Resultado {
  const r = f.avaliar(m);
  const podeCortar = r.corte ?? true;
  if (r.detectado && podeCortar)
    return { fim: 'seguro', texto: `${r.detectado} Estado seguro: relés abertos e alarme aceso.` };
  const prefixo = r.detectado
    ? `${r.detectado} Sem outro jeito de cortar a energia, `
    : 'Ninguém percebeu, e ';
  if (m.limitador)
    return {
      fim: 'limitador',
      texto: `${prefixo}só o limitador térmico abriu, em 80 °C. Salvou, mas o aparelho fica parado até a assistência.`,
    };
  return {
    fim: 'perigo',
    texto: `${prefixo}a temperatura passou de 90 °C: risco de queimadura e de incêndio.`,
  };
}

export function campanha(m: Mecanismos): { falha: Falha; resultado: Resultado }[] {
  return FALHAS.map((falha) => ({ falha, resultado: injetar(falha, m) }));
}
