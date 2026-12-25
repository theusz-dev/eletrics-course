import { describe, expect, it } from 'vitest';
import { arbitrate, hexId, idBits } from './can-arbitration';
import {
  CARS,
  REPAIRS,
  clearCodes,
  decodeDtc,
  driveCar,
  isFixed,
  liveData,
  newSession,
  repairCar,
  type CarId,
} from './obd-scanner';

describe('CAN arbitration', () => {
  it('writes identifiers with 11 bits, most significant first', () => {
    expect(idBits(0x0c8).join('')).toBe('00011001000');
    expect(hexId(0x0a0)).toBe('0x0A0');
  });

  it('gives the bus to the lowest identifier, whatever the order', () => {
    const result = arbitrate([0x3d0, 0x0c8, 0x5a0]);
    expect(result.winner).toBe(1);
    expect(result.lostAt).toEqual([1, null, 0]);
    expect(result.bus).toEqual(idBits(0x0c8));
  });

  it('separates the two lowest at their first differing bit', () => {
    expect(arbitrate([0x0a0, 0x0c8]).lostAt).toEqual([null, 4]);
  });

  it('has no winner with nobody transmitting', () => {
    expect(arbitrate([]).winner).toBeNull();
  });
});

describe('virtual scanner', () => {
  const cars = Object.keys(CARS) as CarId[];

  it('brings the code back after clearing while the fault remains', () => {
    for (const car of cars) {
      const cleared = clearCodes(newSession(car));
      expect(cleared.stored).toBe(false);
      expect(driveCar(cleared).stored).toBe(true);
    }
  });

  it('keeps the code away only after the right repair', () => {
    for (const car of cars)
      for (const repair of Object.keys(REPAIRS) as (keyof typeof REPAIRS)[]) {
        const s = driveCar(clearCodes(repairCar(newSession(car), repair)));
        expect(s.stored).toBe(repair !== CARS[car].fix);
      }
  });

  it('does not undo a repair when another part is changed', () => {
    const s = repairCar(repairCar(newSession('a'), 'mangueira'), 'sonda');
    expect(isFixed(s)).toBe(true);
    expect(s.replaced).toBe(2);
  });

  it('tells the two lean faults apart by where the trim is high', () => {
    const trim = (car: CarId, c: 'lenta' | 'carga') => liveData(newSession(car), c).ltft;
    expect(trim('a', 'lenta')).toBeGreaterThan(trim('a', 'carga'));
    expect(trim('b', 'carga')).toBeGreaterThan(trim('b', 'lenta'));
    expect(liveData(newSession('c'), 'lenta').coolant).toBe(-40);
  });

  it('decodes a trouble code', () => {
    expect(decodeDtc('p0171')?.area).toBe('Medição de combustível e ar');
    expect(decodeDtc('P0300')?.area).toBe('Ignição ou falha de combustão');
    expect(decodeDtc('U1000')?.kind).toContain('fabricante');
    expect(decodeDtc('X0171')).toBeNull();
  });
});
