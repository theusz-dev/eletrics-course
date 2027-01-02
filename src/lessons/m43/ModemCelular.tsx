/*
 * Lesson 43.9: a cellular IoT modem in three power modes: current, battery
 * life and how long a command from the server takes to reach the device.
 */
import { useId, useState } from 'react';
import {
  MAX_CREDIBLE_YEARS,
  MODES,
  TECHS,
  lifeYears,
  modemCost,
  type Mode,
  type Tech,
} from './celular';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m43.css';

const REPORTS = [
  { s: 900, name: '15 minutos' },
  { s: 3600, name: '1 hora' },
  { s: 86400, name: '1 dia' },
];
const D_CELL_MAH = 19000;

function delay(s: number): string {
  if (s < 60) return `${formatNumber(s, 2)} s`;
  if (s < 3600) return `${formatNumber(s / 60, 0)} min`;
  if (s < 86400) return `${formatNumber(s / 3600, 0)} h`;
  return `${formatNumber(s / 86400, 0)} dia`;
}

export default function ModemCelular() {
  const titleId = useId();
  const tId = useId();
  const rId = useId();
  const [tech, setTech] = useState<Tech>('nbiot');
  const [report, setReport] = useState(3600);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Rede celular</p>
        <h3 className="lw__title" id={titleId}>
          O modem em cada modo de energia
        </h3>
        <p className="lw__lead">
          Um medidor de água com modem celular e uma pilha de lítio tamanho D (19.000 mAh). Valores
          típicos de módulos comerciais; o datasheet e a operadora mandam.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={tId}>
            <span className="lw__legend">Tecnologia</span>
            <select id={tId} value={tech} onChange={(e) => setTech(e.target.value as Tech)}>
              {(Object.keys(TECHS) as Tech[]).map((k) => (
                <option key={k} value={k}>
                  {TECHS[k].name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={rId}>
            <span className="lw__legend">Um envio a cada</span>
            <select id={rId} value={report} onChange={(e) => setReport(Number(e.target.value))}>
              {REPORTS.map((x) => (
                <option key={x.s} value={x.s}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="Modos de energia">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Modo</th>
                <th scope="col">Corrente média</th>
                <th scope="col">Um comando do servidor chega em até</th>
                <th scope="col">Duração da pilha</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(MODES) as Mode[]).map((m) => {
                const c = modemCost(tech, m, report);
                const y = lifeYears(c.avgUa, D_CELL_MAH);
                return (
                  <tr key={m} data-modo={m} data-anos={y}>
                    <th scope="row">{MODES[m]}</th>
                    <td className="emb__num">{formatNumber(c.avgUa, 1)} µA</td>
                    <td className="emb__num">{delay(c.commandDelayS)}</td>
                    <td className="emb__num">
                      {y > MAX_CREDIBLE_YEARS
                        ? `mais de ${MAX_CREDIBLE_YEARS} anos`
                        : `${formatNumber(y, 1)} anos`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="lw__note">
          Acima de {MAX_CREDIBLE_YEARS} anos, quem manda é a própria pilha: autodescarga e
          envelhecimento. A conta já inclui cerca de 1 % de autodescarga por ano.
        </p>
      </div>
    </section>
  );
}
