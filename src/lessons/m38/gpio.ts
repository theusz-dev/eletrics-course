/**
 * Lesson 38.5: one GPIO pin, its configuration registers and what is wired
 * to it. Solves the single node with the pin driver, the internal pull
 * resistor and the outside load, and reports voltage, current and what the
 * input register reads.
 */

export type Mode = 'entrada' | 'saida' | 'af' | 'analogico';
export type OType = 'push-pull' | 'open-drain';
export type Pull = 'nenhum' | 'up' | 'down';
export type Load = 'nada' | 'led-gnd' | 'led-vcc' | 'botao' | 'barramento';

export interface PinConfig {
  mode: Mode;
  otype: OType;
  pull: Pull;
  odr: 0 | 1;
  /** Button pressed (load botao) or the other device pulling the line low (load barramento). */
  pressed: boolean;
}

export const VDD = 3.3;
export const R_OUT = 25; // output driver, ohms
export const R_PULL = 40_000;
export const R_LED = 330;
export const VF_LED = 2.0;
export const R_BUS_PULLUP = 4_700;
export const I_MAX = 0.025;

export const MODE_BITS: Record<Mode, number> = { entrada: 0, saida: 1, af: 2, analogico: 3 };
export const PULL_BITS: Record<Pull, number> = { nenhum: 0, up: 1, down: 2 };

interface Branch {
  v: number;
  r: number;
  kind: 'driver' | 'pull' | 'led' | 'botao' | 'bus-pullup' | 'bus-device';
}

export interface PinResult {
  /** Node voltage, or null when nothing defines it (floating). */
  voltage: number | null;
  /** Current out of the pin driver (positive = sourcing), amperes. */
  pinCurrent: number;
  ledCurrent: number;
  idr: 0 | 1 | 'indefinido';
  danger: boolean;
  notes: string[];
}

function solve(branches: readonly Branch[]): number | null {
  if (!branches.length) return null;
  let g = 0;
  let i = 0;
  for (const b of branches) {
    g += 1 / b.r;
    i += b.v / b.r;
  }
  return i / g;
}

export function simulatePin(c: PinConfig, load: Load): PinResult {
  const notes: string[] = [];
  const base: Branch[] = [];
  const drives = c.mode === 'saida' || c.mode === 'af';
  // In alternate function we assume the peripheral drives the same level as ODR.
  if (drives) {
    if (c.otype === 'push-pull') base.push({ v: c.odr ? VDD : 0, r: R_OUT, kind: 'driver' });
    else if (c.odr === 0) base.push({ v: 0, r: R_OUT, kind: 'driver' });
  }
  if (c.mode !== 'analogico') {
    if (c.pull === 'up') base.push({ v: VDD, r: R_PULL, kind: 'pull' });
    if (c.pull === 'down') base.push({ v: 0, r: R_PULL, kind: 'pull' });
  }
  if (load === 'botao' && c.pressed) base.push({ v: 0, r: 0.5, kind: 'botao' });
  if (load === 'barramento') {
    base.push({ v: VDD, r: R_BUS_PULLUP, kind: 'bus-pullup' });
    if (c.pressed) base.push({ v: 0, r: R_OUT, kind: 'bus-device' });
  }
  // LEDs: assume conducting, check the direction, drop if reversed.
  let branches = [...base];
  let ledCurrent = 0;
  if (load === 'led-gnd' || load === 'led-vcc') {
    const led: Branch =
      load === 'led-gnd'
        ? { v: VF_LED, r: R_LED, kind: 'led' }
        : { v: VDD - VF_LED, r: R_LED, kind: 'led' };
    const v = solve([...base, led]);
    const flows = v !== null && (load === 'led-gnd' ? v > VF_LED : v < VDD - VF_LED);
    if (flows) {
      branches = [...base, led];
      ledCurrent = Math.abs(v! - led.v) / R_LED;
    }
  }
  let voltage = solve(branches);
  if (voltage === null && (load === 'led-gnd' || load === 'led-vcc')) voltage = null;
  const driver = branches.find((b) => b.kind === 'driver');
  const pinCurrent = driver && voltage !== null ? (driver.v - voltage) / driver.r : 0;
  const danger = Math.abs(pinCurrent) > I_MAX;
  let idr: PinResult['idr'];
  if (c.mode === 'analogico') idr = 0;
  else if (voltage === null) idr = 'indefinido';
  else if (voltage >= 0.7 * VDD) idr = 1;
  else if (voltage <= 0.3 * VDD) idr = 0;
  else idr = 'indefinido';

  if (danger)
    notes.push(
      `Curto: o pino tenta manter ${c.odr ? 'nível alto' : 'nível baixo'} enquanto outra coisa força o contrário. Passam ${Math.round(Math.abs(pinCurrent) * 1000)} mA, acima do máximo de 25 mA do pino. É assim que se queima um pino.`,
    );
  if (voltage === null && c.mode !== 'analogico')
    notes.push(
      'Nada define a tensão do pino: ele flutua, pega ruído e o IDR lê 0 ou 1 ao acaso. Use um pull-up ou pull-down.',
    );
  if (c.mode === 'analogico')
    notes.push(
      'No modo analógico o buffer digital é desligado: o IDR lê sempre 0, e o pino fica livre para o conversor AD.',
    );
  if (c.mode === 'entrada' && (load === 'led-gnd' || load === 'led-vcc'))
    notes.push(
      'O pino está como entrada: ele não fornece corrente, então o LED fica apagado (ou quase, só pelo pull).',
    );
  if (load === 'botao' && c.pull === 'down' && c.mode === 'entrada')
    notes.push(
      'Pull-down com botão para o GND: o pino lê 0 com o botão solto e com ele apertado. O botão some.',
    );
  if (load === 'barramento' && drives && c.otype === 'push-pull' && c.odr === 1 && !c.pressed)
    notes.push(
      'Funciona agora, mas se o outro dispositivo puxar a linha para baixo, vira curto. Em linha compartilhada (I2C, 1-Wire) o pino tem de ser open-drain.',
    );
  if (load === 'led-gnd' && drives && c.otype === 'open-drain' && c.odr === 1)
    notes.push(
      'Open-drain só puxa para baixo. Com ODR em 1 ele solta a linha, e o LED ligado ao GND não acende.',
    );
  if (ledCurrent > 0.0005)
    notes.push(`O LED acende com ${(ledCurrent * 1000).toFixed(1).replace('.', ',')} mA.`);
  return { voltage, pinCurrent, ledCurrent, idr, danger, notes };
}

/** The C lines that produce this configuration on pin 5 of GPIOA. */
export function configCode(c: PinConfig, pin = 5): string[] {
  const s2 = pin * 2;
  const lines = [
    'RCC->AHB1ENR |= RCC_AHB1ENR_GPIOAEN;            /* clock do GPIOA */',
    `GPIOA->MODER = (GPIOA->MODER & ~(3u << ${s2})) | (${MODE_BITS[c.mode]}u << ${s2});`,
  ];
  if (c.mode === 'saida' || c.mode === 'af')
    lines.push(
      c.otype === 'open-drain'
        ? `GPIOA->OTYPER |= (1u << ${pin});                  /* open-drain */`
        : `GPIOA->OTYPER &= ~(1u << ${pin});                 /* push-pull */`,
    );
  lines.push(`GPIOA->PUPDR = (GPIOA->PUPDR & ~(3u << ${s2})) | (${PULL_BITS[c.pull]}u << ${s2});`);
  if (c.mode === 'saida')
    lines.push(
      c.odr
        ? `GPIOA->BSRR = (1u << ${pin});                     /* nível alto, atômico */`
        : `GPIOA->BSRR = (1u << (${pin} + 16));              /* nível baixo, atômico */`,
    );
  return lines;
}
