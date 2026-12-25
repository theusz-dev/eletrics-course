import { describe, expect, it } from 'vitest';
import { PORTA_NORMAL, abrir, autonomia, type Porta } from './fechaduras';

const com = (m: Partial<Porta>) => abrir({ ...PORTA_NORMAL, ...m });

describe('door locks without power (21.8)', () => {
  it('releases a magnetic lock and keeps a strike locked', () => {
    expect(com({ energia: false })).toMatchObject({ entra: true, sai: true });
    expect(com({ energia: false, fechadura: 'fecho' })).toMatchObject({ entra: false, sai: true });
  });

  it('keeps the magnetic lock holding on battery', () => {
    expect(com({ energia: false, bateria: true }).entra).toBe(false);
  });

  it('still lets people out by the emergency cut when the button fails', () => {
    expect(com({ botao: true, botaoDefeituoso: true }).sai).toBe(false);
    expect(com({ botaoDefeituoso: true, emergencia: true }).sai).toBe(true);
  });

  it('gives the battery autonomy of the worked example', () => {
    expect(autonomia(7, 0.55)).toBeCloseTo(7.64, 2);
  });
});
