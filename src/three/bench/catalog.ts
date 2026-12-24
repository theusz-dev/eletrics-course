/**
 * Which circuits the 3D bench can build. Only file names are read here, so a
 * simulation can offer the bench without loading three.js.
 */
import type { CircuitDoc } from '../../engine/contract';
import type { BenchDevice } from './types';

const files = import.meta.glob<{ default: BenchDevice }>('./devices/*.ts');

const typeOf = (path: string) => path.split('/').pop()!.replace(/\.ts$/, '');

const loaders = new Map(Object.entries(files).map(([path, load]) => [typeOf(path), load]));

/** Drawn by the bench itself, or not an object one can put on a table. */
const IMPLICIT = new Set(['wire', 'ground']);

export const benchTypes = () => [...loaders.keys()].sort();

export function canBuildOnBench(doc: CircuitDoc): boolean {
  return (
    doc.analysis.kind !== 'ac-sweep' &&
    doc.elements.every((el) => IMPLICIT.has(el.type) || loaders.has(el.type))
  );
}

export async function loadBenchDevices(types: string[]): Promise<Map<string, BenchDevice>> {
  const wanted = [...new Set(types)].filter((t) => !IMPLICIT.has(t));
  const entries = await Promise.all(
    wanted.map(async (type) => [type, (await loaders.get(type)!()).default] as const),
  );
  return new Map(entries);
}
