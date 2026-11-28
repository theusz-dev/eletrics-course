/*
 * Lesson 17.4: choose the cable from the door phone to the gate and see how
 * much of the 12 V reaches the lock, and whether it opens. Press the button to
 * try it: the bar fills with the lock current and the latch slides back when
 * it reaches 0,6 A. Model in ./cabo-portao.ts.
 */
import { useId, useMemo, useState, type CSSProperties } from 'react';
import { formatNumber } from '../m00/formato';
import Faixa from './Faixa';
import { CONDUCTORS, LOCK, gate } from './cabo-portao';
import '../m00/widget.css';
import './m17.css';

const n = (v: number, d = 1) => formatNumber(Number(v.toFixed(d)));

export default function CaboPortao() {
  const id = useId();
  const [metres, setMetres] = useState(40);
  const [conductor, setConductor] = useState(CONDUCTORS[0]!.id);
  const [pairs, setPairs] = useState(1);
  const [pressed, setPressed] = useState(false);
  const section = CONDUCTORS.find((c) => c.id === conductor)!.section;
  const r = useMemo(() => gate({ metres, section, pairs }), [metres, section, pairs]);
  const open = pressed && r.opens;
  const level = pressed ? Math.min(1, r.current / LOCK.rated) : 0;

  return (
    <section className="lw portao" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Projeto</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O cabo até o portão
        </h3>
        <p className="lw__lead">
          Escolha o cabo e a distância, e aperte o botão do interfone. A fechadura de 12 V só
          destrava com pelo menos {n(LOCK.release)} A.
        </p>
      </header>
      <div
        className="portao__desenho"
        data-open={open}
        data-pressed={pressed}
        style={{ '--portao-nivel': level } as CSSProperties}
        role="img"
        aria-label={
          pressed
            ? `Botão apertado: ${n(r.lockVoltage)} V e ${n(r.current, 2)} A na fechadura, que ${open ? 'destrava' : 'só dá um tranco e não abre'}.`
            : 'Botão solto: a fechadura está travada.'
        }
      >
        <span className="portao__casa">Interfone</span>
        <span className="portao__cabo">
          <span className="portao__fluxo" />
          <span className="portao__metros num">{n(metres, 0)} m</span>
        </span>
        <span className="portao__fechadura">
          <span className="portao__lingueta" />
        </span>
        <span className="portao__barra" aria-hidden="true">
          <span className="portao__barra-cheia" />
          <span className="portao__barra-limite" />
        </span>
        <span className="portao__legenda" aria-hidden="true">
          <span className="num">
            Corrente na fechadura: {pressed ? `${n(r.current, 2)} A` : '0 A (botão solto)'}
          </span>
          <span className="num">mínimo {n(LOCK.release)} A</span>
        </span>
      </div>
      <div className="lw__body m17-duas">
        <div className="lw__controls">
          <div className="lw__field">
            <label htmlFor={`${id}-cabo`}>Cabo</label>
            <select
              id={`${id}-cabo`}
              value={conductor}
              onChange={(e) => setConductor(e.target.value)}
            >
              {CONDUCTORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <Faixa
            label="Distância da casa ao portão"
            value={metres}
            shown={`${n(metres, 0)} m`}
            spoken={`${n(metres, 0)} metros`}
            min={5}
            max={120}
            step={5}
            onChange={setMetres}
          />
          <fieldset className="lw__group">
            <legend className="lw__legend">Pares usados juntos</legend>
            <div className="lw__choices">
              {[1, 2, 3].map((p) => (
                <label key={p} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-pares`}
                    checked={pairs === p}
                    onChange={() => setPairs(p)}
                  />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            aria-pressed={pressed}
            onPointerDown={() => setPressed(true)}
            onPointerUp={() => setPressed(false)}
            onPointerLeave={() => setPressed(false)}
            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPressed(true)}
            onKeyUp={() => setPressed(false)}
            onBlur={() => setPressed(false)}
          >
            Segure para abrir o portão
          </button>
        </div>
        <div className="lw__output" aria-live="polite">
          <div className="m17-valores">
            <div>
              <span className="lw__value-label">Resistência do cabo (ida e volta)</span>
              <span className="lw__value">{n(r.cable, 2)} Ω</span>
            </div>
            <div>
              <span className="lw__value-label">Corrente com o botão apertado</span>
              <span className="lw__value">{n(r.current, 2)} A</span>
            </div>
            <div>
              <span className="lw__value-label">Tensão na fechadura</span>
              <span className="lw__value">{n(r.lockVoltage)} V</span>
            </div>
            <div>
              <span className="lw__value-label">Perdidos no cabo</span>
              <span className="lw__value">{n(r.cableDrop)} V</span>
            </div>
            <div>
              <span className="lw__value-label">Distância máxima com este cabo</span>
              <span className="lw__value">{n(r.maxMetres, 0)} m</span>
            </div>
          </div>
          {r.opens ? (
            <p className="lw__note">
              Abre. Sobra {n((r.current / LOCK.release - 1) * 100, 0)} % de corrente acima do
              mínimo: o bastante para uma fechadura um pouco gasta ou um dia de rede baixa.
            </p>
          ) : (
            <p className="lw__status lw__status--warn">
              <span className="lw__status-dot" aria-hidden="true" />
              Não abre: a bobina só dá um tranco. Use mais pares juntos, um cabo mais grosso, ou
              encurte o caminho.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
