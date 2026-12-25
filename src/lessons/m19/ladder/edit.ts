/*
 * Editing operations of the Ladder editor. Pure: each one returns a new
 * program and the id that should be selected afterwards.
 */
import type { Contact, Group, LadderNode, Output, Program, Rung } from './program';
import { tagsFor } from './program';

export interface Edit {
  program: Program;
  selected: string | null;
}

export const MAX_RUNGS = 12;
export const MAX_OUTPUTS = 4;
export const MAX_CONTACTS_PER_RUNG = 16;

export type Found =
  | { type: 'node'; rung: Rung; node: LadderNode; parent: Group | null }
  | { type: 'output'; rung: Rung; output: Output };

export function find(program: Program, id: string): Found | null {
  for (const rung of program.rungs) {
    const output = rung.outputs.find((o) => o.id === id);
    if (output) return { type: 'output', rung, output };
    const walk = (node: LadderNode, parent: Group | null): Found | null => {
      if (node.id === id) return { type: 'node', rung, node, parent };
      if (node.kind === 'contact') return null;
      for (const child of node.items) {
        const hit = walk(child, node);
        if (hit) return hit;
      }
      return null;
    };
    const hit = rung.logic && walk(rung.logic, null);
    if (hit) return hit;
  }
  return null;
}

export function contacts(node: LadderNode | null): Contact[] {
  if (!node) return [];
  return node.kind === 'contact' ? [node] : node.items.flatMap(contacts);
}

/** Flattens groups inside a group of the same kind and unwraps single items. */
export function normalize(node: LadderNode): LadderNode | null {
  if (node.kind === 'contact') return node;
  const items = node.items.flatMap((child) => {
    const n = normalize(child);
    if (!n) return [];
    return n.kind === node.kind ? n.items : [n];
  });
  if (items.length === 0) return null;
  if (items.length === 1) return items[0]!;
  return { ...node, items };
}

/** Replaces the node `id` by what `change` returns (null removes it). */
function replace(
  node: LadderNode,
  id: string,
  change: (node: LadderNode) => LadderNode | null,
): LadderNode | null {
  if (node.id === id) return change(node);
  if (node.kind === 'contact') return node;
  return {
    ...node,
    items: node.items.flatMap((child) => {
      const next = replace(child, id, change);
      return next ? [next] : [];
    }),
  };
}

function mapRung(program: Program, rungId: string, change: (rung: Rung) => Rung): Program {
  return { ...program, rungs: program.rungs.map((r) => (r.id === rungId ? change(r) : r)) };
}

function changeNode(
  program: Program,
  id: string,
  change: (node: LadderNode) => LadderNode | null,
): Program {
  const found = find(program, id);
  if (!found || found.type !== 'node') return program;
  return mapRung(program, found.rung.id, (r) => {
    const logic = r.logic && replace(r.logic, id, change);
    return { ...r, logic: logic ? normalize(logic) : null };
  });
}

const same = (program: Program, selected: string | null): Edit => ({ program, selected });

function newContact(seq: number, tag: string): Contact {
  return { id: `c${seq}`, kind: 'contact', tag, nc: false };
}

function full(program: Program, id: string): boolean {
  const found = find(program, id);
  return !!found && contacts(found.rung.logic).length >= MAX_CONTACTS_PER_RUNG;
}

/** First contact of a rung whose network is empty. */
export function addFirstContact(program: Program, rungId: string, tag = 'I0'): Edit {
  const seq = program.seq + 1;
  const contact = newContact(seq, tag);
  const next = mapRung(program, rungId, (r) => (r.logic ? r : { ...r, logic: contact }));
  return { program: { ...next, seq }, selected: contact.id };
}

/** A new contact in series, before or after the selected contact or block. */
export function addSeries(
  program: Program,
  id: string,
  where: 'before' | 'after',
  tag = 'I0',
): Edit {
  if (full(program, id)) return same(program, id);
  const contact = newContact(program.seq + 1, tag);
  const next = changeNode(program, id, (node) => ({
    id: `g${program.seq + 2}`,
    kind: 'series',
    items: where === 'before' ? [contact, node] : [node, contact],
  }));
  return { program: { ...next, seq: program.seq + 2 }, selected: contact.id };
}

/** A new branch in parallel with the selected contact or block. */
export function addParallel(program: Program, id: string, tag = 'I0'): Edit {
  if (full(program, id)) return same(program, id);
  const contact = newContact(program.seq + 1, tag);
  const next = changeNode(program, id, (node) => ({
    id: `g${program.seq + 2}`,
    kind: 'parallel',
    items: [node, contact],
  }));
  return { program: { ...next, seq: program.seq + 2 }, selected: contact.id };
}

export function setContact(program: Program, id: string, patch: Partial<Contact>): Edit {
  const next = changeNode(program, id, (node) =>
    node.kind === 'contact' ? { ...node, ...patch, id: node.id, kind: 'contact' } : node,
  );
  return same(next, id);
}

export function addOutput(program: Program, rungId: string): Edit {
  const rung = program.rungs.find((r) => r.id === rungId);
  if (!rung || rung.outputs.length >= MAX_OUTPUTS) return same(program, null);
  const seq = program.seq + 1;
  const output: Output = { id: `o${seq}`, type: 'coil', tag: 'Q0' };
  const next = mapRung(program, rungId, (r) => ({ ...r, outputs: [...r.outputs, output] }));
  return { program: { ...next, seq }, selected: output.id };
}

/** Changes an output, keeping tag, preset and reset bit consistent with its type. */
export function setOutput(program: Program, id: string, patch: Partial<Output>): Edit {
  const found = find(program, id);
  if (!found || found.type !== 'output') return same(program, id);
  const merged = { ...found.output, ...patch, id };
  const tags = tagsFor(merged.type);
  const out: Output = {
    id,
    type: merged.type,
    tag: tags.includes(merged.tag) ? merged.tag : tags[0]!,
  };
  if (out.type === 'ton') out.preset = clamp(merged.preset ?? 3, 0.5, 60);
  if (out.type === 'ctu') {
    out.preset = Math.round(clamp(merged.preset ?? 5, 1, 999));
    out.resetTag = merged.resetTag ?? 'I0';
  }
  const next = mapRung(program, found.rung.id, (r) => ({
    ...r,
    outputs: r.outputs.map((o) => (o.id === id ? out : o)),
  }));
  return same(next, id);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

/** Removes a contact, a block or an output. */
export function remove(program: Program, id: string): Edit {
  const found = find(program, id);
  if (!found) return same(program, null);
  if (found.type === 'output') {
    const next = mapRung(program, found.rung.id, (r) => ({
      ...r,
      outputs: r.outputs.filter((o) => o.id !== id),
    }));
    return same(next, null);
  }
  return same(
    changeNode(program, id, () => null),
    null,
  );
}

export function addRung(program: Program): Edit {
  if (program.rungs.length >= MAX_RUNGS) return same(program, null);
  const seq = program.seq + 2;
  const output: Output = { id: `o${seq}`, type: 'coil', tag: 'Q0' };
  const rung: Rung = { id: `r${seq - 1}`, logic: null, outputs: [output] };
  return { program: { rungs: [...program.rungs, rung], seq }, selected: null };
}

export function removeRung(program: Program, rungId: string): Edit {
  return same({ ...program, rungs: program.rungs.filter((r) => r.id !== rungId) }, null);
}

export function moveRung(program: Program, rungId: string, by: -1 | 1): Edit {
  const from = program.rungs.findIndex((r) => r.id === rungId);
  const to = from + by;
  if (from < 0 || to < 0 || to >= program.rungs.length) return same(program, null);
  const rungs = [...program.rungs];
  [rungs[from], rungs[to]] = [rungs[to]!, rungs[from]!];
  return same({ ...program, rungs }, null);
}

/** Mistakes worth telling the student about (pt-BR). */
export function warnings(program: Program): string[] {
  const out: string[] = [];
  const writers = new Map<string, number>();
  for (const rung of program.rungs) {
    for (const o of rung.outputs) {
      if (o.type === 'set' || o.type === 'reset') continue;
      writers.set(o.tag, (writers.get(o.tag) ?? 0) + 1);
    }
    if (rung.outputs.length === 0) out.push('Há um degrau sem saída: ele não faz nada.');
  }
  for (const [tag, n] of writers)
    if (n > 1) out.push(`${tag} aparece em ${n} bobinas ou blocos: vale só o último degrau.`);
  return [...new Set(out)];
}

/** Reads a program saved in the browser; null when it does not look like one. */
export function parseProgram(text: string | null): Program | null {
  if (!text) return null;
  const isTag = (t: unknown) => typeof t === 'string' && /^[IQMTC]\d$/.test(t);
  const isNode = (n: unknown, depth: number): boolean => {
    const node = n as LadderNode;
    if (!node || typeof node.id !== 'string' || depth > 8) return false;
    if (node.kind === 'contact') return isTag(node.tag) && typeof node.nc === 'boolean';
    if (node.kind !== 'series' && node.kind !== 'parallel') return false;
    return Array.isArray(node.items) && node.items.every((i) => isNode(i, depth + 1));
  };
  try {
    const data = JSON.parse(text) as Program;
    const ok =
      typeof data.seq === 'number' &&
      Array.isArray(data.rungs) &&
      data.rungs.length <= MAX_RUNGS &&
      data.rungs.every(
        (r) =>
          typeof r.id === 'string' &&
          (r.logic === null || isNode(r.logic, 0)) &&
          Array.isArray(r.outputs) &&
          r.outputs.every(
            (o) =>
              typeof o.id === 'string' &&
              isTag(o.tag) &&
              ['coil', 'set', 'reset', 'ton', 'ctu'].includes(o.type),
          ),
      );
    return ok ? data : null;
  } catch {
    return null;
  }
}
