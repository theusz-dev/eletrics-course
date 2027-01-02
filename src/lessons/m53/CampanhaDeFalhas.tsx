/*
 * Lesson 53.8: choose the safety mechanisms of the workshop heater, then run
 * a campaign of eight injected faults and see how each one ends.
 */
import { useId, useState } from 'react';
import { campanha, MECANISMOS, NENHUM, type Mecanismos, type Watchdog } from './falhas';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const NOME_FIM = {
  seguro: 'Estado seguro',
  limitador: 'Só o hardware salvou',
  perigo: 'Superaquecimento',
};
const TOM_FIM = { seguro: 'ok', limitador: 'warn', perigo: 'danger' };

export default function CampanhaDeFalhas() {
  const titleId = useId();
  const [m, setM] = useState<Mecanismos>(NENHUM);
  const [rodou, setRodou] = useState(false);
  const res = campanha(m);
  const seguros = res.filter((r) => r.resultado.fim === 'seguro').length;
  const set = <K extends keyof Mecanismos>(k: K, v: Mecanismos[K]) => {
    setRodou(false);
    setM((x) => ({ ...x, [k]: v }));
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Injeção de falhas</p>
        <h3 className="lw__title" id={titleId}>
          Oito falhas contra o seu aquecedor
        </h3>
        <p className="lw__lead">
          Escolha os mecanismos de segurança do projeto e rode a campanha. A meta: todas as falhas
          terminam em estado seguro pelo firmware, sem depender só do limitador.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Mecanismos de segurança</legend>
          <div className="lw__controls">
            {MECANISMOS.map((x) => (
              <label key={x.id} className="lw__check">
                <input
                  type="checkbox"
                  checked={m[x.id]}
                  onChange={(e) => set(x.id, e.target.checked)}
                />
                {x.nome} <small>({x.tipo})</small>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__field">
          <span className="lw__legend">Watchdog</span>
          <select value={m.watchdog} onChange={(e) => set('watchdog', e.target.value as Watchdog)}>
            <option value="nenhum">Nenhum</option>
            <option value="simples">Simples (só prazo máximo)</option>
            <option value="janela">De janela (prazo mínimo e máximo)</option>
          </select>
        </label>
        <button type="button" className="lw__btn lw__btn--primary" onClick={() => setRodou(true)}>
          Injetar as oito falhas
        </button>
        {rodou && (
          <div className="emb__reg" aria-live="polite">
            <p
              className={`lw__status ${seguros === res.length ? 'lw__status--ok' : 'lw__status--warn'}`}
              data-seguros={seguros}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {seguros} de {res.length} falhas terminaram em estado seguro pelo firmware.
              {seguros === res.length && ' Este é o projeto da oficina.'}
            </p>
            <ul className="emb__reg">
              {res.map(({ falha, resultado }) => (
                <li
                  key={falha.id}
                  className={`lw__status lw__status--${TOM_FIM[resultado.fim]}`}
                  data-falha={falha.id}
                  data-fim={resultado.fim}
                >
                  <span className="lw__status-dot" aria-hidden="true" />
                  <span>
                    <strong>
                      {falha.nome}: {NOME_FIM[resultado.fim]}.
                    </strong>{' '}
                    {falha.efeito} {resultado.texto}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
