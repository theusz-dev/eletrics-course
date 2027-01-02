/**
 * Lesson 53.6: a small water heater kept at 60 °C by an on/off controller,
 * with one, two or three temperature sensors. A fault is injected in sensor A
 * at t = 60 s and the model shows whether the firmware reaches a safe state,
 * keeps running on the healthy sensors, or lets the heater overheat.
 *
 * Thermal model (first order, typical numbers for a small heater):
 *   dT/dt = 2,5 °C/s · ligado − 0,02 /s · (T − 25 °C)
 * From 60 °C it passes 90 °C in about 20 s, which is why a wrong sensor
 * becomes a hazard quickly. The water boils at 100 °C and gets no hotter.
 */

export type Arquitetura = 'um' | 'dois' | 'tres';
export type FalhaSensor = 'nenhuma' | 'aberto' | 'curto' | 'solto' | 'deriva';

export interface ConfigAquecedor {
  arquitetura: Arquitetura;
  falha: FalhaSensor;
  /** Plausibility check: a reading outside 0 °C to 120 °C is a failed sensor. */
  faixa: boolean;
  /** Independent thermal cutoff (hardware) that opens at 80 °C and stays open. */
  limitador: boolean;
}

export type Desfecho =
  'normal' | 'seguro' | 'degradado' | 'parado-sem-aviso' | 'limitador' | 'superaquecido';

export interface Ponto {
  t: number;
  /** Real temperature of the heater. */
  T: number;
  /** Readings of sensors A, B and C (NaN when the sensor does not exist). */
  a: number;
  b: number;
  c: number;
  ligado: boolean;
}

export interface ResultadoAquecedor {
  serie: Ponto[];
  desfecho: Desfecho;
  /** Time (s) when the firmware detected the fault, if it did. */
  tDeteccao?: number;
  /** Time (s) when the real temperature first passed the danger limit. */
  tPerigo?: number;
  Tmax: number;
  mensagem: string;
}

export const AMBIENTE = 25;
export const ALVO = 60;
export const HISTERESE = 1;
export const PERIGO = 90;
/** Boiling point at sea level. */
export const FERVE = 100;
export const LIMITADOR = 80;
export const DISCREPANCIA = 5;
export const TEMPO_CONFIRMA = 2;
export const FAIXA_MIN = 0;
export const FAIXA_MAX = 120;
export const T_FALHA = 60;
export const DURACAO = 240;
export const DT = 0.5;
const AQUECE = 2.5;
const PERDA = 0.02;
/** Small fixed offsets, as real sensors never agree exactly. */
const OFFSET = { a: 0, b: 0.6, c: -0.4 };

function leituraA(T: number, t: number, falha: FalhaSensor): number {
  if (t < T_FALHA || falha === 'nenhuma') return T + OFFSET.a;
  switch (falha) {
    case 'aberto':
      return -40; // NTC with a broken wire: the ADC reads the end of the scale
    case 'curto':
      return 150; // NTC shorted: looks very hot
    case 'solto':
      return AMBIENTE + 0.3; // came off the heater and reads the air
    case 'deriva':
      return T + OFFSET.a - 0.5 * (t - T_FALHA); // reads lower and lower
  }
}

const foraDaFaixa = (v: number) => v < FAIXA_MIN || v > FAIXA_MAX;

function mediana(v: number[]): number {
  const s = [...v].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)]!;
}

export function simular(cfg: ConfigAquecedor): ResultadoAquecedor {
  const serie: Ponto[] = [];
  let T = AMBIENTE;
  let ligado = false;
  let seguro = false;
  let limitadorAberto = false;
  let tDeteccao: number | undefined;
  let tPerigo: number | undefined;
  let tempoDiscordando = 0;
  /** Channel isolated by the 2-out-of-3 voter. */
  let isolado: 'a' | 'b' | 'c' | undefined;
  let motivo = '';
  let Tmax = T;
  let ligouDepoisDaFalha = false;

  for (let k = 0; k <= DURACAO / DT; k++) {
    const t = k * DT;
    const a = leituraA(T, t, cfg.falha);
    const b = cfg.arquitetura === 'um' ? NaN : T + OFFSET.b;
    const c = cfg.arquitetura === 'tres' ? T + OFFSET.c : NaN;

    if (!seguro) {
      let controle = a;
      if (cfg.arquitetura === 'um') {
        if (cfg.faixa && foraDaFaixa(a)) {
          seguro = true;
          motivo = `O sensor leu ${fmt(a)} °C, fora da faixa possível: o firmware entrou em estado seguro.`;
        }
      } else if (cfg.arquitetura === 'dois') {
        if (cfg.faixa && (foraDaFaixa(a) || foraDaFaixa(b))) {
          seguro = true;
          motivo = `Um sensor leu fora da faixa possível: o firmware entrou em estado seguro.`;
        } else {
          tempoDiscordando = Math.abs(a - b) > DISCREPANCIA ? tempoDiscordando + DT : 0;
          if (tempoDiscordando >= TEMPO_CONFIRMA) {
            seguro = true;
            motivo = `Os sensores discordaram em mais de ${DISCREPANCIA} °C por ${TEMPO_CONFIRMA} s: o firmware não sabe em qual confiar, então desliga e avisa.`;
          }
        }
      } else {
        const canais = { a, b, c };
        const validos = (Object.keys(canais) as ('a' | 'b' | 'c')[]).filter(
          (k2) => k2 !== isolado && !(cfg.faixa && foraDaFaixa(canais[k2])),
        );
        if (validos.length < 2) {
          seguro = true;
          motivo = 'Sobrou menos de dois sensores confiáveis: estado seguro.';
        } else {
          const m = mediana(validos.map((k2) => canais[k2]));
          controle = m;
          if (!isolado) {
            const fora =
              validos.length < 3
                ? undefined
                : validos.find((k2) => Math.abs(canais[k2] - m) > DISCREPANCIA);
            const faixaFora = (['a', 'b', 'c'] as const).find(
              (k2) => cfg.faixa && foraDaFaixa(canais[k2]),
            );
            if (faixaFora) {
              isolado = faixaFora;
              tDeteccao ??= t;
            } else {
              tempoDiscordando = fora ? tempoDiscordando + DT : 0;
              if (fora && tempoDiscordando >= TEMPO_CONFIRMA) {
                isolado = fora;
                tDeteccao ??= t;
              }
            }
          }
        }
      }
      if (seguro) {
        tDeteccao ??= t;
        ligado = false;
      } else if (controle < ALVO - HISTERESE) ligado = true;
      else if (controle > ALVO + HISTERESE) ligado = false;
    }

    if (cfg.limitador && T >= LIMITADOR) limitadorAberto = true;
    const aquecendo = ligado && !limitadorAberto;
    if (t > T_FALHA + 5 && aquecendo) ligouDepoisDaFalha = true;
    serie.push({ t, T, a, b, c, ligado: aquecendo });

    if (T > PERIGO && tPerigo === undefined) tPerigo = t;
    Tmax = Math.max(Tmax, T);
    T = Math.min(FERVE, T + DT * ((aquecendo ? AQUECE : 0) - PERDA * (T - AMBIENTE)));
  }

  let desfecho: Desfecho;
  let mensagem: string;
  if (tPerigo !== undefined) {
    desfecho = 'superaquecido';
    mensagem = `A temperatura real passou de ${PERIGO} °C em t = ${fmt(tPerigo)} s ${Tmax >= FERVE ? 'e, logo depois, a água ferveu' : `e chegou a ${fmt(Tmax)} °C`}. Ninguém percebeu que o sensor mentia.`;
  } else if (seguro) {
    desfecho = 'seguro';
    mensagem = `${motivo} Detecção em t = ${fmt(tDeteccao!)} s, ${fmt(tDeteccao! - T_FALHA)} s depois da falha. O aquecedor esfria e o alarme fica aceso até a assistência.`;
  } else if (limitadorAberto) {
    desfecho = 'limitador';
    mensagem = `O firmware não percebeu nada. Quem salvou foi o limitador térmico, que abriu em ${LIMITADOR} °C (máximo ${fmt(Tmax)} °C). O aparelho fica parado até trocar a peça.`;
  } else if (isolado) {
    desfecho = 'degradado';
    mensagem = `O votador viu que o sensor ${isolado.toUpperCase()} discordava dos outros dois em t = ${fmt(tDeteccao!)} s, deixou de usá-lo e continuou controlando com os outros. O aparelho avisa que precisa de manutenção, mas não para.`;
  } else if (cfg.falha !== 'nenhuma' && !ligouDepoisDaFalha) {
    desfecho = 'parado-sem-aviso';
    mensagem =
      'O sensor passou a ler uma temperatura altíssima, então o controle nunca mais ligou. Não é perigoso, mas a água esfria e nenhum alarme explica por quê.';
  } else {
    desfecho = 'normal';
    mensagem = `A temperatura ficou entre ${ALVO - HISTERESE - 1} °C e ${ALVO + HISTERESE + 1} °C, como pedido.`;
  }
  return { serie, desfecho, tDeteccao, tPerigo, Tmax, mensagem };
}

export function fmt(v: number): string {
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}
