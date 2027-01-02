/*
 * Lesson 48.4: five mistakes. The C line compiles and misbehaves on the
 * board; the typed C++ line does not compile.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { CASOS } from './registradores';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

type Lado = 'c' | 'cpp';

export default function RegistradorTipado() {
  const titleId = useId();
  const [id, setId] = useState(CASOS[0]!.id);
  const [lado, setLado] = useState<Lado | null>(null);
  const c = CASOS.find((x) => x.id === id)!;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Tipos fortes</p>
        <h3 className="lw__title" id={titleId}>
          Erros pegos antes de gravar
        </h3>
        <p className="lw__lead">
          Cinco enganos reais. Compile cada um em C e em C++ com a camada de registradores da aula e
          veja quem deixa o erro chegar à placa.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Engano</span>
          <select
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              setLado(null);
            }}
          >
            {CASOS.map((x, i) => (
              <option key={x.id} value={x.id}>
                {i + 1}. {x.titulo}
              </option>
            ))}
          </select>
        </label>
        <p className="lw__note">
          <strong>A intenção:</strong> {c.intencao}.
        </p>
        <div className="emb__lang">
          <p className="emb__lang-tag" aria-hidden="true">
            C
          </p>
          <CodeListing code={c.c} label="Linha em C" bad={lado === 'c' ? [1] : []} />
        </div>
        <div className="emb__lang">
          <p className="emb__lang-tag" aria-hidden="true">
            C++
          </p>
          <CodeListing code={c.cpp} label="Linha em C++" bad={lado === 'cpp' ? [1] : []} />
        </div>
        <div className="lw__controls lw__controls--cols">
          <button type="button" className="lw__btn" onClick={() => setLado('c')}>
            Compilar em C e gravar
          </button>
          <button type="button" className="lw__btn lw__btn--primary" onClick={() => setLado('cpp')}>
            Compilar em C++
          </button>
        </div>
        {lado === 'c' && (
          <p className="lw__status lw__status--danger" aria-live="polite" data-compilou="sim">
            <span className="lw__status-dot" aria-hidden="true" />0 erros, 0 avisos. Na placa:{' '}
            {c.naPlaca}
          </p>
        )}
        {lado === 'cpp' && (
          <>
            <p className="lw__status lw__status--ok" aria-live="polite" data-compilou="nao">
              <span className="lw__status-dot" aria-hidden="true" />
              Não compila. O erro ficou na sua mesa, não na placa do cliente.
            </p>
            <p className="emb__mono emb__scroll" style={{ fontSize: '0.8125rem' }} data-erro>
              {c.erro}
            </p>
            <p className="lw__note">{c.porque}</p>
          </>
        )}
      </div>
    </section>
  );
}
