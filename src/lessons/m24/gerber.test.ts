import { describe, expect, it } from 'vitest';
import {
  DRIVER_HOLES,
  DRIVER_PADS,
  REFERENCE_TRACKS,
} from '../../three/parts/_driver-board-layout';
import { gerberFiles, LAYERS, parseDrill, parseGerber, zip } from './gerber';

const files = gerberFiles();

describe('Gerber files of the study board', () => {
  it('has every layer, ending as the formats ask', () => {
    for (const layer of LAYERS)
      expect(files[layer].trim()).toMatch(layer === 'Drill' ? /M30$/ : /M02\*$/);
  });

  it('reads back the copper it wrote', () => {
    const shapes = parseGerber(files.F_Cu);
    const lines = shapes.filter((s) => s.kind === 'line');
    const flashes = shapes.filter((s) => s.kind === 'circle' || s.kind === 'rect');
    expect(flashes).toHaveLength(DRIVER_PADS.length);
    expect(lines.length).toBe(REFERENCE_TRACKS.length);
    expect(lines[0]).toMatchObject({ width: 0.8 });
    expect(lines[0]!.points[0]![1]).toBeCloseTo(14.92, 4);
  });

  it('clears the plane around the pads of other nets only', () => {
    const shapes = parseGerber(files.B_Cu);
    expect(shapes.filter((s) => s.kind === 'region')).toHaveLength(1);
    const cleared = shapes.filter((s) => !s.dark);
    expect(cleared).toHaveLength(
      DRIVER_PADS.filter((p) => p.net !== 'GND').length + DRIVER_HOLES.length,
    );
  });

  it('drills every pad and mounting hole', () => {
    expect(parseDrill(files.Drill)).toHaveLength(DRIVER_PADS.length + DRIVER_HOLES.length);
  });

  it('can plant the defects of the lesson', () => {
    expect(parseGerber(gerberFiles({ defect: 'sem-mascara' }).F_Mask)).toHaveLength(0);
    expect(parseGerber(gerberFiles({ defect: 'sem-fendas' }).Edge_Cuts)).toHaveLength(1);
    expect(parseGerber(files.Edge_Cuts)).toHaveLength(3);
    expect(parseDrill(gerberFiles({ defect: 'furos-faltando' }).Drill)).toHaveLength(
      DRIVER_PADS.length,
    );
  });

  it('zips the files', () => {
    const data = zip([{ name: 'a.txt', content: 'oi' }]);
    expect([...data.slice(0, 4)]).toEqual([0x50, 0x4b, 3, 4]);
    expect([...data.slice(-22, -18)]).toEqual([0x50, 0x4b, 5, 6]);
  });
});
