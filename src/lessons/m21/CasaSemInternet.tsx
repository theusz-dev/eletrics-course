/*
 * Lesson 21.1: cut the internet, the power or the hub and see what the house
 * can still do, beside the living room in 3D. Logic in casa.ts.
 * `<CasaSemInternet client:visible />`.
 */
import { useId, useState } from 'react';
import Palco from '../../scenes/Palco';
import { CASA_NORMAL, FUNCOES, testar, type Casa, type Funcao } from './casa';
import '../m00/widget.css';
import './m21.css';

const CHAVES: [keyof Casa, string][] = [
  ['internet', 'Internet funcionando'],
  ['energia', 'Energia da rua'],
  ['central', 'Central de automação ligada'],
  ['nobreak', 'Nobreak no roteador e na central'],
];

export default function CasaSemInternet() {
  const id = useId();
  const [casa, setCasa] = useState<Casa>(CASA_NORMAL);
  const roteador = casa.energia || casa.nobreak;
  const funcoes = Object.keys(FUNCOES) as Funcao[];
  const quantas = funcoes.filter((f) => testar(casa, f).ok).length;

  return (
    <section className="lw m21 breakout" data-funcoes={quantas} aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Derrube a internet
        </h3>
        <p className="lw__lead">Desligue uma coisa de cada vez e veja o que a casa ainda faz.</p>
      </header>
      <div className="lw__body">
        <Palco
          part="scene-smart-room"
          label="Sala de uma casa inteligente, com roteador, central e celular"
          height={300}
          props={{
            lamp: casa.energia ? 1 : 0,
            day: 0.05,
            person: 0.4,
            sensor: true,
            detecting: casa.energia,
            network: true,
            power: roteador,
            hop: casa.internet ? '' : 'roteador>internet',
            broken: !casa.internet,
          }}
        />
        <div className="lw__controls lw__controls--cols">
          {CHAVES.map(([chave, rotulo]) => (
            <label key={chave} className="lw__check">
              <input
                type="checkbox"
                checked={casa[chave]}
                onChange={(e) => setCasa((c) => ({ ...c, [chave]: e.target.checked }))}
              />
              <span>{rotulo}</span>
            </label>
          ))}
        </div>
        <p className="lw__value-label" role="status">
          {quantas} de {funcoes.length} funções disponíveis
        </p>
        <ul className="m21__list">
          {funcoes.map((f) => {
            const r = testar(casa, f);
            return (
              <li key={f} className={`m21__item${r.ok ? '' : ' is-bad'}`} data-funcao={f}>
                <span>
                  <span className="m21__mark">{r.ok ? 'Funciona' : 'Não funciona'}:</span>{' '}
                  {FUNCOES[f]}
                </span>
                <span className="lw__note">{r.motivo}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
