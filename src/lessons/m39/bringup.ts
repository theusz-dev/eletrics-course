/**
 * Lesson 39.7: bring-up of a new board, step by step. Four boards of the same
 * batch: one good and three with a defect each. Each step gives the
 * measurement a person would read on the bench. The order matters: a board
 * with a short, powered without a current limit, burns.
 */

export type PassoId =
  | 'inspecao'
  | 'resistencia'
  | 'energizar'
  | 'tensoes'
  | 'swd'
  | 'clock'
  | 'led'
  | 'serial'
  | 'perifericos';

export interface Passo {
  id: PassoId;
  titulo: string;
  como: string;
}

export const PASSOS: Passo[] = [
  {
    id: 'inspecao',
    titulo: 'Inspeção visual',
    como: 'Lupa ou microscópio: componentes no lugar, polaridade, pontes de solda, pinos do chip.',
  },
  {
    id: 'resistencia',
    titulo: 'Resistência entre 3V3 e GND, sem energia',
    como: 'Multímetro em resistência nos pontos de teste. Centenas de ohms ou mais é normal; perto de zero é curto.',
  },
  {
    id: 'energizar',
    titulo: 'Energizar com a fonte limitada',
    como: 'Fonte de bancada em 5 V com limite de 100 mA, no lugar do USB. Olhe a corrente no visor.',
  },
  {
    id: 'tensoes',
    titulo: 'Medir as tensões',
    como: 'VBUS, 3V3 e VDDA com o multímetro, com a ponta preta no terra da placa.',
  },
  {
    id: 'swd',
    titulo: 'Conectar a sonda SWD',
    como: 'A ferramenta lê o identificador do processador (IDCODE) e a memória.',
  },
  {
    id: 'clock',
    titulo: 'Conferir o clock',
    como: 'Um firmware de teste liga o cristal e põe o clock no pino MCO; meça com o osciloscópio.',
  },
  {
    id: 'led',
    titulo: 'Primeiro firmware: piscar o LED',
    como: 'Gravar o pisca-pisca de 1 Hz pela sonda.',
  },
  {
    id: 'serial',
    titulo: 'Olá pela serial',
    como: 'USART1 a 115.200 bit/s, conversor USB-serial no J3.',
  },
  {
    id: 'perifericos',
    titulo: 'Periféricos, um de cada vez',
    como: 'Varrer o barramento I2C e ler o identificador do sensor.',
  },
];

export type PlacaId = 'placa-1' | 'placa-2' | 'placa-3' | 'placa-4';

export interface Resultado {
  ok: boolean;
  leitura: string;
  /** What it means when it fails, and the fix. */
  achado?: string;
}

interface Placa {
  nome: string;
  falhas: Partial<Record<PassoId, Resultado>>;
}

const BOM: Record<PassoId, Resultado> = {
  inspecao: {
    ok: true,
    leitura: 'Nada de estranho: LED e diodos na posição da serigrafia, chip sem pinos em curto.',
  },
  resistencia: { ok: true, leitura: '3V3 ↔ GND: 1,8 kΩ e subindo (os capacitores carregando).' },
  energizar: {
    ok: true,
    leitura: 'A fonte mostra 5,00 V e 12 mA: o chip sem programa e o LED de alimentação.',
  },
  tensoes: { ok: true, leitura: 'VBUS 5,00 V; 3V3 3,30 V; VDDA 3,29 V.' },
  swd: { ok: true, leitura: 'IDCODE 0x2BA01477: núcleo Cortex-M4 encontrado, flash vazia.' },
  clock: { ok: true, leitura: 'MCO: quadrada de 8,000 MHz. O cristal partiu em 1,2 ms.' },
  led: { ok: true, leitura: 'O LED D1 pisca a 1 Hz. A fonte oscila entre 12 e 16 mA.' },
  serial: { ok: true, leitura: 'O terminal mostra: "placa do sensor, bring-up v0.1: olá!".' },
  perifericos: {
    ok: true,
    leitura: 'Varredura I2C: um dispositivo em 0x44. O identificador do sensor confere.',
  },
};

export const PLACAS: Record<PlacaId, Placa> = {
  'placa-1': { nome: 'Placa 1', falhas: {} },
  'placa-2': {
    nome: 'Placa 2',
    falhas: {
      inspecao: {
        ok: true,
        leitura:
          'À primeira vista, tudo no lugar. (A ponte de solda está escondida sob o pino do regulador.)',
      },
      resistencia: {
        ok: false,
        leitura: '3V3 ↔ GND: 0,4 Ω.',
        achado:
          'Curto no 3V3. Com o microscópio, aparece uma ponte de solda entre a saída do regulador U2 e o terra. Tirar a ponte com malha dessoldadora e medir de novo: 1,8 kΩ.',
      },
    },
  },
  'placa-3': {
    nome: 'Placa 3',
    falhas: {
      clock: {
        ok: false,
        leitura:
          'MCO: nada. O firmware de teste avisa "HSE não partiu em 100 ms, usando o oscilador interno".',
        achado:
          'Os capacitores do cristal são de 100 nF, do rolo errado. O certo é 12 pF. Trocar C9 e C10: o cristal parte.',
      },
    },
  },
  'placa-4': {
    nome: 'Placa 4',
    falhas: {
      perifericos: {
        ok: false,
        leitura:
          'Varredura I2C: nenhum dispositivo. No osciloscópio, SDA e SCL ficam em 0 V o tempo todo.',
        achado:
          'R3 e R4, os pull-ups do I2C, não foram montados. Sem eles, o barramento open-drain nunca sobe. Montar 4,7 kΩ (ou ligar os pull-ups internos só para testar).',
      },
    },
  },
};

/** The result of a step on a board; `limite` is the current limit of the supply. */
export function executar(
  placa: PlacaId,
  passo: PassoId,
  limite: boolean,
  consertados: PassoId[],
): Resultado {
  const p = PLACAS[placa];
  const falha = consertados.includes(passo) ? undefined : p.falhas[passo];
  if (placa === 'placa-2' && passo === 'energizar' && !consertados.includes('resistencia')) {
    return limite
      ? {
          ok: false,
          leitura: 'A fonte entra em limite: 100 mA e só 0,04 V. Nada esquentou.',
          achado:
            'O limite de corrente salvou a placa: há um curto. Desligue e procure, começando pela resistência entre 3V3 e GND.',
        }
      : {
          ok: false,
          leitura: 'A fonte entrega 1,8 A, sai fumaça perto do U2 e a trilha do 3V3 escurece.',
          achado:
            'Sem limite de corrente, o curto queimou a trilha e o regulador. Esta placa foi para a caixa de sucata.',
        };
  }
  return falha ?? BOM[passo];
}

/** Whether the board is lost (short powered without a limit). */
export function queimou(
  placa: PlacaId,
  passo: PassoId,
  limite: boolean,
  consertados: PassoId[],
): boolean {
  return (
    placa === 'placa-2' && passo === 'energizar' && !limite && !consertados.includes('resistencia')
  );
}

/** The bring-up log line for a step. */
export function registro(passo: Passo, r: Resultado): string {
  return `[${r.ok ? 'OK' : 'FALHA'}] ${passo.titulo}: ${r.leitura}`;
}
