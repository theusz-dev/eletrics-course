/*
 * Lesson 20.1: the house with panels under the sun of a city, a month and an
 * hour, with the daily irradiation on the roof and the energy of the system.
 * The numbers come from sol.ts; the shadow from the same layout the scene draws.
 */
import { useId, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { tankShadow } from '../../three/parts/_solar-house-layout';
import { MEAN_DAY, daylight, sunPosition, sunVector } from '../../three/parts/_sun-position';
import { NBSP, formatNumber } from '../m00/formato';
import { CITIES, FACINGS, MONTHS, energyPerDay, onRoof, yearMean } from './sol';
import '../m00/widget.css';
import './solar.css';

const TILT = 20;
const PANEL_KWP = 0.33;

const fmt = (value: number, unit: string, decimals = 1) =>
  `${formatNumber(value, decimals)}${NBSP}${unit}`;
const clock = (hour: number) => {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};

export default function SunHouse({ poster }: { poster?: string | undefined }) {
  const id = useId();
  const [cityId, setCity] = useState('sao-paulo');
  const [month, setMonth] = useState(6);
  const [hour, setHour] = useState(12);
  const [facing, setFacing] = useState(0);
  const [panels, setPanels] = useState(8);

  const city = CITIES.find((c) => c.id === cityId)!;
  const m = month - 1;
  const day = MEAN_DAY[m]!;
  const sun = sunPosition(city.latitude, day, hour);
  const { rise, set } = daylight(city.latitude, day);
  const shadows = tankShadow(panels, TILT, sunVector(sun, facing));
  const shaded = sun.altitude > 0 ? shadows.filter((s) => s.area > 0.02).length : 0;
  const psh = onRoof(city, m, facing, TILT);
  const north = onRoof(city, m, 0, TILT);
  const year = yearMean(city, facing, TILT);
  const kwp = panels * PANEL_KWP;
  const perMonth = energyPerDay(kwp, psh) * 30;
  const perYear = energyPerDay(kwp, year) * 365;

  const where =
    sun.altitude > 0
      ? `Sol a ${Math.round(sun.altitude)}° de altura, no azimute ${Math.round(sun.azimuth)}°.`
      : 'O sol ainda não nasceu ou já se pôs.';

  return (
    <section className="lw solar" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O sol no seu telhado
        </h3>
        <p className="lw__lead">
          Uma casa com painéis de 330 W num telhado inclinado 20°. Mude a cidade, o mês, a hora e
          para onde o telhado olha.
        </p>
      </header>

      <div className="lw__body">
        <Viewer
          part="scene-solar-house"
          props={{ latitude: city.latitude, month, hour, facing, tilt: TILT, panels }}
          height={420}
          label="Casa com painéis solares"
          description={`Casa com ${panels} painéis em ${city.name}, ${MONTHS[m]}, ${clock(hour)}. ${where}`}
          poster={poster}
        />

        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            Cidade
            <select value={cityId} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            Telhado voltado para
            <select value={facing} onChange={(e) => setFacing(Number(e.target.value))}>
              {FACINGS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            Painéis no telhado
            <select value={panels} onChange={(e) => setPanels(Number(e.target.value))}>
              {[4, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} painéis ({fmt(n * PANEL_KWP, 'kWp', 2)})
                </option>
              ))}
            </select>
          </label>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Mês</span>
              <strong>{MONTHS[m]}</strong>
            </span>
            <input
              type="range"
              min={1}
              max={12}
              value={month}
              aria-valuetext={MONTHS[m]}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </label>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Hora solar</span>
              <strong className="num">{clock(hour)}</strong>
            </span>
            <input
              type="range"
              min={5}
              max={19}
              step={0.5}
              value={hour}
              aria-valuetext={clock(hour)}
              onChange={(e) => setHour(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="lw__output" aria-live="polite">
          <p className="lw__note solar__sun">
            {where} Neste mês, o dia vai das {clock(rise)} às {clock(set)} (hora solar).
            {shaded > 0 &&
              ` A caixa d’água faz sombra em ${shaded === 1 ? 'um painel' : `${shaded} painéis`}.`}
          </p>
          <div className="solar__values">
            <div>
              <p className="lw__value-label">Sol pleno em {MONTHS[m]}</p>
              <p className="lw__value solar__value">{fmt(psh, 'h/dia', 2)}</p>
            </div>
            <div>
              <p className="lw__value-label">Geração no mês</p>
              <p className="lw__value solar__value">{fmt(perMonth, 'kWh', 0)}</p>
            </div>
            <div>
              <p className="lw__value-label">Geração no ano</p>
              <p className="lw__value solar__value" data-output="year">
                {fmt(perYear, 'kWh', 0)}
              </p>
            </div>
          </div>
          {facing !== 0 && (
            <p className="lw__note">
              Neste mês, um telhado voltado para o norte receberia {fmt(north, 'h/dia', 2)} de sol
              pleno.
            </p>
          )}
          <p className="lw__note">
            Médias mensais da NASA POWER (2001 a 2025), levadas ao plano do telhado. A geração
            desconta 20 % de perdas e não considera a sombra.
          </p>
        </div>
      </div>
    </section>
  );
}
