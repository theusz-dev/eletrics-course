/**
 * Lesson 44.5: hardware in the loop. A Python script drives a programmable
 * power supply and a multimeter over SCPI, presses the board's button with a
 * relay and reads the serial port. Four boards: one good and three with a
 * defect each. Pure; tested in m44.test.ts.
 */

export type DefeitoBancada = 'nenhum' | 'curto' | 'consumo' | 'botao';

export interface Medida {
  passo: string;
  valor: string;
  limite: string;
  passou: boolean;
}

export interface LinhaLog {
  kind: 'in' | 'out' | 'err' | 'sys';
  text: string;
}

export interface Relatorio {
  log: LinhaLog[];
  medidas: Medida[];
  aprovada: boolean;
  /** The step where the script stopped, when a failure makes the rest pointless. */
  abortou?: string;
}

/** Limits of the test, as in the lesson. */
export const LIMITES = {
  correnteMaxFonte: 0.1, // A: CURR 0.1, the supply's current limit
  repousoMin: 0.002,
  repousoMax: 0.008, // A
  trilhoMin: 3.2,
  trilhoMax: 3.4, // V
};

const fmt = (v: number, casas: number) => v.toFixed(casas).replace('.', ',');

interface PlacaFisica {
  /** Current drawn at 5 V, idle, A. */
  repouso: number;
  trilho: number;
  /** The button line answers when the relay closes. */
  botao: boolean;
  /** A short: draws more than the supply allows. */
  curto: boolean;
}

function fisica(d: DefeitoBancada): PlacaFisica {
  return {
    repouso: d === 'consumo' ? 0.0183 : 0.0041,
    trilho: 3.297,
    botao: d !== 'botao',
    curto: d === 'curto',
  };
}

/** Runs the test script of the lesson on one board. */
export function testarPlaca(d: DefeitoBancada): Relatorio {
  const p = fisica(d);
  const log: LinhaLog[] = [];
  const medidas: Medida[] = [];
  const tx = (inst: string, cmd: string) => log.push({ kind: 'in', text: `${inst} << ${cmd}` });
  const rx = (inst: string, v: string) => log.push({ kind: 'out', text: `${inst} >> ${v}` });
  const sys = (t: string) => log.push({ kind: 'sys', text: t });

  tx('fonte', '*IDN?');
  rx('fonte', 'FONTE-LAB,FL-3005,SN0417,1.08');
  tx('fonte', 'VOLT 5.0');
  tx('fonte', 'CURR 0.1');
  tx('fonte', 'OUTP ON');
  sys('time.sleep(0.5)  # espera a placa iniciar');

  let abortou: string | undefined;
  if (p.curto) {
    tx('fonte', 'MEAS:CURR?');
    rx('fonte', '0.1000');
    tx('fonte', 'MEAS:VOLT?');
    rx('fonte', '0.412');
    medidas.push({
      passo: 'Partida',
      valor: '100 mA (no limite), 0,41 V',
      limite: 'abaixo de 100 mA, 5,0 V',
      passou: false,
    });
    log.push({ kind: 'err', text: 'FALHA: a fonte entrou em limite de corrente. Teste abortado.' });
    abortou = 'Partida';
  } else {
    sys('serial: PRONTO v1.3.1');
    medidas.push({
      passo: 'Partida',
      valor: 'PRONTO v1.3.1',
      limite: 'mensagem PRONTO',
      passou: true,
    });

    tx('fonte', 'MEAS:CURR?');
    rx('fonte', p.repouso.toFixed(4));
    medidas.push({
      passo: 'Consumo em repouso',
      valor: `${fmt(p.repouso * 1000, 1)} mA`,
      limite: `${fmt(LIMITES.repousoMin * 1000, 0)} a ${fmt(LIMITES.repousoMax * 1000, 0)} mA`,
      passou: p.repouso >= LIMITES.repousoMin && p.repouso <= LIMITES.repousoMax,
    });

    tx('multimetro', 'MEAS:VOLT:DC?');
    rx('multimetro', p.trilho.toFixed(3));
    medidas.push({
      passo: 'Trilho de 3,3 V',
      valor: `${fmt(p.trilho, 3)} V`,
      limite: `${fmt(LIMITES.trilhoMin, 1)} a ${fmt(LIMITES.trilhoMax, 1)} V`,
      passou: p.trilho >= LIMITES.trilhoMin && p.trilho <= LIMITES.trilhoMax,
    });

    sys('rele.fechar(); time.sleep(0.2); rele.abrir()');
    if (p.botao) sys('serial: BOTAO 1');
    else sys("serial: readline() devolveu '' (timeout de 1 s)");
    medidas.push({
      passo: 'Botão pelo relé',
      valor: p.botao ? 'BOTAO 1' : 'nada',
      limite: 'BOTAO 1 em até 1 s',
      passou: p.botao,
    });
  }
  sys('finally:');
  tx('fonte', 'OUTP OFF');

  const aprovada = medidas.every((m) => m.passou);
  log.push({
    kind: aprovada ? 'sys' : 'err',
    text: aprovada ? 'RESULTADO: APROVADA' : 'RESULTADO: REPROVADA',
  });
  return { log, medidas, aprovada, ...(abortou ? { abortou } : {}) };
}

export interface CasoBancada {
  placa: number;
  defeito: DefeitoBancada;
  /** Options; the right one first (the widget shuffles). */
  opcoes: { texto: string; certo?: boolean; porque: string }[];
}

export const PLACAS_BANCADA: CasoBancada[] = [
  {
    placa: 1,
    defeito: 'consumo',
    opcoes: [
      {
        texto:
          'Alguma coisa consome 14 mA a mais: um LED de depuração aceso ou o firmware que não entra em repouso',
        certo: true,
        porque:
          'A placa funciona, mas gasta 4 vezes mais que as boas. Numa placa a bateria, isso derruba a autonomia. Meça com o LED tirado e com o firmware de repouso para separar os dois.',
      },
      {
        texto: 'O regulador de 3,3 V está com defeito',
        porque: 'O trilho mediu 3,297 V, dentro do limite. O regulador está bom.',
      },
      {
        texto: 'Um curto na alimentação',
        porque:
          'Com curto, a fonte bateria no limite de 100 mA e a tensão cairia. Aqui a placa iniciou.',
      },
    ],
  },
  {
    placa: 2,
    defeito: 'nenhum',
    opcoes: [
      {
        texto: 'Nenhum defeito: a placa está aprovada',
        certo: true,
        porque:
          'Todas as medidas ficaram dentro dos limites. É assim que uma placa boa aparece no relatório.',
      },
      {
        texto: 'O consumo está alto',
        porque: '4,1 mA está dentro da faixa de 2 a 8 mA.',
      },
      {
        texto: 'O botão não respondeu',
        porque: 'A placa mandou BOTAO 1 logo depois que o relé fechou.',
      },
    ],
  },
  {
    placa: 3,
    defeito: 'curto',
    opcoes: [
      {
        texto: 'Curto na alimentação: a fonte limitou a corrente e a tensão caiu',
        certo: true,
        porque:
          'Com o limite de 100 mA, a fonte segurou a corrente e a tensão caiu para 0,41 V. Sem o limite, a trilha ou o regulador teria queimado. Procure ponte de solda ou capacitor invertido.',
      },
      {
        texto: 'O firmware travou na partida',
        porque:
          'Firmware travado não faz a fonte entrar em limite de corrente. A tensão de 0,41 V mostra um problema elétrico.',
      },
      {
        texto: 'O multímetro está mal ligado',
        porque: 'O script nem chegou ao multímetro: parou na medida da própria fonte.',
      },
    ],
  },
  {
    placa: 4,
    defeito: 'botao',
    opcoes: [
      {
        texto:
          'O pino do botão não vê o contato: resistor de pull-up faltando ou solda fria no conector',
        certo: true,
        porque:
          'Tudo o mais passou, e só o botão falhou. Sem o pull-up, o pino fica flutuando e o firmware não vê a borda. Meça a tensão no pino com o relé aberto: deveria ser 3,3 V.',
      },
      {
        texto: 'A serial está desconectada',
        porque: 'A placa mandou PRONTO pela serial no começo do teste.',
      },
      {
        texto: 'O consumo está alto demais',
        porque: 'O consumo mediu 4,1 mA, dentro da faixa.',
      },
    ],
  },
];

export const BANCADA_PY = `import time
import pyvisa
import serial

rm = pyvisa.ResourceManager()
fonte = rm.open_resource("ASRL/dev/ttyUSB0::INSTR")
multimetro = rm.open_resource("USB0::0x1234::0x5678::MM0001::INSTR")
placa = serial.Serial("/dev/ttyACM0", 115200, timeout=1)
rele = Rele("/dev/ttyUSB1")             # classe da aula, para o módulo de relé USB

try:
    print(fonte.query("*IDN?"))
    fonte.write("VOLT 5.0")
    fonte.write("CURR 0.1")             # limite: protege a placa com curto
    fonte.write("OUTP ON")
    time.sleep(0.5)
    assert placa.readline().startswith(b"PRONTO")

    i = float(fonte.query("MEAS:CURR?"))
    assert 0.002 <= i <= 0.008, f"consumo {i * 1000:.1f} mA"

    v = float(multimetro.query("MEAS:VOLT:DC?"))
    assert 3.2 <= v <= 3.4, f"trilho {v:.3f} V"

    rele.fechar(); time.sleep(0.2); rele.abrir()
    assert placa.readline().strip() == b"BOTAO 1"
finally:
    fonte.write("OUTP OFF")             # desliga mesmo se algo falhar`;
