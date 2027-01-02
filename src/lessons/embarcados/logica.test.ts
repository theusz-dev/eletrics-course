import { describe, expect, it } from 'vitest';
import {
  i2cReadRegister,
  i2cSamples,
  resample,
  spiDecode,
  spiSamples,
  uartDecode,
  uartSamples,
} from './logica';

describe('logic analyzer model', () => {
  it('round-trips UART bytes with and without parity', () => {
    const s = uartSamples([0x41, 0x0a, 0xff], { spb: 8 });
    expect(uartDecode(s, 8).bytes.map((b) => b.value)).toEqual([0x41, 0x0a, 0xff]);
    const p = uartSamples([0x41], { spb: 8, parity: 'par' });
    const d = uartDecode(p, 8, 'par').bytes[0]!;
    expect(d.value).toBe(0x41);
    expect(d.parityError).toBe(false);
    expect(uartDecode(p, 8, 'impar').bytes[0]!.parityError).toBe(true);
  });
  it('a receiver at half the rate reads garbage', () => {
    const s = uartSamples([0x4f, 0x4b], { spb: 16 });
    expect(uartDecode(s, 8).bytes.map((b) => b.value)).not.toEqual([0x4f, 0x4b]);
  });
  it('draws an I2C read with start, ACKs, repeated start and stop', () => {
    const s = i2cSamples(i2cReadRegister(0x44, 0x0f, [1, 2]));
    const labels = s.annotations.map((a) => a.label);
    expect(labels.filter((l) => l === 'S')).toHaveLength(2);
    expect(labels).toContain('0x44 leitura');
    expect(labels[labels.length - 2]).toBe('NACK'); // the master NACKs the last byte
    expect(labels[labels.length - 1]).toBe('P');
    expect(s.scl).toHaveLength(s.sda.length);
  });
  it('reads SPI bytes in the right mode and shifted in the wrong one', () => {
    for (const mode of [0, 1, 2, 3] as const) {
      const s = spiSamples([0x9f], [0xa7], mode);
      expect(spiDecode(s.cs, s.sck, s.miso, mode)).toEqual([0xa7]);
      expect(spiDecode(s.cs, s.sck, s.mosi, mode)).toEqual([0x9f]);
    }
    const s = spiSamples([0x9f, 0], [0xff, 0xa7], 0);
    expect(spiDecode(s.cs, s.sck, s.miso, 1)[1]).not.toBe(0xa7);
  });
  it('resampling keeps the length', () => {
    const s = uartSamples([0x55], { spb: 8 });
    expect(resample(s, 5)).toHaveLength(s.length);
  });
});
