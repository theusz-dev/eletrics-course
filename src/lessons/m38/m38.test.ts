import { describe, expect, it } from 'vitest';
import { locate, parseAddress } from './chip';
import { TASKS, brr, checkTask } from './manual';
import { resetSteps, vectorWords, STACK_TOP } from './reset';
import { DEFAULT_CLOCK, MAX_CLOCK, clockOk, computeClock, mhz } from './clock';
import { simulatePin, configCode } from './gpio';
import { race, scenario, schedule } from './nvic';
import { bestFor, capture, timerOutput } from './timer';
import { adcLoad, minSampleCycles, settlingError } from './adc';
import { autonomyHours, averageCurrent, iwdgTimeout, watchdogRun, REGULATORS } from './energia';
import { CASES, bench, curve } from './ventoinha';

describe('memory map', () => {
  it('finds the peripheral and offset of a register address', () => {
    const l = locate(0x4002_0014);
    expect(l.region.id).toBe('perif');
    expect(l.block?.id).toBe('gpioa');
    expect(l.offset).toBe(0x14);
    expect(l.faults).toBe(false);
  });
  it('flags holes in the map', () => {
    expect(locate(0x2002_0000).faults).toBe(true);
    expect(locate(0x2001_ffff).faults).toBe(false);
    expect(locate(0xe000_e010).block?.id).toBe('systick');
  });
  it('parses addresses with or without 0x and separators', () => {
    expect(parseAddress('0x4002_0014')).toBe(0x4002_0014);
    expect(parseAddress('20000000')).toBe(0x2000_0000);
    expect(parseAddress('xyz')).toBeNull();
  });
});

describe('reference manual tasks', () => {
  it('computes BRR for 115200 at 16 MHz', () => {
    const b = brr(16e6, 115_200);
    expect(b.value).toBe(0x8b);
    expect(Math.abs(b.errorPct)).toBeLessThan(0.1);
  });
  it('accepts the answers in hex or decimal', () => {
    const [end, cr1, baud, errata] = TASKS;
    expect(checkTask(end!, '0x4000440C')).toBe(true);
    expect(checkTask(end!, '4000_440c')).toBe(true);
    expect(checkTask(cr1!, '0x200C')).toBe(true);
    expect(checkTask(cr1!, '8204')).toBe(true);
    expect(checkTask(baud!, '0x8B')).toBe(true);
    expect(checkTask(baud!, '139')).toBe(true);
    expect(checkTask(errata!, 1)).toBe(true);
    expect(checkTask(errata!, 0)).toBe(false);
  });
});

describe('reset sequence', () => {
  it('reaches main with .data copied and .bss zeroed', () => {
    const s = resetSteps('nenhum');
    const last = s[s.length - 1]!;
    expect(last.title).toMatch(/main/);
    expect(last.status).toBe('ok');
    expect(last.data).toBe('copiada');
    expect(last.bss).toBe('zerada');
    expect(s[0]!.sp).toBe(STACK_TOP);
  });
  it('faults before any code without the Thumb bit', () => {
    expect(vectorWords('sem-thumb').reset & 1).toBe(0);
    const s = resetSteps('sem-thumb');
    expect(s).toHaveLength(3);
    expect(s[2]!.status).toBe('falha');
  });
  it('reaches main with garbage when the copy is missing', () => {
    const s = resetSteps('sem-copia');
    expect(s[s.length - 1]!.data).toBe('lixo');
    expect(s[s.length - 1]!.status).toBe('falha');
  });
});

describe('clock tree', () => {
  it('runs on the internal 16 MHz oscillator after reset', () => {
    const r = computeClock(DEFAULT_CLOCK);
    expect(r.sysclk).toBe(16e6);
    expect(r.waitStates).toBe(0);
    expect(clockOk(r)).toBe(true);
  });
  it('reaches 168 MHz from the crystal within every limit', () => {
    const r = computeClock(MAX_CLOCK);
    expect(r.vcoIn).toBe(2e6);
    expect(r.sysclk).toBe(168e6);
    expect(r.pclk1).toBe(42e6);
    expect(r.tim1).toBe(84e6);
    expect(r.waitStates).toBe(5);
    expect(clockOk(r)).toBe(true);
  });
  it('flags APB1 over its limit', () => {
    const r = computeClock({ ...MAX_CLOCK, apb1: 2 });
    expect(r.warnings.map((w) => w.id)).toContain('apb1');
    expect(clockOk(r)).toBe(false);
  });
  it('formats MHz in Brazilian style', () => {
    expect(mhz(42e6)).toBe('42 MHz');
    expect(mhz(10.5e6)).toBe('10,5 MHz');
  });
});

describe('gpio pin', () => {
  const out = {
    mode: 'saida',
    otype: 'push-pull',
    pull: 'nenhum',
    odr: 1,
    pressed: false,
  } as const;
  it('lights a LED to ground with about 3,7 mA', () => {
    const r = simulatePin(out, 'led-gnd');
    expect(r.ledCurrent * 1000).toBeCloseTo(3.66, 1);
    expect(r.idr).toBe(1);
  });
  it('open-drain high does not light a LED to ground', () => {
    expect(simulatePin({ ...out, otype: 'open-drain' }, 'led-gnd').ledCurrent).toBe(0);
  });
  it('shorts a push-pull pin on a shared line pulled low', () => {
    const r = simulatePin({ ...out, pressed: true }, 'barramento');
    expect(r.danger).toBe(true);
    expect(simulatePin({ ...out, otype: 'open-drain', pressed: true }, 'barramento').danger).toBe(
      false,
    );
  });
  it('reads a button only with a pull-up', () => {
    const inp = { ...out, mode: 'entrada' as const };
    expect(simulatePin({ ...inp, pull: 'up' }, 'botao').idr).toBe(1);
    expect(simulatePin({ ...inp, pull: 'up', pressed: true }, 'botao').idr).toBe(0);
    expect(simulatePin(inp, 'botao').idr).toBe('indefinido');
  });
  it('writes MODER as a two-bit field', () => {
    expect(configCode(out)[1]).toContain('(1u << 10)');
  });
});

describe('nvic', () => {
  it('a more urgent serial interrupt preempts the timer', () => {
    const s = schedule(scenario({ timer: 2, uart: 1, botao: 3 }, false), 200);
    const uart = s.outcomes.filter((o) => o.id === 'uart');
    expect(uart[0]!.latency).toBe(0);
    expect(uart.every((o) => !o.missed)).toBe(true);
  });
  it('a long timer ISR with higher priority loses a serial byte', () => {
    const s = schedule(scenario({ timer: 1, uart: 2, botao: 3 }, true), 300);
    expect(s.outcomes.some((o) => o.id === 'uart' && o.missed)).toBe(true);
  });
  it('equal priorities do not preempt each other', () => {
    const s = schedule(scenario({ timer: 2, uart: 2, botao: 2 }, false), 200);
    const first = s.outcomes.find((o) => o.id === 'uart')!;
    expect(first.start).toBeCloseTo(25, 5);
  });
  it('loses a count when the interrupt lands between load and store', () => {
    expect(race(0, false).final).toBe(12);
    expect(race(1, false).final).toBe(11);
    expect(race(2, false).final).toBe(11);
    expect(race(2, true).final).toBe(12);
  });
});

describe('timer', () => {
  it('makes 25 kHz PWM from 84 MHz', () => {
    const r = timerOutput({ fclk: 84e6, psc: 0, arr: 3359, ccr: 840 });
    expect(r.freq).toBeCloseTo(25_000, 6);
    expect(r.duty).toBeCloseTo(0.25, 6);
  });
  it('picks the smallest prescaler that fits 16 bits', () => {
    const b = bestFor(84e6, 50);
    expect(b.psc).toBe(25);
    expect(b.arr).toBeLessThanOrEqual(65_535);
    expect(Math.abs(b.errorPct)).toBeLessThan(0.01);
  });
  it('measures a 100 Hz signal by capture', () => {
    const c = capture(1e6, 100);
    expect(c.ticks).toBe(10_000);
    expect(c.overflow).toBe(false);
    expect(capture(1e6, 10).overflow).toBe(true);
  });
});

describe('adc', () => {
  it('needs 15 cycles for a 10 kΩ source', () => {
    expect(minSampleCycles(10_000)).toBe(15);
    expect(settlingError(10_000, 3)).toBeGreaterThan(1);
  });
  it('dma costs far less CPU than one interrupt per sample', () => {
    const irq = adcLoad('interrupcao', 500_000, 15);
    const dma = adcLoad('dma', 500_000, 15);
    expect(irq.cpu).toBeGreaterThan(0.4);
    expect(dma.cpu).toBeLessThan(irq.cpu / 5);
  });
  it('flags a rate faster than the converter', () => {
    expect(adcLoad('dma', 1e6, 480).lost).toBe(true);
  });
});

describe('low power and watchdog', () => {
  const node = {
    mode: 'stop',
    interval: 60,
    active: 0.05,
    regulator: REGULATORS[1].current,
    powerLed: false,
    batteryMah: 2000,
  } as const;
  it('stop mode lasts months; the board can waste it', () => {
    expect(averageCurrent(node).avg).toBeLessThan(0.5e-3);
    expect(autonomyHours(node) / 24).toBeGreaterThan(90);
    const wasteful = { ...node, regulator: REGULATORS[0].current, powerLed: true };
    expect(autonomyHours(wasteful) / 24).toBeLessThan(25);
  });
  it('computes the IWDG timeout', () => {
    expect(iwdgTimeout(32, 999)).toBe(1);
    expect(iwdgTimeout(4, 0)).toBeCloseTo(0.000125, 9);
  });
  it('a dog kicked in a timer ISR never catches a hung loop', () => {
    expect(watchdogRun(32, 999, 'laco', 0.005, 10).resetAt).toBeCloseTo(11, 2);
    expect(watchdogRun(32, 999, 'timer', 0.005, 10).resetAt).toBeNull();
    expect(watchdogRun(4, 99, 'laco', 0.05, 10).falseReset).toBe(true);
  });
});

describe('fan bench', () => {
  const at = (bug: Parameters<typeof bench>[0], temp = 35, presses = 0, time = 5) =>
    bench(bug, { temp, presses, time });
  it('follows the curve when nothing is broken', () => {
    expect(curve(35)).toBeCloseTo(0.6, 6);
    expect(at('nenhum').shownRpm).toBe(1800);
    expect(at('nenhum', 35, 1).mode).toBe('maximo');
  });
  it('each build shows its own symptom', () => {
    expect(at('clock-do-timer').realRpm).toBe(0);
    expect(at('frequencia').audible).toBe(true);
    expect(at('tacometro', 50).shownRpm).toBe(6000);
    expect(at('amostragem').measuredTemp).toBe(29);
    expect(at('debounce', 35, 2).mode).toBe('maximo');
    expect(at('volatile', 45).shownRpm).not.toBe(at('volatile', 45).realRpm);
    expect(at('polaridade', 25).duty).toBeCloseTo(0.8, 6);
  });
  it('has seven cases with a valid answer', () => {
    expect(CASES).toHaveLength(7);
    for (const c of CASES) expect(c.options[c.answer]).toBeDefined();
  });
});
