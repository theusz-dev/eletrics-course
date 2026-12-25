/** Helix along +x for coils: radius r, `turns` turns over `length` (mm), centred at the origin. */
import { Curve, TubeGeometry, Vector3 } from 'three';

class Helix extends Curve<Vector3> {
  constructor(
    private r: number,
    private turns: number,
    private length: number,
  ) {
    super();
  }

  override getPoint(t: number, target = new Vector3()): Vector3 {
    const a = 2 * Math.PI * this.turns * t;
    return target.set(
      -this.length / 2 + this.length * t,
      this.r * Math.cos(a),
      this.r * Math.sin(a),
    );
  }
}

/** Tube of wire radius `wire` wound as a helix; about 18 segments per turn. */
export function helixGeometry(r: number, turns: number, length: number, wire: number) {
  return new TubeGeometry(
    new Helix(r, turns, length),
    Math.max(32, Math.round(turns * 18)),
    wire,
    6,
    false,
  );
}
