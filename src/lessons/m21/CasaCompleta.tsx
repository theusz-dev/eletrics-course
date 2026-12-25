/*
 * Lesson 21.9: choose how the house is built and run the failure tests.
 * Logic in oficina.ts. `<CasaCompleta client:visible />`.
 */
import { useId, useState } from 'react';
import Palco from '../../scenes/Palco';
import { PROJETO_INICIAL, TESTES, type Projeto } from './oficina';
import '../m00/widget.css';
import './m21.css';

const ESCOLHAS: [keyof Projeto, string][] = [
  ['centralLocal', 'Automações numa central dentro de casa'],
  ['interruptores', 'Interruptores da parede ligados direto aos relés'],
  ['nobreak', 'Nobreak no roteador e na central'],
  ['saidaMecanica', 'Porta com saída mecânica (maçaneta)'],
  ['brokerProtegido', 'Broker com senha e sem porta aberta para a internet'],
];

export default function CasaCompleta() {
  const id = useId();
  const [projeto, setProjeto] = useState<Projeto>(PROJETO_INICIAL);
  const passou = TESTES.filter((t) => t.passa(projeto)).length;

  return (
    <section className="lw m21 breakout" data-passou={passou} aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Monte e teste a casa
        </h3>
        <p className="lw__lead">Faça suas escolhas até a casa passar nos cinco testes.</p>
      </header>
      <div className="lw__body">
        <Palco
          part="scene-smart-room"
          label="Sala da casa em teste, com roteador e central"
          height={280}
          props={{
            lamp: passou / TESTES.length,
            day: 0.05,
            person: 0.6,
            sensor: true,
            network: true,
          }}
        />
        <div className="lw__controls">
          {ESCOLHAS.map(([chave, rotulo]) => (
            <label key={chave} className="lw__check">
              <input
                type="checkbox"
                checked={projeto[chave]}
                onChange={(e) => setProjeto((p) => ({ ...p, [chave]: e.target.checked }))}
              />
              <span>{rotulo}</span>
            </label>
          ))}
        </div>
        <p className="lw__value-label" role="status">
          {passou} de {TESTES.length} testes aprovados
        </p>
        <ul className="m21__list">
          {TESTES.map((t) => {
            const ok = t.passa(projeto);
            return (
              <li key={t.id} className={`m21__item${ok ? '' : ' is-bad'}`}>
                <span>
                  <span className="m21__mark">{ok ? 'Passou' : 'Falhou'}:</span> {t.descricao}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
