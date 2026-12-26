import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import {
  lineTime,
  passiveContrast,
  selectionRatio,
  tilt,
  transmission,
  twist,
  V10,
  V90,
} from './cristal';
import { dim, sceneImage, ZONINGS } from './dimming';
import { coldFactor, FULL_SWING, timeBetween, update } from './epaper';
import { averageCurrent, commonCurrent, flicker, pinsDirect, pinsMultiplexed } from './multiplex';
import { CHECKS, FAULTS, result } from './oficina';
import { burnIn, findPicture, lcdPower, oledPower } from './oled';
import pixelOled from './pixel-oled.circuit';
import { blendDistance, findScreen, pitchMm, ppi, subpixels } from './pixels';
import subpixel from './subpixel-tft.circuit';
import { adcCode, locate, measurements, positionMm } from './toque';
import toque from './toque-resistivo.circuit';
import { dataRate, findResolution, fits, framebufferBytes, INTERFACES, maxRefresh } from './video';

const screen = (id: string) => findScreen(id);
const iface = (id: string) => INTERFACES.find((i) => i.id === id)!;
const zoning = (id: string) => ZONINGS.find((z) => z.id === id)!;

describe('34.1 pixels', () => {
  it('gives the densities and distances the lesson quotes', () => {
    expect(ppi(screen('celular'))).toBeCloseTo(457, 0);
    expect(pitchMm(screen('celular'))).toBeCloseTo(0.056, 3);
    expect(blendDistance(screen('celular')) * 100).toBeCloseTo(19, 0);
    expect(ppi(screen('tv-fhd'))).toBeCloseTo(40, 0);
    expect(blendDistance(screen('tv-fhd'))).toBeCloseTo(2.2, 1);
    expect(ppi(screen('tv-4k'))).toBeCloseTo(80, 0);
    expect(blendDistance(screen('tv-4k'))).toBeCloseTo(1.1, 1);
    expect(subpixels(screen('tv-4k')) / 1e6).toBeCloseTo(24.9, 1);
  });
});

describe('34.2 multiplexing', () => {
  it('saves pins and divides the current as the lesson says', () => {
    expect(pinsDirect(4)).toBe(32);
    expect(pinsMultiplexed(4)).toBe(12);
    expect(averageCurrent(0.02, 4)).toBeCloseTo(0.005, 6);
    expect(commonCurrent(0.013) * 1000).toBeCloseTo(104, 0);
    expect(flicker(20)).toBe('pisca');
    expect(flicker(40)).toBe('cintila');
    expect(flicker(100)).toBe('estavel');
  });
});

describe('34.3 liquid crystal', () => {
  it('turns at the threshold and saturates past V90', () => {
    expect(tilt(V10)).toBeCloseTo(0.1, 2);
    expect(tilt(V90)).toBeCloseTo(0.9, 2);
    expect(tilt(0)).toBe(0);
    expect(twist(0)).toBe(90);
    expect(transmission(0)).toBe(1);
    expect(transmission(5)).toBe(0);
    expect(transmission(5, 'paralelos')).toBe(1);
  });
});

describe('34.4 matrices', () => {
  it('runs out of contrast with many rows on a passive matrix', () => {
    expect(selectionRatio(16)).toBeCloseTo(1.29, 2);
    expect(selectionRatio(240)).toBeCloseTo(1.07, 2);
    expect(passiveContrast(8)).toBeCloseTo(5.4, 1);
    expect(passiveContrast(16)).toBeCloseTo(2.1, 1);
    expect(passiveContrast(64)).toBeCloseTo(1.3, 1);
    expect(passiveContrast(240)).toBeCloseTo(1.1, 1);
    expect(lineTime(1080, 60) * 1e6).toBeCloseTo(15.4, 1);
  });

  it('keeps a healthy pixel and loses half of a leaking one', () => {
    const run = (leak: number) => {
      const sim = new Simulator(subpixel);
      sim.setParam('RL', 'resistance', leak);
      sim.refresh();
      // Third frame: right after the write (2 ms in) and right before the next one.
      let afterWrite = 0;
      let beforeNext = 0;
      while (sim.t < 3 / 60 - 1e-9) {
        sim.step();
        const t = sim.t;
        if (Math.abs(t - (2 / 60 + 0.002)) < 1e-5) afterWrite = sim.frame().readouts.VPIX as number;
        if (Math.abs(t - (3 / 60 - 0.0001)) < 1e-5)
          beforeNext = sim.frame().readouts.VPIX as number;
      }
      return { afterWrite, beforeNext };
    };
    const good = run(1e8);
    expect(good.afterWrite).toBeCloseTo(4, 1);
    expect(good.beforeNext).toBeCloseTo(4, 1);
    const leaking = run(20000);
    expect(leaking.afterWrite).toBeGreaterThan(3.8);
    expect(leaking.beforeNext / leaking.afterWrite).toBeGreaterThan(0.4);
    expect(leaking.beforeNext / leaking.afterWrite).toBeLessThan(0.6);
  }, 30_000);
});

describe('34.5 local dimming', () => {
  it('raises the contrast and cuts the halo and the power with more zones', () => {
    const moon = sceneImage('lua');
    const none = dim(moon, zoning('sem'));
    const edge = dim(moon, zoning('borda'));
    const direct = dim(moon, zoning('direto'));
    const mini = dim(moon, zoning('mini'));
    expect(none.contrast).toBeCloseTo(1000, 0);
    expect(none.power).toBe(1);
    expect(edge.contrast).toBeGreaterThan(none.contrast);
    expect(direct.contrast).toBeGreaterThan(edge.contrast);
    expect(mini.contrast).toBeGreaterThan(direct.contrast * 10);
    expect(direct.halo).toBeGreaterThan(0.25);
    expect(direct.halo).toBeLessThan(0.35);
    expect(mini.halo).toBeLessThan(0.03);
    expect(direct.power).toBeCloseTo(0.29, 2);
    expect(mini.power).toBeLessThan(0.06);
    expect(Number.isNaN(dim(sceneImage('dia'), zoning('mini')).contrast)).toBe(true);
  });
});

describe('34.6 OLED', () => {
  it('draws more than the LCD on white and much less in dark mode', () => {
    expect(lcdPower(1)).toBeCloseTo(1.45, 2);
    expect(oledPower(findPicture('branca'), 1)).toBeCloseTo(2.25, 2);
    expect(oledPower(findPicture('escuro'), 1)).toBeCloseTo(0.41, 2);
    expect(1 - oledPower(findPicture('escuro'), 1) / lcdPower(1)).toBeCloseTo(0.72, 2);
  });

  it('marks a static bar after about a thousand hours at full brightness', () => {
    expect(burnIn(1000, 1) * 100).toBeCloseTo(3.9, 1);
    expect(burnIn(2000, 0.5) * 100).toBeCloseTo(2.4, 1);
    expect(burnIn(0, 1)).toBe(0);
  });

  it('turns the gate voltage into the current the lesson quotes', () => {
    const run = (data: number, vth = 1, select = true, after?: number) => {
      const sim = new Simulator(pixelOled);
      sim.setParam('VDATA', 'voltage', data);
      sim.setParam('Q2', 'vth', vth);
      sim.refresh();
      while (sim.t < 0.01) sim.step();
      if (!select) {
        sim.setParam('SEL', 'closed', false);
        if (after !== undefined) sim.setParam('VDATA', 'voltage', after);
        sim.refresh();
        while (sim.t < 0.02) sim.step();
      }
      return sim.frame().readouts['OLED.current'] as number;
    };
    expect(run(3) * 1000).toBeCloseTo(10, 0);
    expect(run(2.5) * 1000).toBeCloseTo(23, 0);
    expect(run(3, 1.3) * 1000).toBeCloseTo(4.9, 0);
    // Deselected, the capacitor holds the gate: the data line no longer matters.
    expect(run(3, 1, false, 4.5) * 1000).toBeCloseTo(10, 0);
  });
});

describe('34.7 electronic paper', () => {
  it('swings in 0,3 s and leaves a ghost with the fast update', () => {
    expect(timeBetween(0, 1)).toBeCloseTo(FULL_SWING, 2);
    const fast = update([1, 0.5, 0], 1, 'rapida');
    expect(fast.time).toBeCloseTo(0.2, 3);
    expect(fast.pixels[0]).toBe(1);
    expect(fast.pixels[2]).toBeCloseTo(0.72, 2);
    expect(fast.ghost).toBeCloseTo(0.28, 2);
    const full = update([1, 0.5, 0], 1, 'completa');
    expect(full.ghost).toBeLessThan(0.01);
    expect(full.time).toBeCloseTo(1.08, 2);
    expect(full.flashes).toBe(true);
    expect(coldFactor(5)).toBeCloseTo(4, 1);
    expect(update([1, 0.5, 0], 1, 'rapida', 5).pixels[2]).toBeLessThan(0.15);
  });
});

describe('34.8 touch', () => {
  it('reads a quarter of the width on the resistive panel', () => {
    expect(adcCode(0.25)).toBe(256);
    expect(positionMm(256)).toBeCloseTo(23.8, 1);
    const sim = new Simulator(toque);
    sim.setParam('PX', 'position', 0.25);
    sim.refresh();
    const v = sim.frame().readouts.VADC as number;
    expect(v).toBeCloseTo(1.244, 2);
    expect(Math.round((v / 5) * 1023)).toBe(254);
    sim.setParam('SW', 'closed', false);
    sim.refresh();
    expect(sim.frame().readouts.VADC as number).toBeLessThan(0.01);
  });

  it('reports ghosts with self capacitance and none with mutual', () => {
    const two = [
      [3, 2],
      [8, 5],
    ] as const;
    expect(measurements('propria')).toBe(20);
    expect(measurements('mutua')).toBe(96);
    expect(locate([...two], 'propria').reported).toHaveLength(4);
    expect(locate([...two], 'propria').ghosts).toHaveLength(2);
    expect(locate([...two], 'mutua').ghosts).toHaveLength(0);
    expect(
      locate(
        [
          [2, 4],
          [9, 4],
        ],
        'propria',
      ).ghosts,
    ).toHaveLength(0);
  });
});

describe('34.9 video', () => {
  it('fits 4K at 60 Hz in HDMI 2.0 and needs more at 144 Hz', () => {
    const k4 = findResolution('4k');
    expect(dataRate(k4, 60, 24) / 1e9).toBeCloseTo(12.5, 1);
    expect(fits(iface('hdmi14'), dataRate(k4, 60, 24))).toBe(false);
    expect(fits(iface('hdmi20'), dataRate(k4, 60, 24))).toBe(true);
    expect(fits(iface('dp14'), dataRate(k4, 120, 24))).toBe(true);
    expect(fits(iface('dp14'), dataRate(k4, 144, 24))).toBe(false);
    expect(fits(iface('hdmi21'), dataRate(k4, 144, 24))).toBe(true);
    expect(fits(iface('hdmi21'), dataRate(findResolution('8k'), 60, 30))).toBe(false);
    expect(framebufferBytes(k4, 24) / 1e6).toBeCloseTo(24.9, 1);
  });

  it('limits the small displays the way the lesson says', () => {
    expect(Math.floor(maxRefresh(iface('i2c'), findResolution('oled-128'), 1))).toBe(46);
    expect(maxRefresh(iface('spi'), findResolution('qvga'), 16)).toBeCloseTo(31, 0);
    expect(dataRate(findResolution('fhd'), 60, 24) / 1e9).toBeCloseTo(3.1, 1);
  });
});

describe('34.10 scoreboard workshop', () => {
  it('has a distinct set of results for every fault', () => {
    for (const f of FAULTS)
      for (const id of Object.keys(f.results))
        expect(
          CHECKS.some((c) => c.id === id),
          id,
        ).toBe(true);
    const signatures = FAULTS.map((f) => CHECKS.map((c) => result(f, c.id)).join('|'));
    expect(new Set(signatures).size).toBe(FAULTS.length);
  });
});
