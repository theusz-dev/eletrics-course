/*
 * Lesson 47.3: compile hello.c with three toolchains and run it on three
 * machines. The terminal answers file, readelf and ./hello.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import SerialTerminal from '../embarcados/SerialTerminal';
import {
  comando,
  COMPILADORES,
  EXPLICA,
  executar,
  MAQUINAS,
  type Compilador,
  type Maquina,
} from './elf';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

const HELLO = `#include <stdio.h>

int main(void)
{
    puts("Ola da placa!");
    return 0;
}`;

export default function DoisAlvos() {
  const titleId = useId();
  const [c, setC] = useState<Compilador>('gcc');
  const [estatico, setEstatico] = useState(false);
  const [m, setM] = useState<Maquina>('placa-debian');
  const ex = executar(c, estatico, m);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Compilação cruzada</p>
        <h3 className="lw__title" id={titleId}>
          O mesmo programa, três compiladores, três máquinas
        </h3>
        <p className="lw__lead">
          Escolha com que compilador o hello.c foi gerado e onde você vai rodar. No terminal, use
          file hello, readelf -h hello, readelf -d hello e ./hello.
        </p>
      </div>
      <div className="lw__body">
        <CodeListing code={HELLO} label="hello.c" />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Compilado com</span>
            <select value={c} onChange={(e) => setC(e.target.value as Compilador)}>
              {COMPILADORES.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Rodar em</span>
            <select value={m} onChange={(e) => setM(e.target.value as Maquina)}>
              {MAQUINAS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={estatico}
            onChange={(e) => setEstatico(e.target.checked)}
          />
          Ligar tudo no binário (-static)
        </label>
        <p className="emb__mono emb__scroll" style={{ fontSize: '0.8125rem' }}>
          $ {c} {estatico ? '-static ' : ''}-O2 -Wall hello.c -o hello
        </p>
        <SerialTerminal
          label={`Terminal: ${MAQUINAS.find((x) => x.id === m)!.nome}`}
          resetKey={`${c}-${estatico}-${m}`}
          onLine={(line) => comando(line, c, estatico, m)}
          intro={[
            {
              kind: 'sys',
              text: `(hello copiado para ${MAQUINAS.find((x) => x.id === m)!.nome}. Digite ajuda.)`,
            },
          ]}
          placeholder="Ex.: file hello"
        />
        <p
          className={`lw__status ${ex === 'roda' ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-execucao={ex}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {EXPLICA[ex]}
        </p>
      </div>
    </section>
  );
}
