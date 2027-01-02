/*
 * Lesson 46.1: a small program in a three-stage pipeline. Step through it and
 * watch fetch, decode and execute overlap, and a taken branch throw away the
 * two instructions already fetched.
 */
import { useId, useState } from 'react';
import { PIPELINE_PROGRAM } from './programas';
import { runPipeline } from './pipeline';
import { assemble, createCpu, step, cloneCpu, type Cpu, type StepInfo } from './cpu';
import CodeListing from '../embarcados/CodeListing';
import { RegisterList } from './Registradores';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

const STAGE: Record<string, string> = {
  B: 'busca',
  D: 'decodifica',
  E: 'executa',
  x: 'descartada',
};
const PROG = assemble(PIPELINE_PROGRAM);

export default function ProcessadorPorDentro({ poster }: { poster?: string }) {
  const titleId = useId();
  const [cpu, setCpu] = useState<Cpu>(() => createCpu(PROG));
  const [last, setLast] = useState<StepInfo | null>(null);
  const pipe = runPipeline(PIPELINE_PROGRAM);
  const cols = Array.from({ length: pipe.total }, (_, i) => i);
  const current = PROG.instrs[cpu.pcIndex];
  const doStep = () => {
    const c = cloneCpu(cpu);
    const s = step(c);
    setCpu(c);
    setLast(s);
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Processador</p>
        <h3 className="lw__title" id={titleId}>
          Uma instrução de cada vez, três ao mesmo tempo
        </h3>
        <p className="lw__lead">
          Um laço que soma 3 + 2 + 1. Execute passo a passo e veja o contador de programa (pc)
          andar; depois veja, na tabela, as três etapas de cada instrução se sobrepondo.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="mcu-die"
          props={{ focus: 'nucleo', flow: 'busca' }}
          label="O núcleo busca as instruções na flash"
          description="Chip aberto: as instruções saem da flash, andam pelo barramento e chegam ao núcleo."
          poster={poster}
          caption="É aqui que o laço roda: as instruções saem da flash e chegam ao núcleo pelo barramento, uma atrás da outra."
        />
        <div className="m46__cols">
          <CodeListing
            code={PIPELINE_PROGRAM}
            label="O programa"
            on={current && !cpu.halted ? [current.line] : []}
          />
          <div>
            <RegisterList
              regs={cpu.r}
              changed={last?.changed}
              show={[0, 1, 15]}
              label="Registradores"
            />
            <p className="m46__muted" aria-live="polite">
              {cpu.halted
                ? `Fim: ${cpu.steps} instruções executadas em ${cpu.cycles} ciclos.`
                : last
                  ? `Executou "${last.instr.text.replace(/@.*$/, '').trim()}" em ${last.cycles} ${last.cycles === 1 ? 'ciclo' : 'ciclos'}${last.taken ? ', com desvio' : ''}.`
                  : 'O pc aponta para a primeira instrução.'}
            </p>
            <div className="lw__controls">
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                onClick={doStep}
                disabled={cpu.halted}
              >
                Executar uma instrução
              </button>
              <button
                type="button"
                className="lw__btn"
                onClick={() => {
                  setCpu(createCpu(PROG));
                  setLast(null);
                }}
              >
                Recomeçar
              </button>
            </div>
          </div>
        </div>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="O pipeline, ciclo a ciclo"
        >
          <table className="m46__pipe">
            <thead>
              <tr>
                <th scope="col">Instrução</th>
                {cols.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pipe.rows.map((r, i) => (
                <tr key={i} data-descartada={r.flushed ? 'sim' : 'nao'}>
                  <th scope="row">{r.label}</th>
                  {cols.map((c) => {
                    const st = r.cells[c];
                    return (
                      <td key={c} data-st={st} title={st ? STAGE[st] : undefined}>
                        {st ?? ''}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Instruções executadas</span>
            <strong>{pipe.steps}</strong>
          </p>
          <p className="emb__tile">
            <span>Ciclos</span>
            <strong data-ciclos={pipe.cycles}>{pipe.cycles}</strong>
          </p>
          <p className="emb__tile emb__tile--warn">
            <span>Instruções buscadas e jogadas fora</span>
            <strong data-descartadas={pipe.rows.filter((r) => r.flushed).length}>
              {pipe.rows.filter((r) => r.flushed).length}
            </strong>
          </p>
        </div>
        <p className="lw__note">
          B = busca, D = decodifica, E = executa, x = descartada. Com o pipeline cheio, sai uma
          instrução por ciclo. Cada desvio tomado esvazia o pipeline e custa dois ciclos a mais.
        </p>
      </div>
    </section>
  );
}
