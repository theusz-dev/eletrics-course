import { describe, expect, it } from 'vitest';
import { CITIES, FACINGS, energyPerDay, onRoof, panelsNeeded, yearMean } from './sol';

const city = (id: string) => CITIES.find((c) => c.id === id)!;
const facing = (name: string) => FACINGS.find((f) => f.label === name)!.value;
const yearly = (id: string, side: string, tilt = 20) => yearMean(city(id), facing(side), tilt);

/** The numbers lesson 20.1 quotes. */
describe('20.1 sun on the roof', () => {
  it('São Paulo: north beats flat, east and south', () => {
    expect(yearly('sao-paulo', 'Norte')).toBeCloseTo(4.74, 2);
    expect(yearly('sao-paulo', 'Norte', 0)).toBeCloseTo(4.53, 2);
    expect(yearly('sao-paulo', 'Leste')).toBeCloseTo(4.43, 2);
    expect(yearly('sao-paulo', 'Sul')).toBeCloseTo(3.96, 2);
  });

  it('Porto Alegre swings from 6,17 h in January to 3,15 h in June', () => {
    expect(onRoof(city('porto-alegre'), 0, 0, 20)).toBeCloseTo(6.17, 2);
    expect(onRoof(city('porto-alegre'), 5, 0, 20)).toBeCloseTo(3.15, 2);
  });

  it('sizes the 300 kWh house', () => {
    const psh = yearly('sao-paulo', 'Norte');
    expect(energyPerDay(0.33, psh) * 30).toBeCloseTo(37.56, 1);
    expect(panelsNeeded(300, 330, psh)).toBe(8);
    expect(panelsNeeded(250, 330, psh)).toBe(7);
  });

  it('eight panels: about 3.650 kWh a year facing north, 3.050 facing south', () => {
    const year = (side: string) => energyPerDay(2.64, yearly('sao-paulo', side)) * 365;
    expect(year('Norte')).toBeCloseTo(3650, -2);
    expect(year('Sul')).toBeCloseTo(3050, -2);
  });
});
