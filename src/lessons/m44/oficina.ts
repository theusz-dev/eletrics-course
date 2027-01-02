/**
 * Lesson 44.8: the complete test bench for the data logger of lesson 42.9.
 * Each board drawn from the lot has at most one defect; the student runs the
 * suite, reads the report and names the defect. Pure; tested in m44.test.ts.
 */

export type DefeitoLogger = 'nenhum' | 'versao' | 'sono' | 'sensor' | 'relogio' | 'corrupcao';

export interface TesteLogger {
  id: string;
  nome: string;
  medido: string;
  limite: string;
  passou: boolean;
}

export const DEFEITOS: { id: DefeitoLogger; texto: string; porque: string }[] = [
  {
    id: 'nenhum',
    texto: 'Nenhum: a placa está boa',
    porque: 'Todos os testes passaram; a placa vai para a caixa com o relatório.',
  },
  {
    id: 'versao',
    texto: 'Firmware errado gravado na placa',
    porque:
      'test_versao compara a resposta de VERSAO com o arquivo que devia ter sido gravado. 0.9.8 é a versão antiga: o gravador usou o .bin errado.',
  },
  {
    id: 'sono',
    texto: 'O firmware não entra em sono profundo',
    porque:
      'Acordada, a placa gasta uns 14 mA; dormindo, deveria ficar abaixo de 0,1 mA. Uma tarefa que nunca bloqueia (ou uma interrupção que não para) impede o sono.',
  },
  {
    id: 'sensor',
    texto: 'Sensor de temperatura fora de calibração',
    porque:
      'O valor lido ficou 1,8 °C acima do termômetro de referência, mais que os ±0,5 °C permitidos. Pode ser o sensor ou o coeficiente de calibração gravado errado.',
  },
  {
    id: 'relogio',
    texto: 'Base de tempo errada: amostra mais rápido que o pedido',
    porque:
      'Em 10 s de relógio do computador, a placa registrou 12 amostras. Um divisor de timer errado (ou o cristal trocado) faz o firmware medir o tempo errado.',
  },
  {
    id: 'corrupcao',
    texto: 'O registro corrompe quando falta energia durante a gravação',
    porque:
      'Depois do corte pelo relé, o último bloco voltou com o CRC errado e a placa não percebeu. A gravação precisa marcar o bloco como válido só no fim, depois dos dados e do CRC.',
  },
];

/** Runs the six tests of the workshop on a board with defect `d`. */
export function rodarOficina(d: DefeitoLogger): TesteLogger[] {
  const versao = d === 'versao' ? '0.9.8' : '1.0.3';
  const sono = d === 'sono' ? 14.2 : 0.046; // mA
  const temp = d === 'sensor' ? 26.9 : 25.2; // °C; reference: 25,1 °C
  const amostras = d === 'relogio' ? 12 : 10;
  return [
    {
      id: 'test_versao',
      nome: 'Versão gravada',
      medido: versao,
      limite: '1.0.3',
      passou: versao === '1.0.3',
    },
    {
      id: 'test_consumo_acordada',
      nome: 'Consumo acordada',
      medido: '13,8 mA',
      limite: 'até 25 mA',
      passou: true,
    },
    {
      id: 'test_consumo_dormindo',
      nome: 'Consumo dormindo',
      medido: `${sono.toFixed(sono < 1 ? 3 : 1).replace('.', ',')} mA`,
      limite: 'até 0,100 mA',
      passou: sono <= 0.1,
    },
    {
      id: 'test_temperatura',
      nome: 'Temperatura contra a referência (25,1 °C)',
      medido: `${temp.toFixed(1).replace('.', ',')} °C`,
      limite: '±0,5 °C',
      passou: Math.abs(temp - 25.1) <= 0.5,
    },
    {
      id: 'test_amostragem',
      nome: 'Amostras em 10 s (1 por segundo)',
      medido: String(amostras),
      limite: '9 a 11',
      passou: amostras >= 9 && amostras <= 11,
    },
    {
      id: 'test_queda_de_energia',
      nome: 'Registro íntegro depois do corte pelo relé',
      medido: d === 'corrupcao' ? 'bloco 37 com CRC errado' : '37 blocos, CRC ok',
      limite: 'todos os blocos com CRC ok',
      passou: d !== 'corrupcao',
    },
  ];
}

/** A simple reproducible generator, so draws can be tested. */
export function sortear(semente: number, anterior?: DefeitoLogger): DefeitoLogger {
  let x = (semente * 1103515245 + 12345) >>> 0;
  let d = DEFEITOS[x % DEFEITOS.length]!.id;
  if (d === anterior) {
    x = (x * 1103515245 + 12345) >>> 0;
    d =
      DEFEITOS[
        (DEFEITOS.findIndex((e) => e.id === d) + 1 + (x % (DEFEITOS.length - 1))) % DEFEITOS.length
      ]!.id;
  }
  return d;
}
