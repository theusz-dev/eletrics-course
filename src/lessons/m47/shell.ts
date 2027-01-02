/**
 * Tiny helpers for the scripted Linux shells of module 47: split a command
 * line into words, drop `sudo`, and build terminal lines.
 */
import type { TermLine } from '../embarcados/SerialTerminal';

/** Words of a command line, without a leading `sudo`. */
export function words(line: string): string[] {
  const w = line.trim().split(/\s+/).filter(Boolean);
  return w[0] === 'sudo' ? w.slice(1) : w;
}

/** True when the line started with `sudo`. */
export const isSudo = (line: string) => line.trim().split(/\s+/)[0] === 'sudo';

/** The command with its pipes collapsed: `dmesg | tail` → `dmesg`. */
export function mainCommand(line: string): string[] {
  return words(line.split('|')[0] ?? '');
}

export const out = (...text: string[]): TermLine[] => text.map((t) => ({ kind: 'out', text: t }));
export const err = (...text: string[]): TermLine[] => text.map((t) => ({ kind: 'err', text: t }));
export const sys = (...text: string[]): TermLine[] => text.map((t) => ({ kind: 'sys', text: t }));

/** What a shell says for a command it does not have. */
export const notFound = (cmd: string, shell: 'bash' | 'sh' = 'bash'): TermLine[] =>
  shell === 'bash' ? err(`bash: ${cmd}: command not found`) : err(`-sh: ${cmd}: not found`);
