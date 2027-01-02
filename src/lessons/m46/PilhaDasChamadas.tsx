/*
 * Lesson 46.4: three nested calls on the simulator. Watch push, bl, the
 * local variable and pop grow and shrink the stack, with who wrote each word.
 */
import { useId, useState } from 'react';
import { STACK_PROGRAM, STACK_OPTIONS } from './programas';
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

const PROG = assemble(STACK_PROGRAM);
const TOP = 0x20000400;
const WORDS = 8;

export default function PilhaDasChamadas() {
  const titleId = useId();
  const [cpu, setCpu] = useState<Cpu>(() => createCpu(PROG, STACK_OPTIONS));
  const [last, setLast] = useState<StepInfo | null>(null);
  const [owners, setOwners] = useState<Record<number, string>>({});
  const doStep = () => {
    const c = cloneCpu(cpu);
    const s = step(c);
    if (s && s.writes.length) {
      const o = { ...owners };
      const txt = s.instr.text.replace(/@.*$/, '').trim();
      for (const w of s.writes) o[w.addr] = txt;
      setOwners(o);
    }
    setLast(s);
    setCpu(c);
  };
  const reset = () => {
    setCpu(createCpu(PROG, STACK_OPTIONS));
    setLast(null);
    setOwners({});
  };
  const current = PROG.instrs[cpu.pcIndex];
  const sp = cpu.r[13]!;
  const depth = (TOP - sp) / 4;
  const slots = Array.from({ length: WORDS }, (_, i) => TOP - 4 * (i + 1));
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Pilha</p>
        <h3 className="lw__title" id={titleId}>
          A pilha crescendo a cada chamada
        </h3>
        <p className="lw__lead">
          main chama quadrado_mais_um, que chama quadrado. A pilha começa em 0x20000400 e cresce
          para baixo. Execute passo a passo e veja quem escreve cada palavra.
        </p>
      </div>
      <div className="lw__body">
        <div className="m46__cols">
          <CodeListing
            code={STACK_PROGRAM}
            label="O programa"
            on={current && !cpu.halted ? [current.line] : []}
          />
          <div>
            <RegisterList
              regs={cpu.r}
              changed={last?.changed}
              show={[0, 4, 13, 14, 15]}
              label="Registradores"
            />
            <div className="emb__scroll" tabIndex={0} role="region" aria-label="A pilha">
              <table className="emb__table">
                <thead>
                  <tr>
                    <th scope="col">Endereço</th>
                    <th scope="col">Valor</th>
                    <th scope="col">Escrito por</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((a) => {
                    const inUse = a >= sp;
                    return (
                      <tr key={a} data-em-uso={inUse ? 'sim' : 'nao'}>
                        <th scope="row" className="emb__mono">
                          {hex32(a)}
                          {a === sp ? ' ← sp' : ''}
                        </th>
                        <td className="emb__mono">{owners[a] ? hex32(readMem(cpu, a, 4)) : '—'}</td>
                        <td className={inUse ? '' : 'm46__muted'}>
                          {owners[a] ? `${owners[a]}${inUse ? '' : ' (já liberada)'}` : ''}
                        </td>
                      </tr>
                    );
                  })}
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
              <button type="button" className="lw__btn" onClick={reset}>
                Recomeçar
              </button>
            </div>
          </div>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Palavras na pilha</span>
            <strong data-profundidade={depth}>{depth}</strong>
          </p>
          <p className="emb__tile">
            <span>Resultado em r0</span>
            <strong data-r0={cpu.r[0]}>{cpu.r[0]}</strong>
          </p>
          <p className="emb__tile">
            <span>Estado</span>
            <strong>{cpu.halted ? 'main retornou' : 'rodando'}</strong>
          </p>
        </div>
        <p className="lw__note">
          O valor 0xFFFFFFFF guardado pelo primeiro push é o endereço de retorno de main, aqui um
          valor especial do simulador. Repare que quadrado, uma função folha, não toca na pilha: o
          retorno fica só no lr.
        </p>
      </div>
    </section>
  );
}
