/*
 * Lesson 50.4: a gateway polls four Modbus RTU servers and answers a SCADA
 * over Modbus TCP. Break a server (dead or slow), tune timeout and retries,
 * and see the polling cycle, the age of the data and what the SCADA gets.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import Palco from '../embarcados/Palco';
import { formatNumber } from '../m00/formato';
import {
  ESCRAVOS_PADRAO,
  REVISITA_A_CADA,
  hexBytes,
  perguntarGateway,
  varrer,
  type Config,
  type EstadoEscravo,
  type ModoGateway,
} from './varredura';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

const ESTADOS: { id: EstadoEscravo; label: string }[] = [
  { id: 'ok', label: 'Normal' },
  { id: 'desligado', label: 'Desligado' },
  { id: 'lento', label: 'Lento (80 ms)' },
];

const DESFECHO = {
  ok: 'ok',
  timeout: 'sem resposta',
  colisao: 'colisão',
  pulado: 'pulado',
} as const;

export default function GatewayModbus({ poster }: { poster?: string }) {
  const titleId = useId();
  const [estados, setEstados] = useState<EstadoEscravo[]>(['ok', 'ok', 'desligado', 'ok']);
  const [timeoutMs, setTimeoutMs] = useState(200);
  const [tentativas, setTentativas] = useState(2);
  const [pularOffline, setPular] = useState(false);
  const [unidade, setUnidade] = useState(3);
  const [modo, setModo] = useState<ModoGateway>('passagem');
  const [tcp, setTcp] = useState<ReturnType<typeof perguntarGateway> | null>(null);

  const cfg: Config = useMemo(
    () => ({
      baud: 19200,
      timeoutMs,
      tentativas,
      pularOffline,
      escravos: ESCRAVOS_PADRAO.map((e, i) => ({ ...e, estado: estados[i]! })),
    }),
    [estados, timeoutMs, tentativas, pularOffline],
  );
  const r = useMemo(() => varrer(cfg), [cfg]);
  const ciclo = r.ciclos[REVISITA_A_CADA + 1]!;
  // The scene polls one device after the other, in slow motion.
  const [vez, setVez] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setVez((v) => (v + 1) % 4), 1200);
    return () => window.clearInterval(id);
  }, []);
  const dur = ciclo.fim - ciclo.inicio;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Modbus mestre e TCP</p>
        <h3 className="lw__title" id={titleId}>
          O gateway e os aparelhos que não respondem
        </h3>
        <p className="lw__lead">
          O gateway é mestre de quatro aparelhos numa linha RS-485 a 19.200 bit/s e servidor Modbus
          TCP para o supervisório. Quebre um aparelho e ajuste o mestre.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="modbus-panel"
          props={{
            devices: estados
              .map((e) => (e === 'desligado' ? '0' : e === 'lento' ? '2' : '1'))
              .join(''),
            active: vez + 1,
          }}
          label="A linha do gateway"
          description="Painel com o mestre e os quatro aparelhos na mesma linha RS-485; o aparelho desligado fica com a tela e os LEDs apagados."
          poster={poster}
          caption="Varredura em câmera lenta: o LED BUS mostra quem está sendo perguntado. LED vermelho: aparelho lento. Tela apagada: aparelho desligado."
        />
        <div className="lw__controls lw__controls--cols">
          {ESCRAVOS_PADRAO.map((e, i) => (
            <label key={e.endereco} className="lw__field">
              <span className="lw__legend">
                {e.endereco} · {e.nome}
              </span>
              <select
                value={estados[i]}
                onChange={(ev) =>
                  setEstados((s) =>
                    s.map((x, j) => (j === i ? (ev.target.value as EstadoEscravo) : x)),
                  )
                }
              >
                {ESTADOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Tempo limite</span>
              <strong>{timeoutMs} ms</strong>
            </span>
            <input
              type="range"
              min={20}
              max={500}
              step={10}
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
            />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Repetições depois da falha</span>
            <select value={tentativas} onChange={(e) => setTentativas(Number(e.target.value))}>
              {[0, 1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={pularOffline}
              onChange={(e) => setPular(e.target.checked)}
            />
            Depois de 3 falhas seguidas, marcar sem comunicação e tentar só a cada {REVISITA_A_CADA}{' '}
            ciclos
          </label>
        </div>
        <div>
          <p className="lw__legend">Um ciclo de varredura típico ({formatNumber(dur, 0)} ms)</p>
          <div className="m50__linha" role="list" aria-label="Transações do ciclo">
            {ciclo.transacoes.map((t, i) => (
              <span
                key={i}
                role="listitem"
                className={`m50__t-${t.desfecho}`}
                style={{ flex: `${Math.max(t.fim - t.inicio, dur * 0.03)} 0 0` }}
                title={`Aparelho ${t.endereco}: ${DESFECHO[t.desfecho]}`}
                aria-label={`Aparelho ${t.endereco}${t.tentativa ? `, repetição ${t.tentativa}` : ''}: ${DESFECHO[t.desfecho]}, ${formatNumber(t.fim - t.inicio, 1)} ms`}
              >
                {t.endereco}
              </span>
            ))}
          </div>
          <p className="emb__legend">
            <span>
              <i className="m50__t-ok" /> respondeu
            </span>
            <span>
              <i className="m50__t-timeout" /> tempo esgotado
            </span>
            <span>
              <i className="m50__t-colisao" /> colisão com resposta atrasada
            </span>
            <span>
              <i className="m50__t-pulado" /> pulado
            </span>
          </p>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Ciclo médio</span>
            <strong data-ciclo-medio>{formatNumber(r.cicloMedio, 0)} ms</strong>
          </p>
          <p className="emb__tile">
            <span>Pior ciclo</span>
            <strong>{formatNumber(r.cicloMax, 0)} ms</strong>
          </p>
          <p className={`emb__tile ${r.colisoes ? 'emb__tile--danger' : ''}`}>
            <span>Colisões em 30 ciclos</span>
            <strong data-colisoes>{r.colisoes}</strong>
          </p>
        </div>
        <div className="emb__scroll" tabIndex={0} aria-label="Idade dos dados de cada aparelho">
          <table className="emb__table">
            <thead>
              <tr>
                <th>Aparelho</th>
                <th>Dado mais velho que o supervisório pode ver</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {cfg.escravos.map((e) => (
                <tr key={e.endereco}>
                  <td>
                    {e.endereco} · {e.nome}
                  </td>
                  <td className="emb__num">
                    {r.idadeMax[e.endereco] == null
                      ? '—'
                      : `${formatNumber(r.idadeMax[e.endereco]!, 0)} ms`}
                  </td>
                  <td>
                    {r.offline[e.endereco]
                      ? 'sem comunicação'
                      : r.idadeMax[e.endereco] == null
                        ? 'nunca lido'
                        : 'em dia'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">O supervisório pergunta pelo Modbus TCP</legend>
          <div className="lw__controls lw__controls--cols">
            <label className="lw__field">
              <span className="lw__legend">Unit ID</span>
              <select value={unidade} onChange={(e) => setUnidade(Number(e.target.value))}>
                {[1, 2, 3, 4, 9].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            <label className="lw__field">
              <span className="lw__legend">O gateway responde</span>
              <select value={modo} onChange={(e) => setModo(e.target.value as ModoGateway)}>
                <option value="passagem">Repassando a pergunta para a linha</option>
                <option value="cache">Da tabela da varredura</option>
              </select>
            </label>
          </div>
          <div className="emb__tabs">
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => setTcp(perguntarGateway(unidade, modo, cfg, r))}
            >
              Perguntar
            </button>
          </div>
          {tcp && (
            <div className="emb__tiles" aria-live="polite">
              <p className="emb__tile">
                <span>Pergunta (MBAP + PDU)</span>
                <strong>{hexBytes(tcp.pergunta)}</strong>
              </p>
              <p
                className={`emb__tile ${tcp.resposta[7]! & 0x80 ? 'emb__tile--warn' : 'emb__tile--ok'}`}
              >
                <span>Resposta</span>
                <strong data-tcp-resposta>{hexBytes(tcp.resposta)}</strong>
              </p>
              <p className="emb__tile">
                <span>O supervisório esperou</span>
                <strong data-tcp-espera>{formatNumber(tcp.esperaMs, 1)} ms</strong>
              </p>
              <p className="lw__note" style={{ gridColumn: '1 / -1' }}>
                {tcp.texto}
              </p>
            </div>
          )}
        </fieldset>
      </div>
    </section>
  );
}
