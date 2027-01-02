/*
 * Lesson 43.8: the energy budget of a battery Wi-Fi sensor. Board, battery,
 * interval, batching and connection shortcuts decide days or years.
 */
import { useId, useState } from 'react';
import {
  BATTERIES,
  BOARDS,
  ENERGY_DEFAULT,
  budget,
  type Battery,
  type Board,
  type EnergyPlan,
} from './energia';
import PerfilDeEnergia from './PerfilDeEnergia';
import { formatNumber } from '../m00/formato';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const INTERVALS = [
  { s: 60, name: '1 minuto' },
  { s: 300, name: '5 minutos' },
  { s: 900, name: '15 minutos' },
  { s: 3600, name: '1 hora' },
];

function duration(days: number): string {
  if (days < 60) return `${formatNumber(days, 0)} dias`;
  if (days < 730) return `${formatNumber(days / 30, 0)} meses`;
  return `${formatNumber(days / 365, 1)} anos`;
}

export default function OrcamentoDeEnergia({ poster }: { poster?: string }) {
  const titleId = useId();
  const bId = useId();
  const batId = useId();
  const iId = useId();
  const nId = useId();
  const [p, setP] = useState<EnergyPlan>(ENERGY_DEFAULT);
  const b = budget(p);
  const bat = BATTERIES[p.battery];
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Energia</p>
        <h3 className="lw__title" id={titleId}>
          Quanto dura a bateria do sensor
        </h3>
        <p className="lw__lead">
          Um sensor de temperatura com Wi-Fi, que dorme em sono profundo entre as medidas. Valores
          típicos de um módulo da família ESP32; meça os da sua placa.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="iot-node"
          props={{ battery: p.battery, state: 'transmitindo', open: true }}
          label="O sensor por dentro"
          description={`Sensor sem a tampa, com a placa do módulo Wi-Fi e ${bat.name}.`}
          poster={poster}
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={bId}>
            <span className="lw__legend">Placa</span>
            <select
              id={bId}
              value={p.board}
              onChange={(e) => setP({ ...p, board: e.target.value as Board })}
            >
              {(Object.keys(BOARDS) as Board[]).map((k) => (
                <option key={k} value={k}>
                  {BOARDS[k].name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={batId}>
            <span className="lw__legend">Bateria</span>
            <select
              id={batId}
              value={p.battery}
              onChange={(e) => setP({ ...p, battery: e.target.value as Battery })}
            >
              {(Object.keys(BATTERIES) as Battery[]).map((k) => (
                <option key={k} value={k}>
                  {BATTERIES[k].name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={iId}>
            <span className="lw__legend">Uma medida a cada</span>
            <select
              id={iId}
              value={p.intervalS}
              onChange={(e) => setP({ ...p, intervalS: Number(e.target.value) })}
            >
              {INTERVALS.map((x) => (
                <option key={x.s} value={x.s}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={nId}>
            <span className="lw__legend">Medidas por envio</span>
            <select
              id={nId}
              value={p.batch}
              onChange={(e) => setP({ ...p, batch: Number(e.target.value) })}
            >
              {[1, 4, 12].map((n) => (
                <option key={n} value={n}>
                  {n === 1 ? 'envia toda medida' : `junta ${n} na memória RTC e envia`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={p.fastConnect}
            onChange={(e) => setP({ ...p, fastConnect: e.target.checked })}
          />
          Conexão rápida: IP fixo e canal do roteador guardados
        </label>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={p.tlsResume}
            onChange={(e) => setP({ ...p, tlsResume: e.target.checked })}
          />
          Retomada de sessão TLS, sem o aperto de mão completo
        </label>
        <PerfilDeEnergia b={b} sleepUa={BOARDS[p.board].sleepUa} />
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Fases do ciclo">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Fase</th>
                <th scope="col">Duração</th>
                <th scope="col">Corrente</th>
                <th scope="col">Carga por medida</th>
              </tr>
            </thead>
            <tbody>
              {b.phases.map((x) => (
                <tr key={x.name}>
                  <th scope="row">{x.name}</th>
                  <td className="emb__num">{formatNumber(x.ms, 0)} ms</td>
                  <td className="emb__num">{formatNumber(x.ma, 0)} mA</td>
                  <td className="emb__num">{formatNumber(x.perPeriodUc / 1000, 1)} mC</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Sono profundo</th>
                <td className="emb__num">o resto</td>
                <td className="emb__num">{formatSleep(BOARDS[p.board].sleepUa)}</td>
                <td className="emb__num">{formatNumber(b.sleepUc / 1000, 1)} mC</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Corrente média</span>
            <strong data-corrente={b.avgUa}>{formatNumber(b.avgUa, 1)} µA</strong>
          </p>
          <p
            className={`emb__tile ${b.days > 365 ? 'emb__tile--ok' : b.days < 30 ? 'emb__tile--danger' : ''}`}
          >
            <span>Duração estimada (80 % da bateria)</span>
            <strong data-dias={b.days}>{bat.peakOk ? duration(b.days) : 'não funciona'}</strong>
          </p>
          <p className="emb__tile">
            <span>Parte da energia gasta acordado</span>
            <strong>{formatNumber(b.activeShare * 100, 0)} %</strong>
          </p>
        </div>
        {!bat.peakOk && (
          <p className="lw__status lw__status--danger" role="status">
            <span className="lw__status-dot" aria-hidden="true" />
            <span>
              Uma bateria de moeda não entrega os picos de mais de 300 mA do Wi-Fi: a tensão
              despenca e o chip reinicia na primeira transmissão.
            </span>
          </p>
        )}
      </div>
    </section>
  );
}

function formatSleep(ua: number): string {
  return ua >= 1000 ? `${formatNumber(ua / 1000, 0)} mA` : `${formatNumber(ua, 0)} µA`;
}
