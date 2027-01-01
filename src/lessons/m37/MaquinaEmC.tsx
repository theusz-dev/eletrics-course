/*
 * Lesson 37.9: drive the gate central by events and see which row of the C
 * table runs, which action function is called and the new state.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import {
  CALL_LINE,
  INICIO,
  MAQUINA_C,
  TABELA,
  TABLE_FIRST_LINE,
  tratar,
  type Evento,
} from './maquina';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const EVENTOS: { id: Evento; label: string }[] = [
  { id: 'EV_COMANDO', label: 'Botão do controle' },
  { id: 'EV_FIM_ABERTO', label: 'Fim de curso: aberto' },
  { id: 'EV_FIM_FECHADO', label: 'Fim de curso: fechado' },
  { id: 'EV_PAUSA', label: 'Pausa terminou' },
  { id: 'EV_FOTOCELULA', label: 'Fotocélula cortada' },
];

export default function MaquinaEmC() {
  const titleId = useId();
  const [c, setC] = useState(INICIO);
  const [linha, setLinha] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);

  function ev(e: Evento) {
    const p = tratar(c, e);
    setLinha(p.linha);
    setLog((l) =>
      [
        p.linha < 0
          ? `${c.estado} + ${e}: ignorado`
          : `${c.estado} + ${e} → ${TABELA[p.linha]!.acao}() → ${p.central.estado}`,
        ...l,
      ].slice(0, 6),
    );
    setC(p.central);
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Máquina de estados em C</p>
        <h3 className="lw__title" id={titleId}>
          A central do portão, linha por linha
        </h3>
        <p className="lw__lead">
          Mande eventos para a central e veja qual linha da tabela é usada e qual função é chamada
          pelo ponteiro.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tiles">
          <p className="emb__tile emb__tile--ok">
            <span>Estado</span>
            <strong data-estado>{c.estado}</strong>
          </p>
          <p className="emb__tile">
            <span>Último movimento</span>
            <strong>{c.ultimo}</strong>
          </p>
        </div>
        <div className="emb__tabs" role="group" aria-label="Eventos">
          {EVENTOS.map((e) => (
            <button key={e.id} type="button" className="lw__btn" onClick={() => ev(e.id)}>
              {e.label}
            </button>
          ))}
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={!c.feixeLivre}
            onChange={(e) => setC((x) => ({ ...x, feixeLivre: !e.target.checked }))}
          />
          Tem um carro parado na frente da fotocélula
        </label>
        <CodeListing
          code={MAQUINA_C}
          label="Tabela de transições em C"
          on={linha !== null && linha >= 0 ? [TABLE_FIRST_LINE + linha, CALL_LINE] : []}
        />
        <ol
          className="emb__reg emb__mono"
          aria-live="polite"
          aria-label="Últimos eventos"
          style={{ fontSize: '0.8125rem' }}
          data-log
        >
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
