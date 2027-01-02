/*
 * Lesson 37.9: drive the gate central by events and see which row of the C
 * table runs, which action function is called and the new state.
 */
import { useEffect, useId, useState } from 'react';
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
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';

const EVENTOS: { id: Evento; label: string }[] = [
  { id: 'EV_COMANDO', label: 'Botão do controle' },
  { id: 'EV_FIM_ABERTO', label: 'Fim de curso: aberto' },
  { id: 'EV_FIM_FECHADO', label: 'Fim de curso: fechado' },
  { id: 'EV_PAUSA', label: 'Pausa terminou' },
  { id: 'EV_FOTOCELULA', label: 'Fotocélula cortada' },
];

/** How far the leaf goes by itself; the limit switch event finishes the travel. */
const DESTINO: Partial<Record<typeof INICIO.estado, number>> = {
  FECHADO: 0,
  ABRINDO: 0.9,
  ABERTO: 1,
  FECHANDO: 0.1,
};

/** Opening of the leaf (0 to 1), sliding toward the place its state sends it. */
function useFolha(estado: typeof INICIO.estado): number {
  const [x, setX] = useState(0);
  const alvo = DESTINO[estado];
  useEffect(() => {
    if (alvo === undefined) return;
    const pula = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setInterval(() => {
      setX((v) => {
        const d = alvo - v;
        if (pula || Math.abs(d) < 0.012) {
          window.clearInterval(t);
          return alvo;
        }
        return v + Math.sign(d) * 0.012;
      });
    }, 40);
    return () => window.clearInterval(t);
  }, [alvo]);
  return x;
}

export default function MaquinaEmC({ poster }: { poster?: string }) {
  const titleId = useId();
  const [c, setC] = useState(INICIO);
  const [linha, setLinha] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const folha = useFolha(c.estado);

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
        <Palco
          part="sliding-gate"
          props={{
            position: folha,
            motion:
              c.estado === 'ABRINDO' ? 'abrindo' : c.estado === 'FECHANDO' ? 'fechando' : 'parado',
            obstacle: !c.feixeLivre,
          }}
          label="O portão que a máquina de estados controla"
          description={`Portão de correr no estado ${c.estado}${c.feixeLivre ? '' : ', com um obstáculo na frente da fotocélula'}.`}
          poster={poster}
          caption="O portão anda enquanto o estado é ABRINDO ou FECHANDO. Quem termina o movimento é o evento de fim de curso: mande-o quando a folha chegar perto do batente."
        />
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
