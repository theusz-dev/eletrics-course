/**
 * Lesson 36.1: the path of the energy, from the generator of the plant to
 * the outlet, with the voltage and the equipment of each stage. Voltages are
 * the usual levels of the Brazilian grid (typical values, not of a given
 * plant or utility).
 */

export interface Stage {
  id: string;
  label: string;
  /** Typical voltage between phases (V). */
  voltage: number;
  /** Where it happens. */
  where: string;
  /** What the equipment does to the energy. */
  what: string;
  /** Who runs it. */
  who: string;
}

export const STAGES: Stage[] = [
  {
    id: 'gerador',
    label: 'Gerador da usina',
    voltage: 13_800,
    where: 'Casa de força da usina',
    what: 'Transforma o giro da turbina em corrente alternada trifásica de 60 Hz.',
    who: 'Geradora',
  },
  {
    id: 'elevadora',
    label: 'Subestação elevadora',
    voltage: 500_000,
    where: 'Ao lado da usina',
    what: 'Transformadores sobem a tensão para a corrente cair e a linha perder pouco.',
    who: 'Geradora ou transmissora',
  },
  {
    id: 'transmissao',
    label: 'Linha de transmissão',
    voltage: 500_000,
    where: 'Torres de aço, centenas de quilômetros',
    what: 'Leva grandes blocos de energia entre regiões, sem neutro, só três fases.',
    who: 'Transmissora',
  },
  {
    id: 'abaixadora',
    label: 'Subestação abaixadora',
    voltage: 138_000,
    where: 'Perto das cidades',
    what: 'Abaixa a tensão para a subtransmissão que corre em volta e por dentro da cidade.',
    who: 'Transmissora ou distribuidora',
  },
  {
    id: 'distribuicao',
    label: 'Subestação de distribuição',
    voltage: 13_800,
    where: 'Dentro dos bairros',
    what: 'Abaixa para a média tensão e divide a energia em alimentadores, cada um com o seu disjuntor.',
    who: 'Distribuidora',
  },
  {
    id: 'primaria',
    label: 'Rede primária',
    voltage: 13_800,
    where: 'Os três fios do alto do poste',
    what: 'Corre pelas ruas do bairro até os transformadores dos postes.',
    who: 'Distribuidora',
  },
  {
    id: 'poste',
    label: 'Transformador do poste',
    voltage: 220,
    where: 'No poste, perto de algumas dezenas de casas',
    what: 'Abaixa para a baixa tensão e cria o neutro: 220 V entre fases e 127 V entre fase e neutro.',
    who: 'Distribuidora',
  },
  {
    id: 'medidor',
    label: 'Ramal e medidor',
    voltage: 220,
    where: 'Do poste ao padrão de entrada da casa',
    what: 'O medidor conta a energia que passa, em kWh. Daí para dentro, a instalação é sua.',
    who: 'Distribuidora até o medidor; o morador depois dele',
  },
  {
    id: 'tomada',
    label: 'Quadro e tomada',
    voltage: 127,
    where: 'Dentro da casa',
    what: 'O quadro divide a energia em circuitos protegidos por disjuntores, até a tomada.',
    who: 'Morador',
  },
];

/** How many times the voltage is raised or lowered between two stages. */
export const ratioBetween = (a: Stage, b: Stage) => a.voltage / b.voltage;

/**
 * Current in each phase to carry P (W) at the voltage of a stage (V), unity
 * power factor: the reason the voltage goes up.
 */
export const stageCurrent = (power: number, voltage: number) => power / (Math.sqrt(3) * voltage);
