import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kicadFiles } from './kicad';

const DIR = 'public/kicad/modulo-rele';

describe('KiCad project of the workshop board', () => {
  it('matches the board layout (UPDATE_KICAD=1 rewrites the files)', () => {
    for (const [name, content] of Object.entries(kicadFiles())) {
      if (process.env.UPDATE_KICAD) {
        mkdirSync(DIR, { recursive: true });
        writeFileSync(`${DIR}/${name}`, content);
      }
      expect(readFileSync(`${DIR}/${name}`, 'utf8'), name).toBe(content);
    }
  });
});
