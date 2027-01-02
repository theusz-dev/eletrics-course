/*
 * Lesson 51.6: the update gate. Send images to the lock (new, old, changed,
 * signed with the test key) with the signature check and the anti-rollback
 * counter on or off, and watch the installed version and the counter.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  APARELHO,
  ATUALIZAR_C,
  OFERTAS,
  instalar,
  type Aparelho,
  type Decisao,
  type Oferta,
} from './atualizacao';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

export default function AtualizacaoAssinada() {
  const titleId = useId();
  const [ap, setAp] = useState<Aparelho>(APARELHO);
  const [assinatura, setAssinatura] = useState(true);
  const [antiRollback, setAntiRollback] = useState(false);
  const [ultima, setUltima] = useState<{ o: Oferta; d: Decisao } | null>(null);

  function enviar(o: Oferta) {
    const d = instalar(ap, o, { assinatura, antiRollback });
    setAp(d.depois);
    setUltima({ o, d });
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Atualização</p>
        <h3 className="lw__title" id={titleId}>
          O portão da atualização
        </h3>
        <p className="lw__lead">
          A fechadura recebe arquivos de atualização. Cada um tem versão, contador de segurança e
          assinatura. Decida o que o bootloader confere.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Versão instalada</span>
            <strong data-versao>{ap.versao}</strong>
          </p>
          <p className="emb__tile">
            <span>Contador gravado (OTP)</span>
            <strong data-contador>{ap.contador}</strong>
          </p>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={assinatura}
              onChange={(e) => setAssinatura(e.target.checked)}
            />
            Conferir a assinatura
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={antiRollback}
              onChange={(e) => setAntiRollback(e.target.checked)}
            />
            Conferir o contador (anti-rollback)
          </label>
        </div>
        <ul className="m51__list">
          {OFERTAS.map((o) => (
            <li key={o.id} className="m51__item">
              <div className="m51__item-head">
                <span className="m51__item-title">
                  Versão {o.versao}
                  {o.adulterada ? ' (alterada)' : ''}
                </span>
                <span className="m51__meta">
                  contador {o.contador} · chave de {o.chave === 'producao' ? 'produção' : 'teste'}
                </span>
              </div>
              <p className="m51__meta">{o.nota}</p>
              <div className="emb__tabs">
                <button type="button" className="lw__btn" onClick={() => enviar(o)}>
                  Enviar {o.versao}
                  {o.adulterada ? ' alterada' : o.chave === 'teste' ? ' de teste' : ''}
                </button>
              </div>
            </li>
          ))}
        </ul>
        {ultima && (
          <p
            className={`lw__status ${ultima.d.perigo ? 'lw__status--danger' : ultima.d.aceita ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-decisao={ultima.d.motivo}
            data-perigo={ultima.d.perigo ? 'sim' : 'nao'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <strong>
              {ultima.o.versao}
              {ultima.o.adulterada ? ' alterada' : ''}: {ultima.d.aceita ? 'aceita' : 'recusada'}.
            </strong>
            &nbsp;{ultima.d.texto}
          </p>
        )}
        <div className="emb__tabs">
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setAp(APARELHO);
              setUltima(null);
            }}
          >
            Voltar a fechadura para a 1.4.0
          </button>
        </div>
        <CodeListing code={ATUALIZAR_C} label="Cabeçalho e conferência da imagem, em C" />
      </div>
    </section>
  );
}
