/*
 * Lesson 17.6: choose what stays on in a power cut and for how long, and
 * see the inverter and the battery bank it takes. The drawing shows the
 * batteries of the bank and how much of each the outage uses. Model in
 * ./backup.ts.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import Faixa from './Faixa';
import { BATTERY_AH, DEPTH, LOADS, plan } from './backup';
import '../m00/widget.css';
import './m17.css';

const n = (v: number, d = 0) => formatNumber(Number(v.toFixed(d)));

export default function PlanejadorBackup() {
  const id = useId();
  const [ids, setIds] = useState<string[]>(['modem', 'luzes', 'cameras']);
  const [hours, setHours] = useState(4);
  const p = useMemo(() => plan(ids, hours), [ids, hours]);
  const toggle = (k: string) =>
    setIds((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const shown = Math.min(p.batteries, 12);

  return (
    <section className="lw backup" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Projeto</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O que fica ligado quando a luz acaba
        </h3>
        <p className="lw__lead">
          Escolha os aparelhos e quantas horas eles precisam aguentar. Veja o inversor e as baterias
          estacionárias de {BATTERY_AH} Ah que isso pede.
        </p>
      </header>
      <div className="lw__body m17-duas">
        <div className="lw__controls">
          <fieldset className="lw__group">
            <legend className="lw__legend">Aparelhos</legend>
            {LOADS.map((l) => (
              <label key={l.id} className="lw__check">
                <input type="checkbox" checked={ids.includes(l.id)} onChange={() => toggle(l.id)} />
                {l.name} ({n(l.watts)} W{l.motor ? `, partida ${n(l.surge)} W` : ''})
              </label>
            ))}
          </fieldset>
          <Faixa
            label="Duração da falta de energia"
            value={hours}
            shown={`${n(hours)} h`}
            spoken={`${n(hours)} horas`}
            min={1}
            max={24}
            step={1}
            onChange={setHours}
          />
        </div>
        <div className="lw__output" aria-live="polite">
          <div
            className="backup__banco"
            role="img"
            aria-label={
              p.batteries
                ? `Banco de ${p.batteries} bateria${p.batteries > 1 ? 's' : ''} de ${BATTERY_AH} Ah.`
                : 'Nenhuma bateria.'
            }
          >
            {Array.from({ length: shown }, (_, i) => (
              <span key={i} className="backup__bateria">
                <span
                  className="backup__uso"
                  style={{
                    height: `${Math.min(100, ((p.bankAh * DEPTH) / Math.max(1, p.batteries) / BATTERY_AH) * 100)}%`,
                  }}
                />
              </span>
            ))}
            {p.batteries > shown && <span className="backup__mais">+{p.batteries - shown}</span>}
          </div>
          <div className="m17-valores">
            <div>
              <span className="lw__value-label">Tudo ligado ao mesmo tempo</span>
              <span className="lw__value">{n(p.running)} W</span>
            </div>
            <div>
              <span className="lw__value-label">Pico na partida de um motor</span>
              <span className="lw__value">{n(p.surge)} W</span>
            </div>
            <div>
              <span className="lw__value-label">Inversor (potência)</span>
              <span className="lw__value">
                {p.inverter === null ? 'Use um gerador' : p.running ? `${n(p.inverter)} W` : '—'}
              </span>
            </div>
            <div>
              <span className="lw__value-label">Ou nobreak de</span>
              <span className="lw__value">
                {p.nobreakVA !== null && p.running ? `${n(p.nobreakVA)} VA` : '—'}
              </span>
            </div>
            <div>
              <span className="lw__value-label">Energia no período</span>
              <span className="lw__value">{n(p.energy)} Wh</span>
            </div>
            <div>
              <span className="lw__value-label">Baterias de {BATTERY_AH} Ah em paralelo</span>
              <span className="lw__value">{n(p.batteries)}</span>
            </div>
          </div>
          <p className="lw__note">
            Cada bateria é usada só até {n(DEPTH * 100)} % da carga, para durar anos. A parte
            colorida mostra quanto da capacidade a falta de energia gasta.
          </p>
          {p.needsSine && (
            <p className="lw__status lw__status--warn">
              <span className="lw__status-dot" aria-hidden="true" />
              Tem motor na lista: use um inversor de onda senoidal pura. Com a onda aproximada dos
              nobreaks simples, o motor esquenta e zumbe.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
