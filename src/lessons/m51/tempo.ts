/**
 * Lesson 51.8: a PIN check that leaks through time. The naive compare stops
 * at the first wrong digit, so each right digit adds one loop turn to the
 * answer time; the constant-time compare always walks all digits. Times are
 * in microseconds for a slow microcontroller, with a small deterministic
 * "measurement noise" so the pages match between server and browser.
 * Pure, tested.
 */

export const PIN = '7305';
export const BASE_US = 2.0;
export const POR_DIGITO_US = 0.35;

/** Deterministic noise in [-0.1, 0.1] µs from the guess (FNV-1a). */
export function ruido(s: string): number {
  let h = 0x811c9dc5;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ((h % 201) - 100) / 1000;
}

export interface Medida {
  palpite: string;
  ok: boolean;
  /** Digits compared before the function returned. */
  comparados: number;
  us: number;
}

export function medir(palpite: string, constante: boolean, pin = PIN): Medida {
  let comparados = 0;
  let ok = palpite.length === pin.length;
  if (constante) {
    let dif = 0;
    for (let i = 0; i < pin.length; i++) dif |= (palpite.charCodeAt(i) || 0) ^ pin.charCodeAt(i);
    comparados = pin.length;
    ok = ok && dif === 0;
  } else {
    for (let i = 0; i < pin.length; i++) {
      comparados++;
      if (palpite[i] !== pin[i]) {
        ok = false;
        break;
      }
    }
  }
  const us = BASE_US + comparados * POR_DIGITO_US + ruido(palpite);
  return { palpite, ok, comparados, us: Math.round(us * 100) / 100 };
}

export interface Rodada {
  posicao: number;
  medidas: Medida[];
  escolhido: string;
}

export interface Ataque {
  rodadas: Rodada[];
  descoberto: string;
  acertou: boolean;
  tentativas: number;
}

/**
 * Digit by digit: try 0 to 9 in the next position (the rest filled with 0)
 * and keep the slowest. 10 tries per digit instead of 10.000 in all.
 */
export function atacar(constante: boolean, pin = PIN): Ataque {
  let conhecido = '';
  const rodadas: Rodada[] = [];
  let tentativas = 0;
  for (let pos = 0; pos < pin.length; pos++) {
    const medidas: Medida[] = [];
    for (let d = 0; d < 10; d++) {
      const palpite = (conhecido + String(d)).padEnd(pin.length, '0');
      medidas.push(medir(palpite, constante, pin));
      tentativas++;
    }
    const acerto = medidas.find((m) => m.ok);
    const melhor = acerto ?? medidas.reduce((a, b) => (b.us > a.us ? b : a));
    const escolhido = melhor.palpite[pos]!;
    rodadas.push({ posicao: pos, medidas, escolhido });
    conhecido += escolhido;
  }
  return { rodadas, descoberto: conhecido, acertou: conhecido === pin, tentativas };
}

export const INGENUO_C = `bool pin_confere(const char *digitado) {
    for (size_t i = 0; i < 4; i++) {
        if (digitado[i] != PIN[i]) {
            return false;   /* sai no primeiro erro */
        }
    }
    return true;
}`;

export const CONSTANTE_C = `bool pin_confere(const char *digitado) {
    uint8_t dif = 0;
    for (size_t i = 0; i < 4; i++) {
        dif |= (uint8_t)(digitado[i] ^ PIN[i]);  /* sem if */
    }
    return dif == 0;        /* sempre 4 voltas */
}`;
