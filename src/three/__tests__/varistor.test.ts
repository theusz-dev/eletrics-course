import { describe, expect, it } from 'vitest';
import { meta, varistorCode, varistorVoltageCode } from '../parts/varistor';

describe('varistor', () => {
  it('prints the usual disc and voltage code', () => {
    expect(varistorVoltageCode(470)).toBe('471');
    expect(varistorVoltageCode(270)).toBe('271');
    expect(varistorCode(14, 470)).toBe('14D471');
    expect(varistorCode(7, 430)).toBe('07D431');
  });

  it('says in the description when it burst', () => {
    expect(meta.describe?.({ burst: true })).toMatch(/estourado/);
    expect(meta.describe?.({})).not.toMatch(/estourado/);
  });
});
