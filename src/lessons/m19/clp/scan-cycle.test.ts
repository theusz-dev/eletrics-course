import { describe, expect, it } from 'vitest';
import { PHASES, initialScan, stepScan, tapB1, type ScanModel } from './scan-cycle';

const rest = { I0: false, I1: true };
const press = { I0: true, I1: true };

function cycle(model: ScanModel, field: Record<string, boolean>): ScanModel {
  for (let i = 0; i < PHASES.length; i++) model = stepScan(model, field);
  return model;
}

describe('PLC scan cycle', () => {
  it('only drives the terminals in the write phase', () => {
    let model = stepScan(initialScan(), press);
    model = stepScan(model, press);
    expect(model.plc.bits.Q0).toBe(true);
    expect(model.terminals.Q0).toBeFalsy();
    while (PHASES[model.next]!.kind !== 'servicos') model = stepScan(model, press);
    expect(model.terminals).toEqual({ Q0: true, Q1: true, Q2: false });
  });

  it('ignores an input that changes after the read until the next scan', () => {
    let model = stepScan(initialScan(), rest);
    while (model.next !== 0) model = stepScan(model, press);
    expect(model.terminals.Q0).toBe(false);
    expect(cycle(model, press).terminals.Q0).toBe(true);
  });

  it('seals in and stops with the NF button', () => {
    let model = cycle(cycle(initialScan(), press), rest);
    expect(model.terminals.Q0).toBe(true);
    model = cycle(model, { I0: false, I1: false });
    expect(model.terminals.Q0).toBe(false);
    expect(model.cycles).toBe(3);
  });

  it('sees a tap only when it happens right before a read', () => {
    const seen = cycle(tapB1(initialScan()), rest);
    expect(seen.tap).toBe('lido');
    expect(seen.terminals.Q0).toBe(true);
    const missed = cycle(tapB1(stepScan(initialScan(), rest)), rest);
    expect(missed.tap).toBe('perdido');
    expect(cycle(missed, rest).terminals.Q0).toBe(false);
  });
});
