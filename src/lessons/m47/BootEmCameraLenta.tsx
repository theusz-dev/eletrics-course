/*
 * Lesson 47.2: the boot of a Linux board in slow motion. Advance one stage
 * at a time and watch the serial console; pick a fault to see where the boot
 * stops and what the console shows.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import { boot, ETAPAS, FALHAS, type Falha } from './boot';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

export default function BootEmCameraLenta({ poster }: { poster?: string }) {
  const titleId = useId();
  const [falha, setFalha] = useState<Falha>('nenhuma');
  const [n, setN] = useState(0);
  const r = boot(falha);
  const rodou = r.etapas.slice(0, n);
  const acabou = n >= r.etapas.length;
  const atual = ETAPAS[Math.min(n, ETAPAS.length) - 1];
  const linhas = rodou.flatMap((e) => e.console);

  const legenda = !n
    ? 'Placa desligada, com o adaptador serial nos três pinos do console.'
    : acabou
      ? r.parouEm
        ? 'O LED de atividade apagou: a placa parou de ler o cartão.'
        : 'Boot completo. O console espera o login.'
      : `${atual!.nome}: o LED verde pisca enquanto a placa lê o cartão.`;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Do boot ao shell</p>
        <h3 className="lw__title" id={titleId}>
          Boot em câmera lenta
        </h3>
        <p className="lw__lead">
          Avance uma etapa por vez e leia o que a placa escreve no console serial. Depois escolha um
          defeito e descubra em que etapa o boot para.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="linux-bench"
          props={{
            power: n > 0,
            activity: n > 0 && !acabou,
            traffic: n > 1 && !acabou,
            peripherals: false,
            console: true,
          }}
          label="A placa e o console serial"
          description={`Placa Linux com o cartão microSD e um adaptador USB-serial no console. ${legenda}`}
          poster={poster}
          caption={legenda}
        />
        <label className="lw__field">
          <span className="lw__legend">Defeito no cartão</span>
          <select
            value={falha}
            onChange={(e) => {
              setFalha(e.target.value as Falha);
              setN(0);
            }}
          >
            {FALHAS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        <ol className="m47__stages" aria-label="Etapas do boot">
          {ETAPAS.map((e, i) => {
            const estado =
              acabou && r.parouEm === e.id
                ? 'parou'
                : i < n - 1 || (acabou && i < r.etapas.length)
                  ? 'feito'
                  : i === n - 1
                    ? 'atual'
                    : 'futuro';
            return (
              <li key={e.id} data-estado={estado}>
                {e.nome}
              </li>
            );
          })}
        </ol>
        <div className="lw__controls">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={acabou}
            onClick={() => setN((x) => x + 1)}
          >
            {n === 0 ? 'Ligar a placa' : 'Próxima etapa'}
          </button>
          <button type="button" className="lw__btn" onClick={() => setN(0)}>
            Desligar
          </button>
        </div>
        <pre
          className="emb__term-log m47__console"
          aria-label="Console serial, 115.200 bit/s"
          aria-live="polite"
          data-console
        >
          {linhas.length ? linhas.join('\n') : '(placa desligada)'}
        </pre>
        {atual && (
          <div className="emb__tiles">
            <p className="emb__tile">
              <span>Quem roda</span>
              <strong data-etapa={atual.id}>{atual.nome}</strong>
            </p>
            <p className="emb__tile">
              <span>Onde mora</span>
              <strong style={{ fontFamily: 'inherit', fontSize: '0.9rem' }}>{atual.onde}</strong>
            </p>
            <p className="emb__tile">
              <span>Carrega</span>
              <strong style={{ fontFamily: 'inherit', fontSize: '0.9rem' }}>{atual.carrega}</strong>
            </p>
          </div>
        )}
        {atual && !acabou && <p className="lw__note">{atual.faz}</p>}
        {acabou && (
          <p
            className={`lw__status ${r.parouEm ? 'lw__status--danger' : 'lw__status--ok'}`}
            aria-live="polite"
            data-parou={r.parouEm ?? 'login'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            <strong>{r.sintoma}</strong> {r.explicacao}
          </p>
        )}
      </div>
    </section>
  );
}
