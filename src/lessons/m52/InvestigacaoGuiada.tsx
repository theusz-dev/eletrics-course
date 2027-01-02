/*
 * Lesson 52.8 (workshop): document the LOGGER-T4 board. Evidence in the
 * order of the module, the fields of the report, and the Markdown report the
 * student copies to the portfolio.
 */
import { useId, useState } from 'react';
import SerialTerminal, { type TermLine } from '../embarcados/SerialTerminal';
import {
  CAMPOS,
  CHIPS_LOGGER,
  MEDIDAS_J2,
  ONDA_LOGGER,
  PULSO_LOGGER_US,
  STRINGS_LOGGER,
  confere,
  logger,
  loggerNovo,
  relatorio,
  type EstadoLogger,
  type Respostas,
} from './investigacao';
import { BAUDS, decode } from './uart';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

export default function InvestigacaoGuiada() {
  const titleId = useId();
  const [r, setR] = useState<Respostas>({});
  const [baud, setBaud] = useState(115_200);
  const [estado, setEstado] = useState<EstadoLogger>(loggerNovo);
  const [copiado, setCopiado] = useState(false);
  const boot = decode(ONDA_LOGGER, baud);
  const certos = CAMPOS.filter((c) => confere(c, r[c.id])).length;
  const md = relatorio(r);

  function onLine(line: string): TermLine[] {
    if (baud !== 57_600) return [{ kind: 'err', text: '▒▒·▒ (velocidade errada: só lixo)' }];
    const s = logger(line, estado);
    setEstado(s.estado);
    return s.linhas;
  }

  const campo = (id: string) => {
    const c = CAMPOS.find((x) => x.id === id)!;
    const val = r[id];
    return (
      <label key={id} className="lw__field">
        <span>
          {c.rotulo}
          {c.unidade ? ` (${c.unidade})` : ''}
        </span>
        {c.tipo === 'escolha' ? (
          <select
            value={val ?? ''}
            onChange={(e) => setR((x) => ({ ...x, [id]: e.target.value }))}
            aria-label={c.rotulo}
          >
            <option value="">?</option>
            {c.opcoes!.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            inputMode="numeric"
            value={val ?? ''}
            onChange={(e) => setR((x) => ({ ...x, [id]: e.target.value }))}
            aria-label={c.rotulo}
          />
        )}
        {val && (
          <small className="lw__note" data-campo={id} data-ok={confere(c, val) ? 'sim' : 'nao'}>
            {confere(c, val) ? 'Confere com a evidência.' : c.dica}
          </small>
        )}
      </label>
    );
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Investigação: a placa LOGGER-T4
        </h3>
        <p className="lw__lead">
          Um registrador de temperatura do curso, sem esquema e sem código. Junte as evidências,
          preencha os campos e copie o relatório.
        </p>
      </div>
      <div className="lw__body">
        <div className="re__card">
          <h4>1. Chips</h4>
          <table className="emb__table">
            <tbody>
              {CHIPS_LOGGER.map((c) => (
                <tr key={c.ref}>
                  <td>{c.ref}</td>
                  <td>{c.encapsulamento}</td>
                  <td className="emb__mono">{c.marcacao}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="emb__tiles">{['mcu', 'flash'].map(campo)}</div>
        </div>

        <div className="re__card">
          <h4>2. Pads J2</h4>
          <div className="emb__scroll" tabIndex={0}>
            <table className="emb__table">
              <thead>
                <tr>
                  <th>Pad</th>
                  <th>Desligada</th>
                  <th>Ligada, no boot</th>
                </tr>
              </thead>
              <tbody>
                {MEDIDAS_J2.map((m) => (
                  <tr key={m.pad}>
                    <td>{m.pad}</td>
                    <td>{m.desligada}</td>
                    <td>{m.ligada}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Analisador lógico no pad de TX: menor pulso de{' '}
            <strong className="emb__mono">
              {PULSO_LOGGER_US.toLocaleString('pt-BR', {
                maximumFractionDigits: 2,
                minimumFractionDigits: 2,
              })}{' '}
              µs
            </strong>
            .
          </p>
          <div className="emb__tiles">{['tx', 'baud'].map(campo)}</div>
        </div>

        <div className="re__card">
          <h4>3. Boot e protocolo</h4>
          <label className="lw__field">
            <span className="lw__legend">Velocidade do terminal</span>
            <select value={baud} onChange={(e) => setBaud(Number(e.target.value))}>
              {BAUDS.map((b) => (
                <option key={b} value={b}>
                  {b.toLocaleString('pt-BR')} bit/s
                </option>
              ))}
            </select>
          </label>
          <pre className="re__decoded" data-boot aria-label="Mensagem de boot decodificada">
            {boot.texto || '(nada)'}
          </pre>
          <p className="lw__note">
            <strong>strings do binário:</strong> {STRINGS_LOGGER.map((s) => `"${s}"`).join(', ')}
          </p>
          <SerialTerminal
            label="Terminal serial do LOGGER-T4"
            resetKey={String(baud)}
            onLine={onLine}
            intro={[{ kind: 'sys', text: `Conectado a ${baud.toLocaleString('pt-BR')} bit/s.` }]}
            placeholder="Ex.: ID?"
          />
          <div className="emb__tiles">{['intervaloMin', 'intervaloMax', 'dumpMax'].map(campo)}</div>
        </div>

        <p
          className={`lw__status ${certos === CAMPOS.length ? 'lw__status--ok' : ''}`}
          data-campos-certos={certos}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {certos === CAMPOS.length
            ? 'Relatório completo e conferido. Copie para o README do seu repositório.'
            : `${certos} de ${CAMPOS.length} campos conferidos.`}
        </p>
        <pre
          className="emb__code re__report"
          tabIndex={0}
          aria-label="Relatório em Markdown"
          data-relatorio
        >
          <code>{md}</code>
        </pre>
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => {
            void navigator.clipboard?.writeText(md).then(() => setCopiado(true));
          }}
        >
          {copiado ? 'Copiado' : 'Copiar o relatório'}
        </button>
      </div>
    </section>
  );
}
