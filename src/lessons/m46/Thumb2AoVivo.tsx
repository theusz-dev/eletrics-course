/*
 * Lesson 46.2: edit and run Thumb-2 code on the simulator, one instruction at
 * a time, watching registers, flags and memory accesses.
 */
import { useId, useMemo, useState } from 'react';
import { EXAMPLES } from './programas';
import { assemble, createCpu, step, run, cloneCpu, hex32, type Cpu, type StepInfo } from './cpu';
import CodeListing from '../embarcados/CodeListing';
import { FlagList, RegisterList } from './Registradores';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

export default function Thumb2AoVivo() {
  const titleId = useId();
  const exId = useId();
  const edId = useId();
  const [exIdx, setExIdx] = useState(0);
  const [src, setSrc] = useState(EXAMPLES[0]!.src);
  const [editing, setEditing] = useState(false);
  const prog = useMemo(() => assemble(src), [src]);
  const opts = EXAMPLES[exIdx]!.options;
  const [cpu, setCpu] = useState<Cpu>(() => createCpu(prog, opts));
  const [last, setLast] = useState<StepInfo | null>(null);
  const reset = (p = prog) => {
    setCpu(createCpu(p, opts));
    setLast(null);
  };
  const pick = (i: number) => {
    setExIdx(i);
    const s = EXAMPLES[i]!.src;
    setSrc(s);
    const p = assemble(s);
    setCpu(createCpu(p, EXAMPLES[i]!.options));
    setLast(null);
  };
  const doStep = () => {
    const c = cloneCpu(cpu);
    setLast(step(c));
    setCpu(c);
  };
  const doRun = () => {
    const c = cloneCpu(cpu);
    const t = run(c, 2000);
    setLast(t.at(-1) ?? null);
    setCpu(c);
  };
  const current = cpu.prog.instrs[cpu.pcIndex];
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Thumb-2</p>
        <h3 className="lw__title" id={titleId}>
          Um processador para experimentar
        </h3>
        <p className="lw__lead">
          Escolha um exemplo e execute instrução por instrução. Depois edite o código e tente as
          suas variações: o simulador aceita um subconjunto do Thumb-2 e conta ciclos como um
          Cortex-M4.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field" htmlFor={exId}>
          <span className="lw__legend">Exemplo</span>
          <select id={exId} value={exIdx} onChange={(e) => pick(Number(e.target.value))}>
            {EXAMPLES.map((x, i) => (
              <option key={x.id} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <p className="m46__muted">{EXAMPLES[exIdx]!.explain}</p>
        <div className="m46__cols">
          <div>
            {editing ? (
              <label className="lw__field" htmlFor={edId}>
                <span className="lw__legend">Código em assembly</span>
                <textarea
                  id={edId}
                  className="m46__editor"
                  value={src}
                  spellCheck={false}
                  onChange={(e) => {
                    setSrc(e.target.value);
                    const p = assemble(e.target.value);
                    setCpu(createCpu(p, opts));
                    setLast(null);
                  }}
                />
              </label>
            ) : (
              <CodeListing
                code={src}
                label="Código em assembly"
                on={current && !cpu.halted ? [current.line] : []}
              />
            )}
            <button type="button" className="lw__btn" onClick={() => setEditing((e) => !e)}>
              {editing ? 'Voltar a executar' : 'Editar o código'}
            </button>
          </div>
          <div>
            <RegisterList regs={cpu.r} changed={last?.changed} label="Registradores" />
            <FlagList f={cpu.f} />
            <div className="lw__controls">
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                onClick={doStep}
                disabled={cpu.halted}
              >
                Executar uma instrução
              </button>
              <button type="button" className="lw__btn" onClick={doRun} disabled={cpu.halted}>
                Executar até o fim
              </button>
              <button type="button" className="lw__btn" onClick={() => reset()}>
                Recomeçar
              </button>
            </div>
          </div>
        </div>
        {prog.errors.length > 0 && (
          <p className="lw__status lw__status--danger" role="status">
            <span className="lw__status-dot" aria-hidden="true" />
            <span>{prog.errors.map((e) => `Linha ${e.line}: ${e.message}`).join('. ')}</span>
          </p>
        )}
        <p
          className="lw__status"
          aria-live="polite"
          data-estado={cpu.fault ? 'falha' : cpu.halted ? 'fim' : 'rodando'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {cpu.fault
              ? cpu.fault
              : last
                ? `${last.instr.text.replace(/@.*$/, '').trim()}: ${last.cycles} ${last.cycles === 1 ? 'ciclo' : 'ciclos'}${last.taken ? ', desvio tomado' : ''}${last.writes.length ? `, escreveu em ${hex32(last.writes[0]!.addr)}` : ''}${last.reads.length ? `, leu de ${hex32(last.reads[0]!.addr)}` : ''}.${last.note ? ` ${last.note}.` : ''}`
                : 'Pronto para começar.'}{' '}
            Total: {cpu.steps} instruções, {cpu.cycles} ciclos.
          </span>
        </p>
      </div>
    </section>
  );
}
