/**
 * Street pole with a distribution transformer, as a 1:20 scale model of the
 * usual Brazilian urban pole: an 11 m concrete pole (double T section), the
 * 13,8 kV primary on pin insulators at the top, three fuse cutouts and three
 * surge arresters on a lower cross-arm, the three-phase transformer (13,8 kV
 * to 220/127 V) hung on the pole, the multiplexed low voltage cable (three
 * phases twisted around the bare neutral) and a street light. A fuse that
 * blew leaves its tube hanging open, which is what a resident sees from the
 * ground. Typical dimensions; no utility's standard.
 */
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';

export interface UtilityPoleProps {
  /** The fuse of one phase blew: its tube hangs open. */
  fuseBlown?: boolean;
  /** The street light is on (night). */
  lightOn?: boolean;
}

const POLE = 550;
const PRIMARY = 530;
const CUTOUT = 470;
const TRAFO = 400;
const SECONDARY = 340;
const REACH = 420;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { fuseBlown: p.fuseBlown === true, lightOn: p.lightOn === true };
};

export const meta: PartMeta = {
  id: 'utility-pole',
  label: 'Poste com transformador de distribuição',
  category: 'energia',
  summary:
    'Maquete 1:20 de um poste de concreto da rua com a rede de 13,8 kV, as chaves fusíveis, os para-raios, o transformador trifásico e a rede de baixa tensão multiplexada.',
  defaults: { fuseBlown: false, lightOn: false },
  controls: {
    fuseBlown: { kind: 'toggle', label: 'Elo fusível queimado' },
    lightOn: { kind: 'toggle', label: 'Iluminação pública acesa' },
  },
  annotations: (props) => {
    const p = resolve(props);
    return [
      { at: [0, 0, 0], anchor: 'up-primary', text: 'Rede primária: três fases de 13,8 kV' },
      {
        at: [0, 0, 0],
        anchor: 'up-cutout',
        text: p.fuseBlown
          ? 'Chave fusível aberta: o elo queimou e o tubo caiu'
          : 'Chaves fusíveis: protegem o transformador',
      },
      { at: [0, 0, 0], anchor: 'up-arrester', text: 'Para-raios' },
      { at: [0, 0, 0], anchor: 'up-trafo', text: 'Transformador: 13,8 kV para 220/127 V' },
      { at: [0, 0, 0], anchor: 'up-sec', text: 'Rede de baixa tensão multiplexada, com o neutro' },
      { at: [0, 0, 0], anchor: 'up-ground', text: 'Descida do aterramento' },
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    return `Maquete 1:20 de um poste de concreto de 11 m com a rede de 13,8 kV no alto, três chaves fusíveis e três para-raios numa cruzeta mais baixa, o transformador trifásico cinza preso ao poste e a rede de baixa tensão multiplexada saindo para os dois lados. ${p.fuseBlown ? 'O tubo de uma das chaves fusíveis está pendurado, aberto: o elo queimou e as casas desse transformador estão sem energia.' : 'As três chaves fusíveis estão fechadas.'}${p.lightOn ? ' A luminária da rua está acesa.' : ''}`;
  },
  view: [1, 0.35, 0.8],
  ground: 'nenhum',
  stage: (props) =>
    resolve(props).lightOn
      ? { environment: 'externo', background: '#1d2836', exposure: 0.55 }
      : { environment: 'externo', background: '#c9dbe8' },
};

/** A cross-arm along z at height y, on the side +x of the pole. */
function CrossArm({ y, length }: { y: number; length: number }) {
  return (
    <mesh position={[9, y, 0]}>
      <boxGeometry args={[5, 6, length]} />
      <Material color="#b9b5aa" roughness={0.85} />
    </mesh>
  );
}

/** A pin insulator of 15 kV class. */
function PinInsulator({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[4, 2.5, 6, 14]} />
        <Material preset="ceramicWhite" color="#d9d6cf" roughness={0.25} />
      </mesh>
      <mesh position={[0, 6.5, 0]}>
        <cylinderGeometry args={[5, 4, 1.5, 14]} />
        <Material preset="ceramicWhite" color="#d9d6cf" roughness={0.25} />
      </mesh>
    </group>
  );
}

/** Phases on the cross-arm: two on one side of the pole, one on the other. */
const ZS = [-32, 14, 34];

export default function UtilityPole(props: UtilityPoleProps) {
  const p = resolve(props as PartProps);
  const primary = (z: number): Vec3[] =>
    Array.from({ length: 9 }, (_, i) => {
      const x = -REACH + (2 * REACH * i) / 8;
      return [9 + x, PRIMARY + 8 - 18 * (x / REACH) ** 2, z];
    });
  return (
    <group>
      <mesh position={[0, -2, 0]} userData={{ noShadow: true }}>
        <boxGeometry args={[REACH * 2, 4, REACH * 2]} />
        <Material color="#9d9a91" roughness={0.95} />
      </mesh>
      {/* Concrete pole: double T, tapering. */}
      <mesh position={[0, POLE / 2, 0]}>
        <boxGeometry args={[12, POLE, 9]} />
        <Material color="#b6b2a8" roughness={0.9} />
      </mesh>
      <mesh position={[0, POLE / 2, 0]}>
        <boxGeometry args={[4, POLE, 15]} />
        <Material color="#b6b2a8" roughness={0.9} />
      </mesh>
      {/* Primary. */}
      <CrossArm y={PRIMARY} length={80} />
      {ZS.map((z) => (
        <group key={z}>
          <PinInsulator at={[9, PRIMARY + 3, z]} />
          <Wire points={primary(z)} radius={0.8} smooth material={{ preset: 'aluminum' }} />
        </group>
      ))}
      <Anchor name="up-primary" position={[9, PRIMARY + 12, 34]} />
      {/* Cutouts and arresters. */}
      <CrossArm y={CUTOUT} length={80} />
      {ZS.map((z, k) => {
        const blown = p.fuseBlown && k === 2;
        return (
          <group key={z}>
            <mesh position={[16, CUTOUT + 10, z]} rotation={[0, 0, 0.25]}>
              <cylinderGeometry args={[2, 2, 14, 10]} />
              <Material preset="ceramicWhite" color="#8a5a3c" roughness={0.3} />
            </mesh>
            <group position={[20, CUTOUT + 2, z + 5]} rotation={[0, 0, blown ? -2.6 : 0.25]}>
              <mesh position={[0, 9, 0]}>
                <cylinderGeometry args={[1.3, 1.3, 18, 8]} />
                <Material color="#3d4a2a" roughness={0.6} />
              </mesh>
            </group>
            <mesh position={[16, CUTOUT - 14, z - 7]}>
              <cylinderGeometry args={[1.8, 1.8, 14, 8]} />
              <Material preset="siliconeRubber" color="#7f8487" />
            </mesh>
            {/* Drop from the primary to the cutout and on to the transformer. */}
            <Wire
              points={[
                [9, PRIMARY + 9, z],
                [16, CUTOUT + 22, z],
              ]}
              radius={0.5}
              material={{ preset: 'copper' }}
            />
            <Wire
              points={[
                [22, CUTOUT - 4, z + 5],
                [26, TRAFO + 46, z * 0.3],
              ]}
              radius={0.5}
              material={{ preset: 'copper' }}
            />
          </group>
        );
      })}
      <Anchor name="up-cutout" position={[22, CUTOUT + 14, 30]} />
      <Anchor name="up-arrester" position={[16, CUTOUT - 18, -34]} />
      {/* Transformer tank with bushings. */}
      <group position={[28, TRAFO, 0]}>
        <mesh>
          <cylinderGeometry args={[17, 17, 46, 24]} />
          <Material color="#8c969c" roughness={0.55} />
        </mesh>
        <mesh position={[0, 24, 0]}>
          <cylinderGeometry args={[18, 18, 2, 24]} />
          <Material color="#8c969c" roughness={0.55} />
        </mesh>
        {[-9, 0, 9].map((z) => (
          <mesh key={z} position={[4, 30, z]}>
            <cylinderGeometry args={[1.8, 2.6, 10, 10]} />
            <Material preset="ceramicWhite" color="#8a5a3c" roughness={0.3} />
          </mesh>
        ))}
        {[-9, -3, 3, 9].map((z) => (
          <mesh key={z} position={[17, 8, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.5, 1.8, 6, 10]} />
            <Material preset="ceramicWhite" color="#8a5a3c" roughness={0.3} />
          </mesh>
        ))}
        {[-14, 14].map((y) => (
          <mesh key={y} position={[-15, y, 0]}>
            <boxGeometry args={[6, 4, 26]} />
            <Material preset="zinc" />
          </mesh>
        ))}
      </group>
      <Anchor name="up-trafo" position={[45, TRAFO + 10, 0]} />
      {/* Secondary: multiplexed cable leaving both ways. */}
      <CrossArm y={SECONDARY} length={10} />
      {[-1, 1].map((s) => (
        <Wire
          key={s}
          points={Array.from({ length: 7 }, (_, i) => {
            const t = i / 6;
            return [10 + t * (REACH - 10) * s, SECONDARY - 14 * t * t, 0] as Vec3;
          }).map(([x, y, z]) => [z, y, x] as Vec3)}
          radius={2.6}
          smooth
          material={{ preset: 'absBlack', color: '#1d1f22' }}
        />
      ))}
      <Wire
        points={[
          [45, TRAFO + 8, 0],
          [30, SECONDARY + 4, 0],
          [9, SECONDARY, 0],
        ]}
        radius={1.6}
        smooth
        material={{ preset: 'absBlack', color: '#1d1f22' }}
      />
      <Anchor name="up-sec" position={[0, SECONDARY, 160]} />
      {/* Ground wire down the pole. */}
      <Wire
        points={[
          [-7, TRAFO - 20, 0],
          [-7, 4, 0],
        ]}
        radius={0.5}
        material={{ preset: 'copper' }}
      />
      <Anchor name="up-ground" position={[-8, 120, 0]} />
      {/* Street light. */}
      <Wire
        points={[
          [-6, 300, 0],
          [-40, 318, 0],
          [-70, 318, 0],
        ]}
        radius={1.6}
        bend={12}
        material={{ preset: 'zinc' }}
      />
      <mesh position={[-74, 314, 0]}>
        <boxGeometry args={[22, 6, 12]} />
        <Material color="#5c6266" />
      </mesh>
      <mesh position={[-74, 310.8, 0]}>
        <boxGeometry args={[18, 0.6, 9]} />
        <Material
          color={p.lightOn ? '#fff4dc' : '#d7d7d2'}
          emissive={p.lightOn ? '#ffe9c2' : '#000000'}
          emissiveIntensity={p.lightOn ? 4 : 0}
        />
      </mesh>
      {p.lightOn && (
        <pointLight
          position={[-74, 300, 0]}
          intensity={4}
          distance={400}
          decay={0}
          color="#ffe2b0"
        />
      )}
    </group>
  );
}
