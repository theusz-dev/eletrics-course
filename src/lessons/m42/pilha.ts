/**
 * Lesson 42.7: how much stack each task needs. The deepest call chain of the
 * task plus the context the kernel saves on a switch must fit in the stack
 * given to xTaskCreate (in words of 4 bytes). The high-water mark is what
 * was never used.
 */

export interface Frame {
  fn: string;
  bytes: number;
  when?: 'printf' | 'buffer';
}

export interface StackTask {
  id: string;
  name: string;
  frames: Frame[];
}

export const STACK_TASKS: readonly StackTask[] = [
  {
    id: 'sensor',
    name: 'Sensor',
    frames: [
      { fn: 'tarefa_sensor', bytes: 40 },
      { fn: 'sht_ler', bytes: 56 },
      { fn: 'i2c_ler', bytes: 40 },
      { fn: 'log_printf → vsnprintf', bytes: 560, when: 'printf' },
    ],
  },
  {
    id: 'rede',
    name: 'Rede',
    frames: [
      { fn: 'tarefa_rede', bytes: 48 },
      { fn: 'montar_json (char json[512] local)', bytes: 536, when: 'buffer' },
      { fn: 'montar_json (buffer estático)', bytes: 24 },
      { fn: 'mqtt_publicar', bytes: 168 },
      { fn: 'log_printf → vsnprintf', bytes: 560, when: 'printf' },
    ],
  },
  {
    id: 'tela',
    name: 'Tela',
    frames: [
      { fn: 'tarefa_tela', bytes: 32 },
      { fn: 'desenhar_texto', bytes: 96 },
      { fn: 'fonte_glifo', bytes: 64 },
    ],
  },
];

export interface StackOptions {
  printf: boolean;
  localBuffer: boolean;
  fpu: boolean;
}

/** Registers the kernel saves on the task stack at a context switch. */
export function contextBytes(fpu: boolean): number {
  return fpu ? 64 + 136 : 64;
}

export function activeFrames(t: StackTask, o: StackOptions): Frame[] {
  return t.frames.filter((f) => {
    if (f.when === 'printf') return o.printf;
    if (f.when === 'buffer') return o.localBuffer;
    if (f.fn.includes('buffer estático')) return !o.localBuffer;
    return true;
  });
}

export interface StackUse {
  peak: number;
  size: number;
  watermark: number;
  overflow: boolean;
}

export function stackUse(t: StackTask, words: number, o: StackOptions): StackUse {
  const peak = activeFrames(t, o).reduce((s, f) => s + f.bytes, 0) + contextBytes(o.fpu);
  const size = words * 4;
  return { peak, size, watermark: Math.floor((size - peak) / 4), overflow: peak > size };
}

/** Each task also costs a control block on the heap (about 100 bytes in a typical build). */
export const TCB_BYTES = 100;

export function heapUse(words: readonly number[]): number {
  return words.reduce((s, w) => s + w * 4 + TCB_BYTES, 0);
}
