/*
 * Lesson 29.5: the drilling station running its GRAFCET, translated into
 * Ladder and executed by the Ladder evaluator of module 19. The student
 * starts cycles, takes the part away, and finds which transition a defect
 * blocks.
 */
import { useId, useMemo, useState } from 'react';
import { usePlc } from '../m19/ladder/usePlc';
import { LadderView } from '../m19/ladder/LadderView';
import {
  A_STROKE,
  activeStep,
  B_STROKE,
  FAULT_EXPLANATIONS,
  PROGRAM,
  STATION_FAULTS,
  STEPS,
  SYMBOLS,
  TRANSITIONS,
  stationWorld,
  type StationFault,
} from './grafcet';
import { Choices, Head, IoLed } from './ui';
import '../m00/widget.css';
import './m29.css';

function Station({ fault }: { fault: StationFault }) {
  const world = useMemo(() => stationWorld(fault), [fault]);
  const plc = usePlc(PROGRAM, world);
  const bits = plc.state?.bits ?? {};
  const step = activeStep(bits);
  const s = plc.world;
  const [guess, setGuess] = useState<number | ''>('');
  const [checked, setChecked] = useState(false);
  const stuckAt = fault === 'sensor-b-embaixo' ? 2 : fault === 'bobina-y1' ? 1 : undefined;
  const part = plc.active.has('I1');

  return (
    <>
      <div className="lw__controls">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onPointerDown={() => plc.press('I0')}
          onPointerUp={() => plc.release('I0')}
          onPointerLeave={() => plc.release('I0')}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && plc.press('I0')}
          onKeyUp={() => plc.release('I0')}
        >
          Partida (I0)
        </button>
        <button
          type="button"
          className="lw__btn"
          aria-pressed={part}
          onClick={() => plc.toggle('I1')}
        >
          {part ? 'Retirar a peça' : 'Colocar uma peça'}
        </button>
      </div>
      <div className="m29__grafcet-lado">
        <ol className="m29__grafcet" aria-label="GRAFCET da estação">
          {STEPS.map((st, i) => {
            const tr = TRANSITIONS[i]!;
            const ok = tr.tags.every((t) => plc.inputs[t]);
            return (
              <li key={st.id}>
                <div
                  className="m29__etapa"
                  data-ativa={step === st.id ? 'true' : undefined}
                  data-step={st.id}
                >
                  <b>{st.id}</b>
                  <span>
                    {st.label}
                    <small>{st.action}</small>
                  </span>
                </div>
                <div className="m29__transicao" data-ok={ok ? 'true' : undefined}>
                  <span aria-hidden="true">┼</span> {tr.label}
                  {i === STEPS.length - 1 ? ' → volta à etapa 0' : ''}
                </div>
              </li>
            );
          })}
        </ol>
        <div className="m29__estacao">
          <svg
            viewBox="0 0 200 170"
            role="img"
            aria-label={`Cilindro A ${s.a > A_STROKE - 1 ? 'avançado' : s.a < 1 ? 'recuado' : 'em movimento'}; furadeira ${s.b > B_STROKE - 1 ? 'embaixo' : s.b < 1 ? 'em cima' : 'em movimento'}; peça ${part ? (s.drilled ? 'furada' : 'sem furo') : 'ausente'}.`}
          >
            <rect x="10" y="150" width="180" height="10" className="m29__est-mesa" />
            {part && <rect x="80" y="125" width="50" height="25" className="m29__est-peca" />}
            {part && s.drilled && (
              <rect x="100" y="125" width="10" height="25" className="m29__est-furo" />
            )}
            <rect x="0" y="128" width="30" height="18" className="m29__est-cil" />
            <rect x={30 + s.a * 1.9} y="131" width={6} height="12" className="m29__est-garra" />
            <rect x="30" y="135" width={s.a * 1.9} height="4" className="m29__est-haste" />
            <rect x="85" y="10" width="40" height="34" className="m29__est-cil" />
            <rect x="99" y="44" width="12" height={s.b * 1.3} className="m29__est-haste" />
            <rect x="92" y={44 + s.b * 1.3} width="26" height="20" className="m29__est-motor" />
            <path
              d={`M105 ${64 + s.b * 1.3} l-3 10 l6 6 l-6 6 l3 8`}
              className="m29__est-broca"
              transform={`rotate(${(s.spin % 20) - 10} 105 ${64 + s.b * 1.3})`}
            />
          </svg>
          <div className="m29__ios">
            {(['I0', 'I1', 'I2', 'I3', 'I4', 'I5'] as const).map((t) => (
              <IoLed key={t} tag={t} name={SYMBOLS[t]!} on={!!plc.inputs[t]} />
            ))}
            {(['Q0', 'Q1', 'Q2'] as const).map((t) => (
              <IoLed key={t} tag={t} name={SYMBOLS[t]!} on={!!bits[t]} />
            ))}
          </div>
        </div>
      </div>
      <details className="m29__ladder">
        <summary>O mesmo GRAFCET em Ladder, rodando</summary>
        <LadderView
          program={PROGRAM}
          ctx={{ power: plc.power, state: plc.state, symbols: SYMBOLS }}
        />
      </details>
      {fault !== 'nenhum' && (
        <>
          <label className="lw__field">
            <span className="lw__legend">Em que etapa a estação fica presa?</span>
            <select
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value === '' ? '' : Number(e.target.value));
                setChecked(false);
              }}
            >
              <option value="">Escolha</option>
              {STEPS.map((st) => (
                <option key={st.id} value={st.id}>
                  Etapa {st.id}: {st.label}
                </option>
              ))}
            </select>
          </label>
          <div>
            <button
              type="button"
              className="lw__btn"
              disabled={guess === ''}
              onClick={() => setChecked(true)}
            >
              Conferir
            </button>
          </div>
          <div role="status">
            {checked &&
              (guess === stuckAt ? (
                <p className="lw__status lw__status--ok">
                  <strong>Isso.</strong> {FAULT_EXPLANATIONS[fault]}
                </p>
              ) : (
                <p className="lw__status lw__status--danger">
                  Ainda não. Coloque uma peça, aperte a partida e veja qual etapa fica acesa e qual
                  transição não fica verde.
                </p>
              ))}
          </div>
        </>
      )}
    </>
  );
}

export default function EstacaoGrafcet() {
  const titleId = useId();
  const [fault, setFault] = useState<StationFault>('nenhum');
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="GRAFCET e Ladder"
        title="A estação de furação, etapa por etapa"
        lead="Coloque uma peça e aperte a partida. A etapa ativa acende; a transição fica verde quando a condição dela é verdadeira."
      />
      <div className="lw__body">
        <Choices
          legend="Estação"
          value={fault}
          options={STATION_FAULTS.map((f) => ({ value: f.id, label: f.label }))}
          onChange={setFault}
        />
        {/* A new station (and PLC) for each choice. */}
        <Station key={fault} fault={fault} />
      </div>
    </section>
  );
}
