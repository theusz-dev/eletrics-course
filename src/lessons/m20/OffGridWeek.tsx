/* Lesson 20.5: a cloudy week off the grid. */
import { useState } from 'react';
import { Frame, Range, Status } from './Frame';
import { fmt } from './fmt';
import { DAY_NAMES, ESSENTIAL, OTHER, WEEK_SUN, week } from './offgrid';

export default function OffGridWeek() {
  const [kwp, setKwp] = useState(1.32);
  const [battery, setBattery] = useState(5);
  const [shedding, setShedding] = useState(false);
  const days = week(kwp, battery, shedding);
  const missing = days.reduce((a, d) => a + d.missing, 0);
  const lowest = Math.min(...days.map((d) => d.soc));

  return (
    <Frame
      title="Uma semana com dias nublados"
      lead={`Casa fora da rede: ${fmt(ESSENTIAL, 'kWh', 1)} por dia de cargas essenciais e ${fmt(OTHER, 'kWh', 1)} das outras.`}
    >
      <div className="lw__controls lw__controls--cols">
        <Range
          label="Painéis"
          value={kwp}
          text={fmt(kwp, 'kWp', 2)}
          min={0.66}
          max={3.96}
          step={0.66}
          onChange={(v) => setKwp(Number(v.toFixed(2)))}
        />
        <Range
          label="Bateria de lítio"
          value={battery}
          text={fmt(battery, 'kWh')}
          min={5}
          max={20}
          step={2.5}
          onChange={setBattery}
        />
        <label className="lw__check">
          <input
            type="checkbox"
            checked={shedding}
            onChange={(e) => setShedding(e.target.checked)}
          />
          Desligar as cargas não essenciais abaixo de 50 %
        </label>
      </div>
      <table className="solar__table">
        <thead>
          <tr>
            <th>Dia</th>
            <th>Sol</th>
            <th>Bateria à noite</th>
            <th>Situação</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={DAY_NAMES[i]}>
              <td>{DAY_NAMES[i]}</td>
              <td className="num">{fmt(WEEK_SUN[i]! * 100, '%')}</td>
              <td className="num">{fmt(d.soc * 100, '%')}</td>
              <td>{d.missing > 0 ? 'faltou energia' : d.shed ? 'só essenciais' : 'normal'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="lw__output" aria-live="polite">
        {missing > 0 ? (
          <Status tone="danger">
            A bateria chegou ao limite: faltaram {fmt(missing, 'kWh', 1)} na semana.
          </Status>
        ) : (
          <Status tone={lowest < 0.4 ? 'warn' : 'ok'}>
            Não faltou energia. O ponto mais baixo da bateria foi {fmt(lowest * 100, '%')}.
          </Status>
        )}
      </div>
    </Frame>
  );
}
