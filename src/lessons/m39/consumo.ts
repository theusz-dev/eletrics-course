/**
 * Lesson 39.6: the current profile of a battery sensor board.
 *
 * Every 60 s the board wakes up, reads the sensor for 20 ms (6 mA) and
 * transmits for 30 ms (40 mA), then sleeps. While asleep, the current is the
 * sum of everything that never sleeps. Typical values:
 * - microcontroller in deep sleep with the RTC: 4 µA;
 * - a classic 1 A LDO: about 5 mA of quiescent current; a low-Iq LDO: 1 µA;
 * - a power LED with its resistor: 1,9 mA;
 * - a 2 × 100 kΩ battery divider at 3,8 V: 19 µA;
 * - a sensor left in normal mode: 120 µA (0,5 µA asleep).
 */

export type Correcao = 'led' | 'ldo' | 'divisor' | 'sensor';

export const CORRECOES: Record<Correcao, string> = {
  led: 'Tirar o LED de "ligado" da placa',
  ldo: 'Trocar o regulador por um de baixo consumo',
  divisor: 'Ligar o divisor da bateria só na hora de medir',
  sensor: 'Mandar o sensor dormir no firmware',
};

export const PERIODO = 60;
export const LEITURA = { dur: 0.02, i: 6e-3 };
export const RADIO = { dur: 0.03, i: 40e-3 };
export const BATERIA_MAH = 1000;

export const FUGAS: Record<Correcao | 'mcu', { com: number; sem: number; label: string }> = {
  mcu: { com: 4e-6, sem: 4e-6, label: 'Microcontrolador dormindo' },
  led: { com: 1.9e-3, sem: 0, label: 'LED de "ligado"' },
  ldo: { com: 5e-3, sem: 1e-6, label: 'Regulador (corrente quiescente)' },
  divisor: { com: 19e-6, sem: 0, label: 'Divisor da bateria' },
  sensor: { com: 120e-6, sem: 0.5e-6, label: 'Sensor' },
};

export type Correcoes = Partial<Record<Correcao, boolean>>;

export function parcelas(fix: Correcoes) {
  return (Object.keys(FUGAS) as (keyof typeof FUGAS)[]).map((k) => {
    const f = FUGAS[k];
    const corrigido = k !== 'mcu' && fix[k] === true;
    return { id: k, label: f.label, i: corrigido ? f.sem : f.com };
  });
}

export function correnteSono(fix: Correcoes): number {
  return parcelas(fix).reduce((s, p) => s + p.i, 0);
}

export function correnteMedia(fix: Correcoes): number {
  const s = correnteSono(fix);
  const q = s * PERIODO + LEITURA.i * LEITURA.dur + RADIO.i * RADIO.dur;
  return q / PERIODO;
}

/** Battery life in hours (no self-discharge). */
export function duracaoHoras(fix: Correcoes): number {
  return BATERIA_MAH / (correnteMedia(fix) * 1000);
}

/** Current over the first 120 ms of a cycle (wake-up at 10 ms). */
export function perfil(fix: Correcoes): (readonly [number, number])[] {
  const s = correnteSono(fix);
  const a = 0.01;
  const b = a + LEITURA.dur;
  const c = b + RADIO.dur;
  return [
    [0, s],
    [a, s],
    [a, s + LEITURA.i],
    [b, s + LEITURA.i],
    [b, s + RADIO.i],
    [c, s + RADIO.i],
    [c, s],
    [0.12, s],
  ];
}

export type Instrumento = 'ma' | 'ua' | 'perfil';

/** Burden (shunt) resistance of a common multimeter on each range (typical). */
export const SHUNT = { ma: 1, ua: 100 };

/** What a multimeter in series shows while the board sleeps (most of the time). */
export function leituraMultimetro(inst: 'ma' | 'ua', fix: Correcoes) {
  const s = correnteSono(fix);
  const quedaNoPico = (s + RADIO.i) * SHUNT[inst];
  const reinicia = quedaNoPico > 0.5;
  const visor =
    inst === 'ma'
      ? `${(Math.round(s * 1e5) / 100).toFixed(2).replace('.', ',')} mA`
      : s > 2e-3
        ? 'OL'
        : `${(Math.round(s * 1e7) / 10).toFixed(1).replace('.', ',')} µA`;
  return { visor, quedaNoPico, reinicia };
}

export function formatarDuracao(h: number): string {
  if (h < 48) return `${Math.round(h)} horas`;
  const d = h / 24;
  if (d < 365) return `${Math.round(d)} dias`;
  return `${(d / 365).toFixed(1).replace('.', ',')} anos`;
}
