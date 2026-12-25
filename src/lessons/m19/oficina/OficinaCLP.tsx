/*
 * Lesson 19.10: program the water tank or the conveyor, test it on the plant
 * and find the fault hidden in it.
 */
import { useId, useMemo, useState } from 'react';
import Viewer from '../../../three/core/Viewer';
import type { PartProps } from '../../../three/types';
import { formatNumber } from '../../m00/formato';
import { check, type CheckResult } from '../ladder/challenges';
import { LadderEditor } from '../ladder/LadderEditor';
import { InputControl, Led } from '../ladder/MachinePanel';
import type { Program } from '../ladder/program';
import { usePlc } from '../ladder/usePlc';
import {
  FAULTS,
  PROJECTS,
  boxesPassed,
  emptyProgram,
  initialPlant,
  measure,
  readPlant,
  stepPlant,
  type Conditions,
  type FaultId,
  type ProjectId,
} from './plant';
import '../../m00/widget.css';
import '../ladder/ladder.css';
import './oficina.css';

type Choice = FaultId | 'sorteado';

const bitmask = (bits: Record<string, boolean>, letter: string, count: number) =>
  Array.from({ length: count }, (_, i) => (bits[`${letter}${i}`] ? 2 ** i : 0)).reduce(
    (a, b) => a + b,
    0,
  );

const MEASUREMENTS = [
  { id: 'coil', label: 'Tensão em A1-A2' },
  { id: 'contactor', label: 'Olhar o contator' },
  { id: 'current', label: 'Corrente do motor' },
  { id: 'turning', label: 'Olhar o eixo' },
] as const;

type MeasurementId = (typeof MEASUREMENTS)[number]['id'];

function Plant({ id, poster }: { id: ProjectId; poster?: string }) {
  const project = PROJECTS[id];
  const uid = useId();
  const [program, setProgram] = useState<Program>(emptyProgram);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [choice, setChoice] = useState<Choice>('nenhum');
  const [drawn, setDrawn] = useState<FaultId>('nenhum');
  const [conditions, setConditions] = useState<Conditions>({
    cisternEmpty: false,
    consuming: true,
  });
  const [shown, setShown] = useState<ReadonlySet<MeasurementId>>(new Set());
  const [answer, setAnswer] = useState<FaultId | ''>('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const fault: FaultId = choice === 'sorteado' ? drawn : choice;

  const world = useMemo(
    () => ({
      initial: initialPlant,
      read: (active: ReadonlySet<string>, state: ReturnType<typeof initialPlant>) =>
        readPlant(id, state, fault, active, conditions),
      step: (state: ReturnType<typeof initialPlant>, q: Record<string, boolean>, dt: number) =>
        stepPlant(id, state, fault, q, conditions, dt),
    }),
    [id, fault, conditions],
  );
  const plc = usePlc(program, world);
  const bits = plc.state?.bits ?? {};
  const m = measure(id, plc.world, fault, bits);
  const level = Math.round(plc.world.level);
  const lamp = !!bits.Q1;

  const change = (next: Program) => {
    setProgram(next);
    setResult(null);
  };
  const load = (next: Program) => {
    change(next);
    setVersion((v) => v + 1);
    plc.restart();
  };

  const chooseFault = (next: Choice) => {
    setChoice(next);
    if (next === 'sorteado') {
      const options = project.faults.filter((f) => f !== 'nenhum');
      setDrawn(options[Math.floor(Math.random() * options.length)]!);
    }
    setShown(new Set());
    setAnswer('');
    setVerdict(null);
    plc.restart();
  };

  const value: Record<MeasurementId, string> = {
    coil: m.coil ? 'há tensão na bobina' : 'sem tensão',
    contactor: m.contactor ? 'atracado' : 'em repouso',
    current: `${formatNumber(m.current, 2)} A (normal: ${formatNumber(project.current, 2)} A)`,
    turning: m.turning ? 'girando' : 'parado',
  };

  // Rounded and kept by value, so the 3D view is not rebuilt on every scan.
  const sceneKey = JSON.stringify({
    process: id,
    level,
    contactor: m.contactor,
    turning: m.turning,
    angle: Math.round(plc.world.angle / 30) * 30,
    travel: Math.round(plc.world.travel / 10) * 10,
    inputs: bitmask(plc.inputs, 'I', 8),
    outputs: bitmask(bits, 'Q', 4),
    running: plc.running,
    lamp,
  });
  const scene = useMemo(() => JSON.parse(sceneKey) as PartProps, [sceneKey]);

  return (
    <div className="lw__body">
      <section className="ofi__step" aria-labelledby={`${uid}-1`}>
        <h4 id={`${uid}-1`}>1. O que a máquina deve fazer</h4>
        <p>{project.goal}</p>
        <div className="ofi__io">
          <table>
            <caption className="lw__sr">Lista de entradas e saídas: {project.title}</caption>
            <thead>
              <tr>
                <th scope="col">Endereço</th>
                <th scope="col">Ligado a</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(project.symbols).map(([tag, name]) => (
                <tr key={tag}>
                  <th scope="row">{tag}</th>
                  <td>{name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ofi__step" aria-labelledby={`${uid}-2`}>
        <h4 id={`${uid}-2`}>2. Programe</h4>
        <LadderEditor
          key={version}
          program={program}
          onChange={change}
          power={plc.power}
          state={plc.state}
          symbols={project.symbols}
        />
        <div className="lad-panel__buttons">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() =>
              setResult(check(program, project.script, 'O programa passou em todos os testes.'))
            }
          >
            Verificar o programa
          </button>
          <button type="button" className="lw__btn" onClick={() => load(project.solution())}>
            Carregar o programa pronto
          </button>
          <button type="button" className="lw__btn" onClick={() => load(emptyProgram())}>
            Limpar
          </button>
        </div>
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
      </section>

      <section className="ofi__step" aria-labelledby={`${uid}-3`}>
        <h4 id={`${uid}-3`}>3. Teste na máquina</h4>
        <div className="lad-machine__bar">
          <button
            type="button"
            role="switch"
            aria-checked={plc.running}
            className={plc.running ? 'lw__btn lw__btn--primary' : 'lw__btn'}
            onClick={() => plc.setRunning(!plc.running)}
          >
            CLP em {plc.running ? 'RUN' : 'STOP'}
          </button>
          <button type="button" className="lw__btn" onClick={plc.restart}>
            Zerar a máquina (rearma o térmico)
          </button>
        </div>
        {id === 'caixa' && (
          <div className="ofi__checks">
            <label className="lw__check">
              <input
                type="checkbox"
                checked={conditions.consuming}
                onChange={(e) => setConditions({ ...conditions, consuming: e.target.checked })}
              />
              Alguém está usando água
            </label>
            <label className="lw__check">
              <input
                type="checkbox"
                checked={conditions.cisternEmpty}
                onChange={(e) => setConditions({ ...conditions, cisternEmpty: e.target.checked })}
              />
              Cisterna vazia
            </label>
          </div>
        )}
        <div className="lad-inputs" role="group" aria-label="Entradas do CLP">
          {project.inputs.map((input) => (
            <InputControl key={input.tag} input={input} plc={plc} />
          ))}
        </div>
        <ul className="ofi__outputs" aria-label="Saídas do CLP">
          {project.outputs.map((o) => (
            <li key={o.tag}>
              <Led on={bits[o.tag]} tag={o.tag} />
              <span>{o.label}</span>
            </li>
          ))}
        </ul>
        <p className="lw__formula ofi__readout">
          {id === 'caixa'
            ? `Nível: ${level} %${level >= 100 ? ' (transbordando!)' : ''} · partidas da bomba: ${plc.world.starts}`
            : `Caixas que passaram: ${boxesPassed(plc.world.travel)} · contadas: ${plc.state?.counters.C0?.count ?? 0}`}
          {plc.world.tripped ? ' · térmico desarmado' : ''}
        </p>
        <Viewer
          part="scene-plc-plant"
          props={scene}
          height={340}
          label={`Cena 3D: ${project.title}`}
          poster={poster}
          controls={false}
        />
      </section>

      <section className="ofi__step" aria-labelledby={`${uid}-4`}>
        <h4 id={`${uid}-4`}>4. Ache o defeito</h4>
        <label className="lw__field ofi__pick">
          <span>Defeito na máquina</span>
          <select value={choice} onChange={(e) => chooseFault(e.target.value as Choice)}>
            <option value="nenhum">Sem defeito</option>
            <option value="sorteado">Sortear um defeito escondido</option>
            {project.faults
              .filter((f) => f !== 'nenhum')
              .map((f) => (
                <option key={f} value={f}>
                  Treinar: {FAULTS[f].label}
                </option>
              ))}
          </select>
        </label>
        <p className="lw__note">
          Com um programa que passou na verificação, rode a máquina, olhe os LEDs de entrada e de
          saída e siga o sinal até o motor.
        </p>
        <div className="lad-panel__buttons">
          {MEASUREMENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="lw__btn"
              aria-pressed={shown.has(item.id)}
              onClick={() => {
                const next = new Set(shown);
                if (!next.delete(item.id)) next.add(item.id);
                setShown(next);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        {shown.size > 0 && (
          <dl className="ofi__measures">
            {MEASUREMENTS.filter((item) => shown.has(item.id)).map((item) => (
              <div key={item.id}>
                <dt>{item.label}</dt>
                <dd>{value[item.id]}</dd>
              </div>
            ))}
          </dl>
        )}
        {choice === 'sorteado' && (
          <>
            <label className="lw__field ofi__pick">
              <span>Seu diagnóstico</span>
              <select
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value as FaultId);
                  setVerdict(null);
                }}
              >
                <option value="">Escolha…</option>
                {project.faults
                  .filter((f) => f !== 'nenhum')
                  .map((f) => (
                    <option key={f} value={f}>
                      {FAULTS[f].label}
                    </option>
                  ))}
              </select>
            </label>
            <div className="lad-panel__buttons">
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                disabled={!answer}
                onClick={() => setVerdict(answer === drawn)}
              >
                Conferir o diagnóstico
              </button>
              <button type="button" className="lw__btn" onClick={() => chooseFault('sorteado')}>
                Sortear outro
              </button>
            </div>
          </>
        )}
        <div role="status">
          {choice === 'sorteado' && verdict !== null && (
            <div className={`lw__status lw__status--${verdict ? 'ok' : 'danger'}`}>
              <span className="lw__status-dot" aria-hidden="true" />
              <span>
                {verdict
                  ? `Isso mesmo. ${FAULTS[drawn].explanation}`
                  : 'Não é esse. Meça mais um ponto e compare com a máquina sem defeito.'}
              </span>
            </div>
          )}
          {choice !== 'sorteado' && choice !== 'nenhum' && (
            <div className="lw__status lw__status--warn">
              <span className="lw__status-dot" aria-hidden="true" />
              <span>{FAULTS[choice].explanation}</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function OficinaCLP({ poster }: { poster?: string }) {
  const uid = useId();
  const [project, setProject] = useState<ProjectId>('caixa');
  return (
    <section
      className="lw lad ofi breakout"
      aria-labelledby={`${uid}-titulo`}
      data-widget="oficina-clp"
    >
      <header className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 id={`${uid}-titulo`} className="lw__title">
          Do diagrama ao teste, e do sintoma ao defeito
        </h3>
        <fieldset className="lw__group">
          <legend className="lw__sr">Máquina</legend>
          <div className="lw__choices">
            {(Object.keys(PROJECTS) as ProjectId[]).map((p) => (
              <label key={p} className="lw__choice">
                <input
                  type="radio"
                  name={`${uid}-maquina`}
                  checked={project === p}
                  onChange={() => setProject(p)}
                />
                {PROJECTS[p].title}
              </label>
            ))}
          </div>
        </fieldset>
      </header>
      <Plant key={project} id={project} poster={poster} />
    </section>
  );
}
