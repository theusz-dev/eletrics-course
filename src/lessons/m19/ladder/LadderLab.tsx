/*
 * Lesson 19.9: write Ladder, run it on a simulated machine and have guided
 * challenges checked. Each challenge keeps its program in this browser.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import { CHALLENGES, challenge, check, type Challenge, type CheckResult } from './challenges';
import { parseProgram } from './edit';
import { LadderEditor } from './LadderEditor';
import { MachinePanel } from './MachinePanel';
import { MACHINES, machineWorld } from './machines';
import type { Program } from './program';
import { usePlc } from './usePlc';
import '../../m00/widget.css';

const key = (id: string) => `ladder:m19:${id}`;

function load(id: string): Program | null {
  try {
    return parseProgram(window.localStorage.getItem(key(id)));
  } catch {
    return null;
  }
}

function save(id: string, program: Program) {
  try {
    window.localStorage.setItem(key(id), JSON.stringify(program));
  } catch {
    // Private mode or full storage: the program lives only while the page does.
  }
}

function Bench({ current }: { current: Challenge }) {
  const [program, setProgram] = useState<Program>(current.start);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [hint, setHint] = useState(false);
  const def = MACHINES[current.machine];
  const world = useMemo(() => machineWorld(def), [def]);
  const plc = usePlc(program, world);

  useEffect(() => {
    const saved = load(current.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage exists only in the browser
    if (saved) setProgram(saved);
  }, [current.id]);

  const change = (next: Program) => {
    setProgram(next);
    setResult(null);
    save(current.id, next);
  };

  const replace = (next: Program) => {
    change(next);
    setVersion((v) => v + 1);
    plc.restart();
  };

  return (
    <div className="lw__body">
      <div className="lad-goal">
        <p>{current.goal}</p>
        <div className="lad-panel__buttons">
          <button
            type="button"
            className="lw__btn"
            aria-expanded={hint}
            onClick={() => setHint((h) => !h)}
          >
            {hint ? 'Esconder a dica' : 'Ver a dica'}
          </button>
          <button type="button" className="lw__btn" onClick={() => replace(current.start())}>
            Recomeçar
          </button>
          {current.script && (
            <button type="button" className="lw__btn" onClick={() => replace(current.solution())}>
              Ver uma solução
            </button>
          )}
        </div>
        {hint && <p className="lw__note">{current.hint}</p>}
      </div>

      <div className="lad-workbench">
        <div className="lad-workbench__program">
          <LadderEditor
            key={version}
            program={program}
            onChange={change}
            power={plc.power}
            state={plc.state}
            symbols={current.symbols}
          />
          {current.script && (
            <div className="lad-check">
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                onClick={() =>
                  setResult(check(program, current.script!, 'Desafio cumprido. Muito bem!'))
                }
              >
                Verificar o desafio
              </button>
              <div role="status">
                {result && (
                  <div className={`lw__status lw__status--${result.ok ? 'ok' : 'danger'}`}>
                    <span className="lw__status-dot" aria-hidden="true" />
                    <span>
                      {result.ok ? '' : 'Ainda não. '}
                      {result.message}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <MachinePanel def={def} plc={plc} />
      </div>
    </div>
  );
}

export default function LadderLab() {
  const id = useId();
  const [chosen, setChosen] = useState(CHALLENGES[0]!.id);
  return (
    <section className="lw lad breakout" aria-labelledby={`${id}-titulo`} data-widget="ladder-lab">
      <header className="lw__head">
        <p className="lw__kicker">Editor Ladder</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Programe o CLP e veja a máquina obedecer
        </h3>
        <label className="lw__field lad-pick">
          <span>Desafio</span>
          <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
            {CHALLENGES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      </header>
      <Bench key={chosen} current={challenge(chosen)} />
    </section>
  );
}
