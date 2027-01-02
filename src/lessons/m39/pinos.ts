/**
 * Lesson 39.4: what a 3,3 V microcontroller pin can drive, and what a 5 V
 * signal does to it. Typical numbers, in the style of common STM32 parts
 * (the datasheet of your chip decides):
 * - Output resistance of a pin around 50 Ω (VOH ≈ VDD − 0,4 V at 8 mA).
 * - Datasheet guarantees the levels up to 8 mA; absolute maximum 25 mA.
 * - Injected current into a protection diode: at most 5 mA.
 */

export const VDD = 3.3;
export const R_PINO = 50;
export const I_RECOMENDADA = 0.008;
export const I_MAXIMA = 0.025;
export const I_INJETADA_MAX = 0.005;

export type Carga = 'led' | 'rele' | 'fita';
export type Driver = 'direto' | 'npn' | 'mosfet-logico' | 'mosfet-comum';

export const CARGAS: Record<Carga, string> = {
  led: 'LED vermelho',
  rele: 'Relé de 5 V (bobina de 70 Ω)',
  fita: 'Fita de LED de 12 V, 1 A',
};

export const DRIVERS: Record<Driver, string> = {
  direto: 'Direto no pino',
  npn: 'Transistor NPN (base com 1 kΩ)',
  'mosfet-logico': 'MOSFET de nível lógico',
  'mosfet-comum': 'MOSFET comum (especificado com 10 V no gate)',
};

export type Veredito = 'ok' | 'alerta' | 'queima' | 'nao-funciona';

export interface Saida {
  /** Current the pin supplies (A). */
  iPino: number;
  /** Current in the load (A). */
  iCarga: number;
  /** Load works (LED lit, relay closed, strip at full brightness). */
  funciona: boolean;
  veredito: Veredito;
  /** Power in the switch (transistor or MOSFET), W. */
  pChave: number;
  texto: string;
  /** Relay without flyback diode: the turn-off spike hits the switch. */
  pico: boolean;
}

const VF_LED = 2.0;
const R_BOBINA = 70;
/** A 5 V relay closes at about 75 % of the rated voltage (typical). */
const V_FECHA = 3.75;
const VBE = 0.75;
const VCE_SAT = 0.2;
const RB = 1000;

function vereditoPino(i: number): Veredito {
  if (i > I_MAXIMA) return 'queima';
  if (i > I_RECOMENDADA) return 'alerta';
  return 'ok';
}

export function acionar(carga: Carga, driver: Driver, rLed: number, diodo: boolean): Saida {
  const pico = carga === 'rele' && !diodo && driver !== 'direto';
  if (carga === 'led') {
    if (driver === 'direto') {
      const i = Math.max(0, (VDD - VF_LED) / (rLed + R_PINO));
      const v = vereditoPino(i);
      return {
        iPino: i,
        iCarga: i,
        funciona: i > 0.001,
        veredito: v,
        pChave: 0,
        pico: false,
        texto:
          v === 'queima'
            ? 'Sem resistor, só a resistência interna do pino limita a corrente: passa do máximo absoluto. O pino e o LED se degradam e podem queimar.'
            : v === 'alerta'
              ? 'Funciona, mas acima da corrente em que a folha de dados garante o nível lógico. Some todos os pinos da porta antes de aceitar.'
              : 'Dentro do recomendado. O LED acende e o pino trabalha folgado.',
      };
    }
    // LED through a switch, fed from 3,3 V with the same resistor.
    const i = Math.max(0, (VDD - VF_LED - 0.1) / Math.max(rLed, 1));
    const iPino = driver === 'npn' ? (VDD - VBE) / (RB + R_PINO) : 0;
    return {
      iPino,
      iCarga: i,
      funciona: true,
      veredito: 'ok',
      pChave: 0.1 * i,
      pico: false,
      texto: 'Funciona, mas é exagero: um LED pequeno cabe no pino com o resistor certo.',
    };
  }

  if (carga === 'rele') {
    if (driver === 'direto') {
      const i = VDD / (R_PINO + R_BOBINA);
      const vBobina = i * R_BOBINA;
      return {
        iPino: i,
        iCarga: i,
        funciona: vBobina >= V_FECHA,
        veredito: 'queima',
        pChave: 0,
        pico: !diodo,
        texto: `A bobina pede mais do que o pino dá: ${(i * 1000).toFixed(1).replace('.', ',')} mA saem do pino, a bobina recebe só ${vBobina.toFixed(2).replace('.', ',')} V e o relé não fecha.${diodo ? '' : ' E, ao desligar, o pico da bobina vai direto para o pino.'}`,
      };
    }
    const iCarga = (5 - VCE_SAT) / R_BOBINA;
    const iPino = driver === 'npn' ? (VDD - VBE) / (RB + R_PINO) : 0;
    const comum = driver === 'mosfet-comum';
    return {
      iPino,
      iCarga: comum ? 0.03 : iCarga,
      funciona: !comum,
      veredito: pico ? 'queima' : comum ? 'nao-funciona' : 'ok',
      pChave: comum ? 0.03 * (5 - 0.03 * R_BOBINA) : VCE_SAT * iCarga,
      pico,
      texto: pico
        ? 'Liga, mas sem o diodo de roda livre cada desligamento gera um pico de dezenas de volts na bobina. A chave morre em algumas semanas.'
        : comum
          ? 'Com 3,3 V no gate, este MOSFET mal começa a conduzir: a bobina não recebe tensão para fechar.'
          : driver === 'npn'
            ? 'O pino só entrega a corrente de base; a corrente da bobina vem dos 5 V pelo transistor. O diodo absorve o pico ao desligar.'
            : 'O gate do MOSFET quase não puxa corrente parada. O diodo absorve o pico ao desligar.',
    };
  }

  // 12 V strip, 1 A.
  if (driver === 'direto') {
    return {
      iPino: 0,
      iCarga: 0,
      funciona: false,
      veredito: 'nao-funciona',
      pChave: 0,
      pico: false,
      texto:
        'Impossível: a fita precisa de 12 V e 1 A; o pino tem 3,3 V e alguns miliampères. Ligar os 12 V num pino queima o chip.',
    };
  }
  if (driver === 'npn') {
    const ib = (VDD - VBE) / (RB + R_PINO);
    const ic = Math.min(1, ib * 100);
    return {
      iPino: ib,
      iCarga: ic,
      funciona: false,
      veredito: 'nao-funciona',
      pChave: ic * (12 - ic * 12),
      pico: false,
      texto: `Com ${(ib * 1000).toFixed(1).replace('.', ',')} mA de base e ganho de uns 100, o transistor deixa passar só ${(ic * 1000).toFixed(0)} mA: a fita fica fraca e o transistor esquenta, fora da saturação.`,
    };
  }
  if (driver === 'mosfet-comum') {
    // About half the current: the MOSFET takes the other half of the 12 V.
    const i = 0.5;
    return {
      iPino: 0,
      iCarga: i,
      funciona: false,
      veredito: 'nao-funciona',
      pChave: i * (12 - i * 12),
      pico: false,
      texto:
        'Com 3,3 V no gate, este MOSFET fica no meio do caminho: a fita acende fraca e o MOSFET esquenta muito. A folha de dados dá a resistência só com 10 V no gate.',
    };
  }
  const rds = 0.04;
  return {
    iPino: 0,
    iCarga: 1,
    funciona: true,
    veredito: 'ok',
    pChave: 1 * 1 * rds,
    pico: false,
    texto:
      'Um MOSFET especificado para 2,5 V no gate conduz por inteiro com 3,3 V: 40 mΩ e 1 A dão 40 mW, nem esquenta.',
  };
}

export type Entrada = 'direto' | 'serie' | 'divisor' | 'tradutor';

export const ENTRADAS: Record<Entrada, string> = {
  direto: 'Direto no pino',
  serie: 'Resistor de 10 kΩ em série',
  divisor: 'Divisor de 10 kΩ e 20 kΩ',
  tradutor: 'Tradutor de nível',
};

/** A 5 V sensor output (about 50 Ω) into a 3,3 V pin that is not 5 V tolerant. */
export function entrada5V(e: Entrada) {
  const vDiodo = VDD + 0.3;
  const rSaida = 50;
  switch (e) {
    case 'direto': {
      const i = (5 - vDiodo) / rSaida;
      return {
        iInjetada: i,
        vPino: vDiodo,
        veredito: 'queima' as Veredito,
        texto: `O diodo de proteção do pino conduz ${(i * 1000).toFixed(0)} mA para o 3,3 V: passa muito do limite. O chip pode queimar, ou pior, ser alimentado pela entrada e funcionar de um jeito estranho.`,
      };
    }
    case 'serie': {
      const i = (5 - vDiodo) / (rSaida + 10_000);
      return {
        iInjetada: i,
        vPino: vDiodo,
        veredito: 'alerta' as Veredito,
        texto: `O resistor limita a corrente no diodo a ${(i * 1000).toFixed(2).replace('.', ',')} mA, abaixo do limite. Serve como remendo para sinais lentos, mas o pino fica em 3,6 V e a corrente vai para o 3,3 V.`,
      };
    }
    case 'divisor': {
      const v = (5 * 20_000) / (20_000 + 10_000 + rSaida);
      return {
        iInjetada: 0,
        vPino: v,
        veredito: 'ok' as Veredito,
        texto:
          'O divisor entrega 3,33 V ao pino: nenhum diodo conduz. Bom para sinais de até algumas centenas de kHz em um só sentido.',
      };
    }
    case 'tradutor':
      return {
        iInjetada: 0,
        vPino: VDD,
        veredito: 'ok' as Veredito,
        texto:
          'O tradutor de nível entrega exatamente 0 e 3,3 V, e alguns modelos funcionam nos dois sentidos (I2C). É a solução de projeto.',
      };
  }
}
