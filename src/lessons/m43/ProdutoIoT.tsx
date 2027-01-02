/*
 * Lesson 43.1: an IoT product as a chain of blocks. Take blocks down and
 * flip design choices to see which functions keep working.
 */
import { useId, useState } from 'react';
import { BLOCKS, evaluate, type Block, type Design, type Outcome } from './arquitetura';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const LABEL: Record<Outcome, string> = {
  ok: 'Funciona',
  atrasa: 'Atrasa, mas chega',
  perde: 'Perde dados',
  para: 'Para',
};
const TAG: Record<Outcome, string> = {
  ok: 'm43__tag--ok',
  atrasa: 'm43__tag--warn',
  perde: 'm43__tag--danger',
  para: 'm43__tag--danger',
};

export default function ProdutoIoT() {
  const titleId = useId();
  const [down, setDown] = useState<ReadonlySet<Block>>(new Set());
  const [d, setD] = useState<Design>({
    localBuffer: false,
    localControl: false,
    persistentSessions: false,
  });
  const res = evaluate(down, d);
  const toggle = (b: Block) =>
    setDown((s) => {
      const n = new Set(s);
      if (n.has(b)) n.delete(b);
      else n.add(b);
      return n;
    });
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Arquitetura</p>
        <h3 className="lw__title" id={titleId}>
          Um termostato conectado, elo por elo
        </h3>
        <p className="lw__lead">
          Derrube um ou mais elos e veja o que o produto ainda faz. Depois mude as decisões de
          projeto e veja o que elas salvam.
        </p>
      </div>
      <div className="lw__body">
        <div className="m43__chain" aria-label="Elos do produto" role="group">
          <p className="m43__block">
            <strong>Termostato</strong>
            <span className="m43__muted">sensor, relé e firmware</span>
          </p>
          {BLOCKS.map((b) => (
            <p key={b.id} className={`m43__block ${down.has(b.id) ? 'm43__block--down' : ''}`}>
              <strong>{b.name}</strong>
              <span className="m43__muted">{down.has(b.id) ? 'fora do ar' : 'funcionando'}</span>
            </p>
          ))}
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">O que falha</legend>
          {BLOCKS.map((b) => (
            <label key={b.id} className="lw__check">
              <input type="checkbox" checked={down.has(b.id)} onChange={() => toggle(b.id)} />
              {b.failure}
            </label>
          ))}
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Decisões de projeto</legend>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={d.localBuffer}
              onChange={(e) => setD({ ...d, localBuffer: e.target.checked })}
            />
            O termostato guarda as medidas na flash enquanto não consegue enviar
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={d.localControl}
              onChange={(e) => setD({ ...d, localControl: e.target.checked })}
            />
            A decisão de ligar o aquecedor roda no próprio termostato
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={d.persistentSessions}
              onChange={(e) => setD({ ...d, persistentSessions: e.target.checked })}
            />
            O broker guarda mensagens para quem estiver desconectado (sessões persistentes)
          </label>
        </fieldset>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="O que o produto faz">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Função</th>
                <th scope="col">Resultado</th>
                <th scope="col">Por quê</th>
              </tr>
            </thead>
            <tbody>
              {res.map((f) => (
                <tr key={f.id} data-funcao={f.id} data-saida={f.outcome}>
                  <th scope="row">{f.name}</th>
                  <td>
                    <span className={`m43__tag ${TAG[f.outcome]}`}>{LABEL[f.outcome]}</span>
                  </td>
                  <td>{f.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lw__note">
          Um produto bem projetado continua fazendo a função principal sem a nuvem, e não perde
          dados quando um elo cai: só atrasa.
        </p>
      </div>
    </section>
  );
}
