/**
 * Line bay of a 138 kV substation, as a 1:50 scale model, the three phases
 * side by side. From the bus to the line: bus disconnector, SF6 circuit
 * breaker, current transformer, line disconnector with its earthing blade,
 * surge arrester and the gantry where the line leaves. Disconnectors are
 * vertical-break: the blade lifts and leaves a gap you can see (corte
 * visível). Typical layout, no maker's design.
 */
import { LatheGeometry, Vector2 } from 'three';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';

export interface SubstationBayProps {
  breakerClosed?: boolean;
  disconnectorsClosed?: boolean;
  earthed?: boolean;
}

const PHASES = [-50, 0, 50];
const X = { bus: -260, s1: -170, dj: -60, tc: 30, s2: 120, pr: 200, gantry: 250 };
const H = 90; // height of the live parts above the steel supports

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    breakerClosed: p.breakerClosed !== false,
    disconnectorsClosed: p.disconnectorsClosed !== false,
    earthed: p.earthed === true,
  };
};

export const meta: PartMeta = {
  id: 'substation-bay',
  label: 'Vão de linha de uma subestação',
  category: 'energia',
  summary:
    'Maquete 1:50 de um vão de linha de 138 kV: seccionadoras, disjuntor a SF6, transformador de corrente, para-raios e o pórtico de saída da linha.',
  defaults: { breakerClosed: true, disconnectorsClosed: true, earthed: false },
  controls: {
    breakerClosed: { kind: 'toggle', label: 'Disjuntor fechado' },
    disconnectorsClosed: { kind: 'toggle', label: 'Seccionadoras fechadas' },
    earthed: { kind: 'toggle', label: 'Lâmina de terra fechada' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'sb-bus', text: 'Barramento da subestação' },
    { at: [0, 0, 0], anchor: 'sb-s1', text: 'Seccionadora: só abre sem corrente' },
    { at: [0, 0, 0], anchor: 'sb-dj', text: 'Disjuntor a SF6: interrompe carga e curto' },
    { at: [0, 0, 0], anchor: 'sb-tc', text: 'Transformador de corrente: alimenta o relé' },
    { at: [0, 0, 0], anchor: 'sb-st', text: 'Lâmina de terra da linha' },
    { at: [0, 0, 0], anchor: 'sb-pr', text: 'Para-raios de óxido de zinco' },
    { at: [0, 0, 0], anchor: 'sb-out', text: 'Pórtico: daqui sai a linha' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Maquete 1:50 de um vão de linha de 138 kV, com as três fases lado a lado: seccionadora de barra, disjuntor, transformador de corrente, seccionadora de linha com lâmina de terra, para-raios e pórtico. Disjuntor ${p.breakerClosed ? 'fechado' : 'aberto'}, seccionadoras ${p.disconnectorsClosed ? 'fechadas' : 'abertas, com a lâmina levantada'}, lâmina de terra ${p.earthed ? 'fechada' : 'aberta'}.`;
  },
  view: [0.75, 0.6, 1],
  ground: 'nenhum',
  stage: { environment: 'externo', background: '#c9dbe8' },
};

/** A porcelain post insulator with sheds, standing on y = 0. */
function usePost(height: number, radius: number, sheds: number) {
  return useDisposable(() => {
    const pts: Vector2[] = [new Vector2(0.001, 0), new Vector2(radius * 1.3, 0)];
    const step = height / sheds;
    for (let i = 0; i < sheds; i++) {
      const y = i * step;
      pts.push(new Vector2(radius, y + step * 0.15));
      pts.push(new Vector2(radius * 1.8, y + step * 0.45));
      pts.push(new Vector2(radius, y + step * 0.7));
    }
    pts.push(new Vector2(radius * 1.3, height), new Vector2(0.001, height));
    return new LatheGeometry(pts, 16);
  }, [height, radius, sheds]);
}

function Support({ at, height }: { at: Vec3; height: number }) {
  return (
    <mesh position={[at[0], height / 2, at[2]]}>
      <boxGeometry args={[8, height, 8]} />
      <Material preset="zinc" roughness={0.5} />
    </mesh>
  );
}

const SUPPORT = 60;
const POST = H - SUPPORT;

export default function SubstationBay(props: SubstationBayProps) {
  const p = resolve(props as PartProps);
  const post = usePost(POST, 3.2, 8);
  const tall = usePost(70, 5, 12);
  const top = SUPPORT + POST;
  const lift = p.disconnectorsClosed ? 0 : -1.15;

  /** Vertical-break disconnector: two posts and a blade hinged on the first. */
  const disconnector = (x: number, z: number, earth = false) => (
    <group>
      {[-22, 22].map((dx) => (
        <group key={dx}>
          <Support at={[x + dx, 0, z]} height={SUPPORT} />
          <mesh geometry={post} position={[x + dx, SUPPORT, z]}>
            <Material preset="ceramicWhite" color="#6b3a22" roughness={0.2} />
          </mesh>
        </group>
      ))}
      <group position={[x - 22, top + 2, z]} rotation={[0, 0, -lift]}>
        <mesh position={[22, 0, 0]}>
          <boxGeometry args={[46, 2.5, 3]} />
          <Material preset="aluminum" />
        </mesh>
      </group>
      {earth && (
        <group position={[x + 22, SUPPORT + 6, z + 8]} rotation={[p.earthed ? 0 : 0.9, 0, 0]}>
          <mesh position={[0, (POST - 4) / 2, 0]}>
            <cylinderGeometry args={[1, 1, POST - 4, 6]} />
            <Material preset="steel" />
          </mesh>
        </group>
      )}
    </group>
  );

  return (
    <group>
      <mesh position={[0, -2, 0]} userData={{ noShadow: true }}>
        <boxGeometry args={[620, 4, 220]} />
        <Material color="#a7a59c" roughness={0.95} />
      </mesh>
      {/* Bus: three tubes on a gantry. */}
      <mesh position={[X.bus, top + 15, 0]}>
        <boxGeometry args={[8, 8, 150]} />
        <Material preset="zinc" />
      </mesh>
      {[-75, 75].map((z) => (
        <Support key={z} at={[X.bus, 0, z]} height={top + 15} />
      ))}
      {PHASES.map((z) => (
        <mesh key={z} position={[X.bus + 12, top + 6, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[2.5, 2.5, 24, 10]} />
          <Material preset="aluminum" />
        </mesh>
      ))}
      <Anchor name="sb-bus" position={[X.bus, top + 20, 60]} />
      {PHASES.map((z) => (
        <group key={z}>
          {disconnector(X.s1, z)}
          {/* Breaker: a column of porcelain with the interrupter head. */}
          <Support at={[X.dj, 0, z]} height={SUPPORT - 15} />
          <mesh geometry={tall} position={[X.dj, SUPPORT - 15, z]}>
            <Material preset="ceramicWhite" color="#6b3a22" roughness={0.2} />
          </mesh>
          <mesh position={[X.dj, top + 3, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[7, 7, 40, 16]} />
            <Material preset="aluminum" />
          </mesh>
          <mesh position={[X.dj, SUPPORT - 22, z]}>
            <boxGeometry args={[18, 14, 18]} />
            <Material color="#8b959b" />
          </mesh>
          <mesh position={[X.dj + 10, SUPPORT - 22, z]}>
            <boxGeometry args={[2, 6, 6]} />
            <Material color={p.breakerClosed ? '#c4231c' : '#2e8b57'} />
          </mesh>
          {/* Current transformer. */}
          <Support at={[X.tc, 0, z]} height={SUPPORT - 15} />
          <mesh geometry={tall} position={[X.tc, SUPPORT - 15, z]} scale={[0.8, 0.85, 0.8]}>
            <Material preset="ceramicWhite" color="#6b3a22" roughness={0.2} />
          </mesh>
          <mesh position={[X.tc, top + 2, z]}>
            <sphereGeometry args={[9, 16, 12]} />
            <Material preset="zinc" />
          </mesh>
          {disconnector(X.s2, z, true)}
          {/* Surge arrester. */}
          <Support at={[X.pr, 0, z]} height={SUPPORT - 10} />
          <mesh geometry={post} position={[X.pr, SUPPORT - 10, z]} scale={[0.8, 1.2, 0.8]}>
            <Material preset="siliconeRubber" color="#8d9396" />
          </mesh>
          {/* Connections between the equipment. */}
          <Wire
            points={[
              [X.bus + 22, top + 6, z],
              [X.s1 - 22, top + 4, z],
            ]}
            radius={1.2}
            material={{ preset: 'aluminum' }}
          />
          <Wire
            points={[
              [X.s1 + 22, top + 4, z],
              [X.dj - 20, top + 3, z],
            ]}
            radius={1.2}
            material={{ preset: 'aluminum' }}
          />
          <Wire
            points={[
              [X.dj + 20, top + 3, z],
              [X.tc, top + 9, z],
              [X.s2 - 22, top + 4, z],
            ]}
            radius={1.2}
            smooth
            material={{ preset: 'aluminum' }}
          />
          <Wire
            points={[
              [X.s2 + 22, top + 4, z],
              [X.pr, top + 12, z],
              [X.gantry, top + 70, z],
            ]}
            radius={1.2}
            smooth
            material={{ preset: 'aluminum' }}
          />
        </group>
      ))}
      <Anchor name="sb-s1" position={[X.s1, top + 8, 50]} />
      <Anchor name="sb-dj" position={[X.dj, top + 12, 50]} />
      <Anchor name="sb-tc" position={[X.tc, top + 12, 50]} />
      <Anchor name="sb-st" position={[X.s2 + 22, SUPPORT + 20, 58]} />
      <Anchor name="sb-pr" position={[X.pr, top + 10, 50]} />
      {/* Gantry where the line leaves. */}
      {[-80, 80].map((z) => (
        <Support key={z} at={[X.gantry, 0, z]} height={top + 80} />
      ))}
      <mesh position={[X.gantry, top + 80, 0]}>
        <boxGeometry args={[8, 8, 168]} />
        <Material preset="zinc" />
      </mesh>
      <Anchor name="sb-out" position={[X.gantry, top + 84, 60]} />
    </group>
  );
}
