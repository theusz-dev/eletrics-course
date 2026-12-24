import { describe, expect, it } from 'vitest';
import { gigabytes, nivel, pixelsPorMetro } from './cameras';

describe('cameras (21.6)', () => {
  it('gives the worked example of the lesson', () => {
    expect(pixelsPorMetro(1920, 5, 90)).toBeCloseTo(192, 3);
    expect(nivel(192)?.nivel).toBe('Reconhecer');
  });

  it('loses detail with distance and gains it with a narrower lens', () => {
    expect(pixelsPorMetro(1920, 10, 90)).toBeLessThan(pixelsPorMetro(1920, 5, 90));
    expect(pixelsPorMetro(1920, 5, 30)).toBeGreaterThan(pixelsPorMetro(1920, 5, 90));
    expect(nivel(10)).toBeNull();
  });

  it('takes 43.2 GB a day at 4 Mbit/s', () => {
    expect(gigabytes(4, 1, 1)).toBeCloseTo(43.2, 5);
  });
});
