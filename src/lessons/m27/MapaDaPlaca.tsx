/*
 * Lesson 27.3: a board viewer of the study board. Tap a part to see its pins
 * and lines; tap a line to light up every part on it, with the typical
 * diode-mode reading. Four small tasks tick by themselves.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import PlacaSvg from './PlacaSvg';
import { NETS, PART, partsOn, type NetId } from './placa';
import '../m00/widget.css';
import './m27.css';

interface Mission {
  id: string;
  text: string;
  done: (part: string | undefined, net: NetId | undefined) => boolean;
}

export const MISSIONS: Mission[] = [
  {
    id: 'pp1v1',
    text: 'Ache a bobina que gera a linha da memória, PP1V1.',
    done: (p) => p === 'L2',
  },
  {
    id: 'vdd-main',
    text: 'Destaque a linha VDD_MAIN e conte os capacitores dela.',
    done: (_p, n) => n === 'VDD_MAIN',
  },
  {
    id: 'fl1',
    text: 'Ache a peça por onde a bateria passa antes de chegar ao carregador.',
    done: (p) => p === 'FL1',
  },
  {
    id: 'r1',
    text: 'Ache a peça que mantém o sinal do botão liga em 1,8 V.',
    done: (p) => p === 'R1',
  },
];

const RAILS = (Object.values(NETS) as (typeof NETS)[NetId][]).filter((n) => n.rail);

function volts(v: number | undefined) {
  return v === undefined ? 'sinal' : `${formatNumber(v)} V`;
}

export default function MapaDaPlaca() {
  const titleId = useId();
  const [ref, setRef] = useState<string | undefined>();
  const [net, setNet] = useState<NetId | undefined>();
  const [done, setDone] = useState<string[]>([]);

  const tick = (p: string | undefined, n: NetId | undefined) => {
    const now = MISSIONS.filter((m) => !done.includes(m.id) && m.done(p, n)).map((m) => m.id);
    if (now.length) setDone([...done, ...now]);
  };
  const pick = (r: string) => {
    setRef(r);
    tick(r, net);
  };
  const light = (n: NetId | undefined) => {
    setNet(n);
    tick(ref, n);
  };

  const p = ref ? PART.get(ref) : undefined;
  const info = net ? NETS[net] : undefined;
  const members = net ? partsOn(net) : [];
  const caps = members.filter((m) => m.kind === 'capacitor').length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Mapa da placa</p>
        <h3 className="lw__title" id={titleId}>
          Ache as peças e siga as linhas
        </h3>
        <p className="lw__lead">
          Toque numa peça para ver os pinos. Toque no nome de uma linha para acender todas as peças
          ligadas a ela.
        </p>
      </div>
      <div className="lw__body">
        <div className="m27__grid">
          <PlacaSvg
            label="Placa de estudo vista de cima, com o conector USB-C à esquerda, o carregador, o conector da bateria, o PMIC com três bobinas, o processador no centro, a memória de armazenamento, o driver da luz de fundo, o conector da tela em cima e o amplificador de RF no canto."
            selected={ref}
            net={net}
            onSelect={pick}
          />
          <div className="m27__card" aria-live="polite">
            {p ? (
              <>
                <h4>
                  {p.ref}: {p.name}
                </h4>
                {p.note && <p>{p.note}</p>}
                <div className="m27__pinos">
                  {Object.entries(p.pins).map(([pin, n]) => (
                    <div key={pin} className="m27__pino">
                      <code>{pin}</code>
                      <button
                        type="button"
                        className="m27__chip"
                        aria-pressed={net === n}
                        onClick={() => light(net === n ? undefined : n)}
                      >
                        {n}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>Nenhuma peça escolhida.</p>
            )}
          </div>
        </div>
        <label className="lw__field">
          <span className="lw__legend">Destacar uma linha de alimentação</span>
          <select
            value={net && NETS[net].rail ? net : ''}
            onChange={(e) => light((e.target.value || undefined) as NetId | undefined)}
          >
            <option value="">Nenhuma</option>
            {RAILS.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} ({volts(n.volts)})
              </option>
            ))}
          </select>
        </label>
        {info && (
          <div className="m27__card" role="status" data-linha={info.id}>
            <h4>
              {info.id}: {volts(info.volts)}
            </h4>
            <p>{info.role}.</p>
            <p>
              Vem de: {info.from}. Leitura típica em modo diodo, ponta vermelha no terra:{' '}
              <strong className="m27__mono">{formatNumber(info.diode, 3)} V</strong>.
            </p>
            <p>
              {members.length} {members.length === 1 ? 'peça' : 'peças'} nesta linha
              {caps ? `, ${caps} ${caps === 1 ? 'capacitor' : 'capacitores'}` : ''}:
            </p>
            <div className="m27__lista">
              {members.map((m) => (
                <button
                  key={m.ref}
                  type="button"
                  className="m27__chip"
                  aria-pressed={ref === m.ref}
                  onClick={() => pick(m.ref)}
                >
                  {m.ref}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="lw__group">
          <span className="lw__legend">
            Tarefas ({done.length} de {MISSIONS.length})
          </span>
          <ul className="m27__missoes">
            {MISSIONS.map((m) => {
              const ok = done.includes(m.id);
              return (
                <li key={m.id} className="m27__missao" data-feita={ok ? 'sim' : undefined}>
                  <span aria-hidden="true">{ok ? '✓' : '○'}</span>
                  <span>
                    {m.text}
                    {ok && <span className="lw__sr"> (feita)</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="lw__note">
          Leituras de modo diodo típicas desta placa de estudo. Numa placa de verdade, compare com
          uma placa boa do mesmo modelo.
        </p>
      </div>
    </section>
  );
}
