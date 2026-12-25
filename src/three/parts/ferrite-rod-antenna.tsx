/**
 * Ferrite rod antenna of a pocket AM radio: a 10 mm ferrite rod, 100 mm
 * long, with the tuning coil (about 70 turns of fine enamelled wire on a
 * paper sleeve, roughly 240 µH with the rod) and a small coupling coil of a
 * few turns beside it. Typical dimensions of the common 10 × 100 mm rods.
 * The ferrite gathers the magnetic field of the wave, so a few centimetres
 * of rod do the job of metres of wire; the antenna is directional and
 * receives best broadside to the station. `slide` moves the coil along the
 * rod, the way the inductance is trimmed at the factory.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { helixGeometry } from './_helix';

export interface FerriteRodAntennaProps {
  /** Offset of the coil from the rod's centre (mm). */
  slide?: number;
}

const ROD = { r: 5, length: 100 };
const Y = ROD.r + 3;
const SLEEVE = { r: 5.6, length: 34 };
const MAIN = { turns: 70, length: 25, wire: 0.17 };
const LINK = { turns: 8, length: 3, wire: 0.17 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { slide: Math.min(Math.max(Number(p.slide), -30), 30) };
};

/** Relative inductance with the coil off centre: highest at the middle. */
export const inductanceFactor = (slide: number) => 1 - 0.25 * (slide / 30) ** 2;

export const meta: PartMeta = {
  id: 'ferrite-rod-antenna',
  label: 'Antena de ferrite',
  category: 'magnetismo',
  summary:
    'Bastão de ferrite de 10 mm × 100 mm com a bobina de sintonia e uma bobina pequena de acoplamento, a antena de ondas médias dos rádios portáteis.',
  defaults: { slide: 0 },
  controls: {
    slide: {
      kind: 'number',
      label: 'Posição da bobina no bastão',
      min: -30,
      max: 30,
      step: 1,
      unit: 'mm',
    },
  },
  annotations: [
    {
      at: [0, 0, 0],
      anchor: 'fr-rod',
      text: 'Bastão de ferrite: concentra o campo magnético da onda',
    },
    { at: [0, 0, 0], anchor: 'fr-main', text: 'Bobina de sintonia, cerca de 70 espiras' },
    { at: [0, 0, 0], anchor: 'fr-link', text: 'Bobina de acoplamento: leva o sinal ao transistor' },
    {
      at: [0, 0, 0],
      anchor: 'fr-sleeve',
      text: 'Tubo de papel: a bobina desliza no bastão',
      exploded: true,
    },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Antena de ferrite: bastão cinza-escuro de 10 mm de diâmetro e 100 mm de comprimento, com uma bobina de fio esmaltado de cobre enrolada num tubo de papel${p.slide === 0 ? ' no meio do bastão' : `, ${formatNumber(Math.round(Math.abs(p.slide)), 3)} mm fora do meio`}, e uma bobina pequena de poucas espiras ao lado. A indutância fica em cerca de ${formatNumber(Math.round(inductanceFactor(p.slide) * 100), 3)} % da máxima.`;
  },
  view: [0.25, 0.5, 1],
};

export default function FerriteRodAntenna(props: FerriteRodAntennaProps) {
  const p = resolve(props as PartProps);
  const main = useDisposable(
    () => helixGeometry(SLEEVE.r + MAIN.wire, MAIN.turns, MAIN.length, MAIN.wire),
    [],
  );
  const link = useDisposable(
    () => helixGeometry(SLEEVE.r + LINK.wire, LINK.turns, LINK.length, LINK.wire),
    [],
  );
  const cx = p.slide;
  const leadStart = cx - MAIN.length / 2;
  const leadEnd = cx + MAIN.length / 2;
  const linkX = cx + MAIN.length / 2 + 5;

  return (
    <group>
      {/* Rubber holders at the ends. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 40, Y / 2, 0]}>
          <boxGeometry args={[6, Y, 12]} />
          <Material preset="rubber" />
        </mesh>
      ))}
      <mesh position={[0, Y, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[ROD.r, ROD.r, ROD.length, 48]} />
        <Material preset="ferrite" />
      </mesh>
      <Anchor name="fr-rod" position={[-42, Y + ROD.r, 0]} />
      <Explode offset={[0, 14, 0]}>
        <group position={[cx, Y, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[SLEEVE.r, SLEEVE.r, SLEEVE.length, 48, 1, true]} />
            <Material preset="paper" side={2} />
          </mesh>
          <Anchor name="fr-sleeve" position={[-SLEEVE.length / 2, SLEEVE.r, 0]} />
          <mesh geometry={main}>
            <Material preset="magnetWire" />
          </mesh>
          <Anchor name="fr-main" position={[0, SLEEVE.r + 0.5, 0]} />
          <mesh geometry={link} position={[MAIN.length / 2 + 5, 0, 0]}>
            <Material preset="magnetWire" color="#8a3a22" />
          </mesh>
          <Anchor name="fr-link" position={[MAIN.length / 2 + 5, SLEEVE.r + 0.5, 0]} />
        </group>
      </Explode>
      {/* Leads of both coils, down to the bench. */}
      {[leadStart, leadEnd, linkX - 1.5, linkX + 1.5].map((x, k) => (
        <Wire
          key={k}
          points={[
            [x, Y, SLEEVE.r + 0.2],
            [x, Y - 2, SLEEVE.r + 3],
            [x + (k - 1.5) * 2, 0.3, SLEEVE.r + 14],
          ]}
          radius={0.17}
          smooth
          material={{ preset: 'magnetWire', ...(k > 1 ? { color: '#8a3a22' } : {}) }}
        />
      ))}
    </group>
  );
}
