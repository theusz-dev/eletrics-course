/*
 * Lesson 46.8: a startup routine in assembly, run line by line on the
 * simulator: copy .data from flash to RAM, zero .bss, call main.
 */
import { useId, useState } from 'react';
import { STARTUP_OPTIONS, STARTUP_PROGRAM, STARTUP_SYMBOLS } from './programas';
import {
  assemble,
  createCpu,
  step,
  cloneCpu,
  readMem,
  hex32,
  type Cpu,
  type StepInfo,
} from './cpu';
import CodeListing from '../embarcados/CodeListing';
import { RegisterList } from './Registradores';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

const PROG = assemble(STARTUP_PROGRAM);
const WORDS = [0, 1, 2, 3, 4, 5].map((i) => 0x20000000 + 4 * i);
const MAIN = PROG.labels.main!;

export default function StartupLinhaALinha() {
  const titleId = useId();
  const [cpu, setCpu] = useState<Cpu>(() => createCpu(PROG, STARTUP_OPTIONS));
  const [last, setLast] = useState<StepInfo | null>(null);
  const current = PROG.instrs[cpu.pcIndex];
  const inMain = !cpu.halted && current?.addr === MAIN;
  const doStep = () => {
    const c = cloneCpu(cpu);
    setLast(step(c));
    setCpu(c);
  };
  const toMain = () => {
    const c = cloneCpu(cpu);
    let s: StepInfo | null = null;
    while (!c.halted && c.prog.instrs[c.pcIndex]?.addr !== MAIN) s = step(c);
    setLast(s);
    setCpu(c);
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Startup</p>
        <h3 className="lw__title" id={titleId}>
          Do reset ao main, em assembly
        </h3>
        <p className="lw__lead">
          A RAM liga com lixo. A .data tem 3 variáveis com valor inicial (100, 0x12345678 e 1,0f), e
          a .bss tem 3 que precisam começar em zero.
        </p>
      </div>
      <div className="lw__body">
        <div className="m46__cols">
          <CodeListing
            code={STARTUP_PROGRAM}
            label="Rotina de reset"
            on={current && !cpu.halted ? [current.line] : []}
          />
          <div>
            <RegisterList
              regs={cpu.r}
              changed={last?.changed}
              show={[0, 1, 2, 3]}
              label="Registradores"
            />
            <div className="emb__scroll" tabIndex={0} role="region" aria-label="A RAM">
              <table className="emb__table">
                <thead>
                  <tr>
                    <th scope="col">Endereço</th>
                    <th scope="col">Seção</th>
                    <th scope="col">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {WORDS.map((a) => (
                    <tr key={a} data-endereco={hex32(a)} data-valor={readMem(cpu, a, 4)}>
                      <th scope="row" className="emb__mono">
                        {hex32(a)}
                      </th>
                      <td>{a < STARTUP_SYMBOLS._edata ? '.data' : '.bss'}</td>
                      <td className="emb__mono">{hex32(readMem(cpu, a, 4))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                onClick={toMain}
                disabled={cpu.halted || inMain}
              >
                Executar até o main
              </button>
              <button
                type="button"
                className="lw__btn"
                onClick={() => {
                  setCpu(createCpu(PROG, STARTUP_OPTIONS));
                  setLast(null);
                }}
              >
                Recomeçar
              </button>
            </div>
          </div>
        </div>
        <p className="lw__status" aria-live="polite" data-no-main={inMain ? 'sim' : 'nao'}>
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {inMain
              ? `Chegou ao main depois de ${cpu.steps} instruções e ${cpu.cycles} ciclos. A .data tem os valores da flash e a .bss está zerada.`
              : cpu.halted
                ? 'main voltou, e o processador ficou no laço final.'
                : `${cpu.steps} instruções até aqui.`}
          </span>
        </p>
      </div>
    </section>
  );
}
