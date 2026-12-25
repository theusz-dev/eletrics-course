import { describe, expect, it } from 'vitest';
import { netlist, runFor } from './utils';

describe('car-load', () => {
  it('draws the current set by its equivalent resistance', () => {
    const frame = runFor(
      netlist('load', [
        { id: 'V1', type: 'dc-voltage', nodes: ['p', '0'], params: { voltage: 12.6 } },
        { id: 'L1', type: 'car-load', nodes: ['p', '0'], params: { resistance: 840 } },
      ]),
      0.01,
    ).frame;
    expect(frame.readouts['L1.current']).toBeCloseTo(0.015, 4);
  });
});
