/*
 * Lesson 35.10: build a two-input CMOS gate by choosing how the two
 * P-channel transistors (to the supply) and the two N-channel transistors
 * (to ground) are connected. The truth table flags shorts and floating
 * outputs.
 */
import { useId, useState } from 'react';
import {
  INPUTS,
  TARGETS,
  gateName,
  truthTable,
  type Gate,
  type Joint,
  type Output,
} from './redes-cmos';
import '../m00/widget.css';
import './m35.css';

const JOINTS: { id: Joint; label: string }[] = [
  { id: 'serie', label: 'Em série' },
  { id: 'paralelo', label: 'Em paralelo' },
];

const show = (o: Output) => (o === 'curto' ? 'curto!' : o === 'solta' ? 'solta' : String(o));

export default function RedeCmos() {
  const titleId = useId();
  const [target, setTarget] = useState<keyof typeof TARGETS>('NAND');
  const [gate, setGate] = useState<Gate>({ up: 'serie', down: 'serie' });
  const table = truthTable(gate);
  const name = gateName(gate);
  const done = name === target;

  const net = (key: keyof Gate, legend: string) => (
    <fieldset className="lw__group">
      <legend className="lw__legend">{legend}</legend>
      <div className="lw__choices">
        {JOINTS.map((j) => (
          <label key={j.id} className="lw__choice">
            <input
              type="radio"
              name={`${titleId}-${key}`}
              checked={gate[key] === j.id}
              onChange={() => setGate({ ...gate, [key]: j.id })}
            />
            {j.label}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Projeto de porta</p>
        <h3 className="lw__title" id={titleId}>
          Monte a porta com quatro transistores
        </h3>
        <p className="lw__lead">
          Os dois canais P ligam a saída aos 3,3 V e conduzem com 0 no gate; os dois canais N ligam
          a saída ao terra e conduzem com 1. Escolha como ligar cada par.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Porta a montar</legend>
          <div className="lw__choices">
            {(Object.keys(TARGETS) as (keyof typeof TARGETS)[]).map((t) => (
              <label key={t} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-alvo`}
                  checked={target === t}
                  onChange={() => setTarget(t)}
                />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls lw__controls--cols">
          {net('up', 'Os dois canais P (para os 3,3 V)')}
          {net('down', 'Os dois canais N (para o terra)')}
        </div>
        <table className="m35__tabela">
          <thead>
            <tr>
              <th scope="col">A</th>
              <th scope="col">B</th>
              <th scope="col">Saída</th>
              <th scope="col">{target} esperada</th>
            </tr>
          </thead>
          <tbody>
            {INPUTS.map(([a, b], i) => (
              <tr key={i}>
                <td>{a}</td>
                <td>{b}</td>
                <td data-saida={String(table[i])}>{show(table[i]!)}</td>
                <td>{TARGETS[target][i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div role="status" data-porta={name ?? 'invalida'}>
          {done ? (
            <p className="lw__status lw__status--ok">Isso: é uma porta {target} em CMOS.</p>
          ) : table.includes('curto') ? (
            <p className="lw__status lw__status--danger">
              Curto: em alguma combinação, as duas redes conduzem juntas e ligam os 3,3 V direto ao
              terra. No chip, isso esquenta e gasta energia à toa.
            </p>
          ) : table.includes('solta') ? (
            <p className="lw__status lw__status--danger">
              Saída solta: em alguma combinação, nenhuma rede conduz e a saída fica flutuando.
            </p>
          ) : (
            <p className="lw__status lw__status--warn">
              Funciona sem curto, mas é uma porta {name}, não {target}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
