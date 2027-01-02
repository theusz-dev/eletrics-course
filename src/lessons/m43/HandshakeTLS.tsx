/*
 * Lesson 43.6: a TLS 1.3 handshake step by step, in six scenarios, with the
 * server check on or off and with or without mutual TLS.
 */
import { useId, useState } from 'react';
import { TLS_SCENARIOS, handshake, type TlsScenario, type StepStatus } from './tls';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const STATUS: Record<StepStatus, string> = {
  ok: 'ok',
  falha: 'falhou',
  pulado: 'pulado',
  'nao-chegou': 'não chegou aqui',
};

/** Checks the device makes on its own; everything else crosses the network. */
const LOCAL = new Set(['cadeia', 'validade', 'nome']);

export default function HandshakeTLS() {
  const titleId = useId();
  const [sc, setSc] = useState<TlsScenario>('ok');
  const [verify, setVerify] = useState(true);
  const [mutual, setMutual] = useState(false);
  const r = handshake(sc, verify, mutual || sc === 'sem-cert-cliente');
  const info = TLS_SCENARIOS.find((s) => s.id === sc)!;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">TLS</p>
        <h3 className="lw__title" id={titleId}>
          O aperto de mão, passo a passo
        </h3>
        <p className="lw__lead">
          O dispositivo se conecta ao broker em mqtt.exemplo.com.br, porta 8883. Escolha o que está
          acontecendo e veja em que passo a conexão para.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Cenário">
          {TLS_SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              className="lw__btn"
              aria-pressed={sc === s.id}
              onClick={() => setSc(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="m43__muted">{info.story}</p>
        <label className="lw__check">
          <input type="checkbox" checked={verify} onChange={(e) => setVerify(e.target.checked)} />O
          dispositivo verifica o certificado do servidor
        </label>
        <label className="lw__check">
          <input type="checkbox" checked={mutual} onChange={(e) => setMutual(e.target.checked)} />O
          broker exige TLS mútuo (certificado também no dispositivo)
        </label>
        <div className="m43__seq">
          <p className="m43__seq-ponta" aria-hidden="true">
            <span>Dispositivo</span>
            <span>Servidor</span>
          </p>
          <ol className="m43__steps m43__steps--seq">
            {r.steps.map((s) => (
              <li
                key={s.id}
                data-passo={s.id}
                data-status={s.status}
                data-sentido={LOCAL.has(s.id) ? 'local' : s.who === 'dispositivo' ? 'ida' : 'volta'}
              >
                <strong>
                  {s.who === 'dispositivo' ? 'Dispositivo' : 'Servidor'}: {s.title} ·{' '}
                  {STATUS[s.status]}
                </strong>
                <span>{s.error ?? s.detail}</span>
              </li>
            ))}
          </ol>
        </div>
        <p
          className={`lw__status ${r.compromised ? 'lw__status--danger' : r.connected ? 'lw__status--ok' : 'lw__status--warn'}`}
          data-conectado={r.connected ? 'sim' : 'nao'}
          data-comprometido={r.compromised ? 'sim' : 'nao'}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <span>
            {r.compromised
              ? 'Conectado, mas ao servidor falso. Ele lê tudo que o dispositivo manda e pode mandar comandos. É o que acontece quando a verificação é desligada para “fazer funcionar”.'
              : r.connected
                ? 'Canal cifrado com o servidor verdadeiro.'
                : 'Conexão recusada. É o comportamento certo: o erro vai para o log, e o dispositivo tenta de novo mais tarde.'}
          </span>
        </p>
      </div>
    </section>
  );
}
