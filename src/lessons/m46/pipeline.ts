/**
 * Lesson 46.1: a three-stage pipeline (fetch, decode, execute) drawn from a
 * simulator trace. A taken branch throws away the two instructions already
 * in flight; a multi-cycle instruction holds the ones behind it.
 */
import { assemble, createCpu, run, type StepInfo } from './cpu';

export type Stage = 'B' | 'D' | 'E' | 'x';

export interface PipeRow {
  label: string;
  flushed: boolean;
  cells: Record<number, Stage>;
}

export function pipelineRows(trace: readonly StepInfo[]): { rows: PipeRow[]; total: number } {
  const rows: PipeRow[] = [];
  let e = 2; // first execute happens in cycle 2 (fetch 0, decode 1)
  for (const s of trace) {
    const exec = s.taken ? 1 : s.cycles;
    const cells: Record<number, Stage> = { [e - 2]: 'B', [e - 1]: 'D' };
    for (let k = 0; k < exec; k++) cells[e + k] = 'E';
    rows.push({ label: s.instr.text.replace(/@.*$/, '').trim(), flushed: false, cells });
    if (s.taken) {
      // the two instructions after the branch were fetched and are thrown away
      rows.push({
        label: 'instrução buscada à toa',
        flushed: true,
        cells: { [e - 1]: 'B', [e]: 'x' },
      });
      rows.push({ label: 'instrução buscada à toa', flushed: true, cells: { [e]: 'x' } });
      e += exec + (s.cycles - 1);
    } else e += exec;
  }
  return { rows, total: e };
}

export function runPipeline(src: string) {
  const c = createCpu(assemble(src));
  const trace = run(c, 200);
  return { ...pipelineRows(trace), cycles: c.cycles, steps: c.steps };
}
