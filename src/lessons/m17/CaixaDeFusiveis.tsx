/*
 * Lesson 17.5: fill the fuse box of a car. For each circuit, read the load,
 * compute the current and click the blade fuse to plug in. Each slot tells
 * whether the fuse is too small (blows in normal use), right, larger than it
 * needs, or dangerous (larger than the wire takes). Model in ./fusiveis-carro.ts.
 */
import { useId, useState, type CSSProperties } from 'react';
import Palco from '../../scenes/Palco';
import { formatNumber } from '../m00/formato';
import {
  BLADES,
  CIRCUITS,
  MARGIN,
  judge,
  loadCurrent,
  rightFuse,
  type Verdict,
} from './fusiveis-carro';
import '../m00/widget.css';
import './m17.css';

const n = (v: number, d = 1) => formatNumber(Number(v.toFixed(d)));
const bladeOf = (amps: number) => BLADES.find((b) => b.amps === amps)!;

const TEXT: Record<Verdict, string> = {
  pequeno: 'Pequeno demais: rompe com o uso normal.',
  certo: 'Certo: aguenta a carga com folga e protege o fio.',
  folgado: 'Funciona, mas protege menos: o fio só está seguro porque aguenta mais.',
  perigoso:
    'Perigoso: maior que o fio aguenta. Num curto, o fio esquenta antes de o fusível romper.',
};

export default function CaixaDeFusiveis() {
  const id = useId();
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [showWork, setShowWork] = useState(false);
  const done = CIRCUITS.filter(
    (c) => picks[c.id] !== undefined && judge(c, picks[c.id]!) === 'certo',
  );

  return (
    <section className="lw fusiveis" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Desafio</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Monte a caixa de fusíveis
        </h3>
        <p className="lw__lead">
          Para cada circuito, calcule a corrente (I = P ÷ 12 V), some {n((MARGIN - 1) * 100, 0)} %
          de folga e escolha o menor fusível que aguenta. Ele não pode ser maior do que o fio
          aguenta.
        </p>
      </header>
      <Palco
        part="scene-fuse-box"
        label={`Caixa de fusíveis do carro com ${Object.keys(picks).length} de ${CIRCUITS.length} fusíveis encaixados`}
        height={320}
        props={{
          amps: CIRCUITS.map((c) => picks[c.id] ?? 0).join(','),
          states: CIRCUITS.map((c) =>
            picks[c.id] === undefined ? '' : judge(c, picks[c.id]!),
          ).join(','),
        }}
      />
      <div className="lw__body fusiveis__lista">
        {CIRCUITS.map((c) => {
          const pick = picks[c.id];
          const verdict = pick === undefined ? undefined : judge(c, pick);
          return (
            <fieldset key={c.id} className="lw__group fusiveis__slot" data-verdict={verdict}>
              <legend className="lw__legend">
                {c.name}: {c.load}, fio de {n(c.wire)} mm² (aguenta até {n(c.wireMax)} A)
              </legend>
              <div className="fusiveis__lamina-lista">
                {BLADES.map((b) => (
                  <label
                    key={b.amps}
                    className="fusiveis__lamina"
                    style={{ '--lamina': b.color } as CSSProperties}
                  >
                    <input
                      type="radio"
                      className="lw__sr"
                      name={`${id}-${c.id}`}
                      checked={pick === b.amps}
                      onChange={() => setPicks((o) => ({ ...o, [c.id]: b.amps }))}
                    />
                    <span className="fusiveis__corpo" aria-hidden="true" />
                    <span className="num">{n(b.amps)} A</span>
                    <span className="lw__sr">({b.name})</span>
                  </label>
                ))}
              </div>
              <p className="fusiveis__resposta" aria-live="polite">
                {verdict ? TEXT[verdict] : null}
                {showWork && (
                  <>
                    {' '}
                    {n(c.watts, 0)} W ÷ 12 V = {n(loadCurrent(c), 2)} A; com folga,{' '}
                    {n(loadCurrent(c) * MARGIN, 2)} A: fusível de {n(rightFuse(c))} A (
                    {bladeOf(rightFuse(c)).name}).
                  </>
                )}
              </p>
            </fieldset>
          );
        })}
      </div>
      <div className="lw__output fusiveis__rodape">
        <p className="lw__value">
          {done.length} de {CIRCUITS.length} certos
        </p>
        <button type="button" className="lw__btn" onClick={() => setShowWork((v) => !v)}>
          {showWork ? 'Esconder as contas' : 'Mostrar as contas'}
        </button>
      </div>
    </section>
  );
}
