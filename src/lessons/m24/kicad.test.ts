import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { kicadZip } from './kicad';

const ZIP = 'public/kicad/modulo-rele.zip';

describe('KiCad project of the workshop board', () => {
  it('matches the board layout (UPDATE_KICAD=1 rewrites the archive)', () => {
    const content = Buffer.from(kicadZip());
    if (process.env.UPDATE_KICAD) writeFileSync(ZIP, content);
    expect(readFileSync(ZIP).equals(content)).toBe(true);
  });
});
