import { describe, expect, it } from 'vitest';
import { buildSchematicModel } from '../../circuit/schematic/model';
import type { CircuitDoc } from '../../engine/contract';
import { engineFor } from '../../circuit/engine';
import { getPartMeta } from '../catalog';
import { benchContext } from './context';
import { benchTypes, canBuildOnBench, loadBenchDevices } from './catalog';
import { benchLayout, nodeColors, POST_Y, TABLE_Y, WIRE_COLORS } from './layout';

const buildModel = (doc: CircuitDoc) =>
  buildSchematicModel(doc.elements, engineFor(doc).buildNetlist(doc), doc.view);

const modules = import.meta.glob<Record<string, unknown>>('/src/lessons/m0[0-5]/*.circuit.ts', {
  eager: true,
});
const docs = Object.values(modules)
  .flatMap((m) => Object.values(m))
  .filter((d): d is CircuitDoc => !!d && typeof d === 'object' && 'elements' in d)
  .filter(canBuildOnBench);

describe('bench catalogue', () => {
  it('builds most circuits of modules 0 to 5', () => {
    expect(docs.length).toBeGreaterThan(35);
  });

  it('only names parts that exist in the kit', async () => {
    const devices = await loadBenchDevices(benchTypes());
    for (const doc of docs)
      for (const el of doc.elements) {
        const device = devices.get(el.type);
        if (!device) continue;
        const id = device.part(benchContext(el.id, el.params ?? {}, null));
        expect(getPartMeta(id), `${doc.id} ${el.id}: ${id}`).toBeTruthy();
      }
  });
});

describe('bench layout', () => {
  it.each(docs.map((d) => [d.id, d] as const))('%s: every wire ends on a post', (_, doc) => {
    const model = buildModel(doc);
    const { posts, modules: parts, wires } = benchLayout(model);
    expect(parts).toHaveLength(
      doc.elements.filter((e) => !['ground', 'wire'].includes(e.type)).length,
    );
    for (const m of parts)
      for (const pin of m.pins)
        expect(posts.some((p) => Math.hypot(p.x - m.x - pin.x, p.z - m.z - pin.z) < 0.02)).toBe(
          true,
        );
    for (const w of wires) {
      for (const [x, y, z] of w.points) {
        expect(Number.isFinite(x + y + z)).toBe(true);
        expect(y).toBeGreaterThanOrEqual(TABLE_Y - 1e-6);
        expect(y).toBeLessThanOrEqual(POST_Y + 1e-6);
      }
      expect(w.segments.every((s) => s.to > s.from && s.to <= 1 + 1e-6)).toBe(true);
    }
  });

  it('paints the positive pole red and the common black', () => {
    const doc = docs.find((d) => d.id === 'm02/curto-fusivel')!;
    const model = buildModel(doc);
    const colors = nodeColors(doc, model);
    const battery = model.elements.find((v) => v.el.type === 'battery')!;
    const node = (pin: string) => battery.pins.find((p) => p.name === pin)!.node;
    expect(colors[node('a')]).toBe(WIRE_COLORS.positive);
    expect(colors[node('b')]).toBe(WIRE_COLORS.common);
  });
});
