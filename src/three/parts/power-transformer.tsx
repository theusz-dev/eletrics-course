/**
 * Power transformer of a 138/13,8 kV distribution substation (about 25 MVA),
 * as a 1:20 scale model. Typical layout, no maker's design: a steel tank
 * full of mineral oil on rails, radiators on both long sides, three 138 kV
 * porcelain bushings and the 13,8 kV ones on the cover, the conservator tank
 * on top with the gas relay on its pipe, the on-load tap changer compartment
 * at one end and the control cabinet. The exploded view lifts the cover with
 * the bushings and pulls the radiators out to show the active part: the
 * laminated core with the three windings.
 */
import { LatheGeometry, Vector2 } from 'three';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, Vec3 } from '../types';

const TANK = { w: 250, h: 150, d: 120 };
const PAINT = '#7d8a91';

export const meta: PartMeta = {
  id: 'power-transformer',
  label: 'Transformador de força de subestação',
  category: 'energia',
  summary:
    'Transformador de 138 kV para 13,8 kV, em maquete 1:20: tanque de óleo com radiadores, buchas de porcelana, conservador de óleo e comutador sob carga.',
  defaults: {},
  annotations: [
    { at: [0, 0, 0], anchor: 'pt-hv', text: 'Buchas de 138 kV (alta tensão)' },
    { at: [0, 0, 0], anchor: 'pt-lv', text: 'Buchas de 13,8 kV e do neutro' },
    { at: [0, 0, 0], anchor: 'pt-cons', text: 'Conservador: o óleo dilata e volta para cá' },
    { at: [0, 0, 0], anchor: 'pt-buch', text: 'Relé de gás: percebe defeito interno' },
    { at: [0, 0, 0], anchor: 'pt-rad', text: 'Radiadores: o óleo quente esfria aqui' },
    { at: [0, 0, 0], anchor: 'pt-oltc', text: 'Comutador de taps sob carga' },
    {
      at: [0, 0, 0],
      anchor: 'pt-core',
      exploded: true,
      text: 'Núcleo de chapas e as três bobinas',
    },
  ],
  explode: true,
  describe: () =>
    'Maquete 1:20 de um transformador de força de subestação, de 138 kV para 13,8 kV, com cerca de 5 m de comprimento real. Tanque cinza de óleo sobre trilhos, radiadores dos dois lados, três buchas altas de porcelana marrom de 138 kV e buchas menores de 13,8 kV, conservador de óleo em cima e o compartimento do comutador de taps numa ponta.',
  view: [0.85, 0.55, 1],
  ground: 'nenhum',
  stage: { environment: 'externo', background: '#c9dbe8' },
};

/** Porcelain bushing: a stack of sheds on a flange, as one lathe. */
function useBushing(height: number, radius: number, sheds: number) {
  return useDisposable(() => {
    const pts: Vector2[] = [new Vector2(0.001, 0), new Vector2(radius * 1.4, 0)];
    pts.push(new Vector2(radius * 1.4, height * 0.08), new Vector2(radius, height * 0.1));
    const step = (height * 0.82) / sheds;
    for (let i = 0; i < sheds; i++) {
      const y = height * 0.1 + i * step;
      pts.push(new Vector2(radius, y + step * 0.2));
      pts.push(new Vector2(radius * 1.9, y + step * 0.5));
      pts.push(new Vector2(radius, y + step * 0.75));
    }
    pts.push(new Vector2(radius * 0.8, height * 0.94), new Vector2(radius * 0.35, height));
    pts.push(new Vector2(0.001, height));
    return new LatheGeometry(pts, 20);
  }, [height, radius, sheds]);
}

function Bushings({
  xs,
  z,
  height,
  radius,
  sheds,
}: {
  xs: number[];
  z: number;
  height: number;
  radius: number;
  sheds: number;
}) {
  const geometry = useBushing(height, radius, sheds);
  return (
    <>
      {xs.map((x) => (
        <group key={x} position={[x, TANK.h, z]}>
          <mesh geometry={geometry}>
            <Material color="#6b3a22" roughness={0.18} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, height + 3, 0]}>
            <cylinderGeometry args={[radius * 0.5, radius * 0.5, 6, 12]} />
            <Material preset="aluminum" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** One radiator bank: thin vertical fins joined by two headers. */
function Radiator({ position }: { position: Vec3 }) {
  const fins = 9;
  return (
    <group position={position}>
      {Array.from({ length: fins }, (_, i) => (
        <mesh key={i} position={[(i - (fins - 1) / 2) * 6, 0, 18]}>
          <boxGeometry args={[1.2, 110, 34]} />
          <Material color={PAINT} roughness={0.6} />
        </mesh>
      ))}
      {[48, -48].map((y) => (
        <mesh key={y} position={[0, y, 4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[3, 3, 10, 10]} />
          <Material color={PAINT} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export default function PowerTransformer() {
  const half = TANK.d / 2;
  return (
    <group>
      {/* Rails and base. */}
      {[-35, 35].map((z) => (
        <mesh key={z} position={[0, 4, z]}>
          <boxGeometry args={[TANK.w + 30, 8, 10]} />
          <Material preset="steel" color="#4b4f52" />
        </mesh>
      ))}
      <mesh position={[0, -2, 0]} userData={{ noShadow: true }}>
        <boxGeometry args={[TANK.w + 160, 4, TANK.d + 160]} />
        <Material color="#9b9a92" roughness={0.95} />
      </mesh>
      {/* Tank. */}
      <mesh position={[0, 8 + TANK.h / 2, 0]}>
        <boxGeometry args={[TANK.w, TANK.h, TANK.d]} />
        <Material color={PAINT} roughness={0.55} />
      </mesh>
      {/* Active part, seen in the exploded view through the lifted cover. */}
      <group position={[0, 8, 0]}>
        {[-70, 0, 70].map((x) => (
          <group key={x} position={[x, 70, 0]}>
            <mesh>
              <cylinderGeometry args={[26, 26, 100, 24]} />
              <Material preset="copper" color="#b0662f" />
            </mesh>
            <mesh>
              <cylinderGeometry args={[14, 14, 118, 16]} />
              <Material preset="siliconSteel" />
            </mesh>
          </group>
        ))}
        {[8, 132].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <boxGeometry args={[200, 18, 30]} />
            <Material preset="siliconSteel" />
          </mesh>
        ))}
        <Anchor name="pt-core" position={[70, 120, 30]} />
      </group>
      {/* Cover with bushings, conservator and the gas relay. */}
      <Explode offset={[0, 190, 0]}>
        <mesh position={[0, 8 + TANK.h + 3, 0]}>
          <boxGeometry args={[TANK.w + 6, 6, TANK.d + 6]} />
          <Material color={PAINT} roughness={0.55} />
        </mesh>
        <group position={[0, 14, 0]}>
          <Bushings xs={[-70, 0, 70]} z={-22} height={105} radius={7} sheds={11} />
          <Bushings xs={[-75, -25, 25, 75]} z={32} height={38} radius={5} sheds={4} />
        </group>
        <Anchor name="pt-hv" position={[70, TANK.h + 120, -22]} />
        <Anchor name="pt-lv" position={[75, TANK.h + 50, 32]} />
        {/* Conservator on two supports, with the pipe and the gas relay. */}
        <mesh position={[-20, TANK.h + 105, 45]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[18, 18, 150, 24]} />
          <Material color={PAINT} roughness={0.55} />
        </mesh>
        {[-80, 40].map((x) => (
          <mesh key={x} position={[x, TANK.h + 50, 45]}>
            <boxGeometry args={[6, 90, 6]} />
            <Material color={PAINT} roughness={0.55} />
          </mesh>
        ))}
        <mesh position={[-90, TANK.h + 50, 45]}>
          <cylinderGeometry args={[2.5, 2.5, 90, 8]} />
          <Material color={PAINT} roughness={0.55} />
        </mesh>
        <mesh position={[-90, TANK.h + 45, 45]}>
          <boxGeometry args={[10, 12, 10]} />
          <Material color="#3a3d40" />
        </mesh>
        <Anchor name="pt-cons" position={[-20, TANK.h + 124, 45]} />
        <Anchor name="pt-buch" position={[-90, TANK.h + 52, 51]} />
      </Explode>
      {/* Radiators on both long sides. */}
      <Explode offset={[0, 0, -90]}>
        <Radiator position={[-60, 8 + TANK.h / 2, -half - 36]} />
        <Radiator position={[60, 8 + TANK.h / 2, -half - 36]} />
      </Explode>
      <Explode offset={[0, 0, 90]}>
        <group rotation={[0, Math.PI, 0]}>
          <Radiator position={[-60, 8 + TANK.h / 2, -half - 36]} />
          <Radiator position={[60, 8 + TANK.h / 2, -half - 36]} />
        </group>
        <Anchor name="pt-rad" position={[60, 8 + TANK.h * 0.8, half + 40]} />
      </Explode>
      {/* Tap changer compartment and control cabinet at the ends. */}
      <mesh position={[TANK.w / 2 + 18, 8 + TANK.h * 0.6, 0]}>
        <boxGeometry args={[36, TANK.h * 0.8, 70]} />
        <Material color={PAINT} roughness={0.55} />
      </mesh>
      <Anchor name="pt-oltc" position={[TANK.w / 2 + 36, 8 + TANK.h * 0.7, 0]} />
      <mesh position={[-TANK.w / 2 - 14, 8 + 60, 30]}>
        <boxGeometry args={[28, 80, 50]} />
        <Material color="#9aa4ab" roughness={0.5} />
      </mesh>
    </group>
  );
}
