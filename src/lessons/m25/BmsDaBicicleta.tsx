/* Lessons 25.3: the BMS of a 10S4P bicycle pack, with one weak group. */
import { useState } from 'react';
import {
  BMS_AMPS,
  CELL_LOW,
  GROUPS,
  agedPack,
  bmsCheck,
  charge,
  freshPack,
  groupSoc,
  groupVoltages,
  type Group,
} from './bms';
import { CHEMISTRIES } from './cells';
import { Check, Frame, Range, Status, Values } from './Frame';
import { clamp, fmt } from './fmt';

const WEAK = 6; // group 7
const KM = 3;
const SPEED = 22; // km/h

function start(weak: boolean): Group[] {
  return weak ? agedPack(WEAK, 0.6, 3) : freshPack();
}

export default function BmsDaBicicleta() {
  const [weak, setWeak] = useState(true);
  const [pack, setPack] = useState<Group[]>(() => start(true));
  const [watts, setWatts] = useState(400);
  const [km, setKm] = useState(0);

  const total = groupVoltages(pack, 0).reduce((a, b) => a + b, 0);
  const amps = watts / Math.max(total, 1);
  const loaded = groupVoltages(pack, amps);
  const trip = bmsCheck(pack, amps);
  const lowest = loaded.indexOf(Math.min(...loaded));

  const reset = (w = weak) => {
    setPack(start(w));
    setKm(0);
  };

  const cut = trip !== null;

  const pedal = () => {
    if (cut) return;
    // Energy for KM km at SPEED with this power, taken out of every group (series).
    const wh = (watts / SPEED) * KM;
    const ah = wh / Math.max(total, 1);
    const next = pack.map((g) => ({ ...g, q: g.q - ah }));
    setPack(next);
    setKm(km + KM);
  };

  return (
    <Frame
      title="O BMS da bicicleta"
      lead={`Bateria 10S4P de 36 V: dez grupos em série. O BMS corta se um grupo cair abaixo de ${fmt(CELL_LOW, 'V', 1)} ou se a corrente passar de ${fmt(BMS_AMPS, 'A')}.`}
    >
      <div className="lw__controls lw__controls--cols">
        <Check
          label="Grupo 7 envelhecido (60 % da capacidade, resistência triplicada)"
          checked={weak}
          onChange={(w) => {
            setWeak(w);
            reset(w);
          }}
        />
        <Range
          label="Potência pedida ao motor"
          value={watts}
          text={`${fmt(watts, 'W')} (${watts < 300 ? 'plano' : watts < 700 ? 'subida leve' : 'subida forte'})`}
          min={100}
          max={1100}
          step={50}
          onChange={setWatts}
        />
      </div>
      <div className="mob__buttons">
        <button type="button" className="lw__btn lw__btn--primary" onClick={pedal} disabled={cut}>
          Rodar {KM} km
        </button>
        <button type="button" className="lw__btn" onClick={() => setPack(charge(pack))}>
          Carregar
        </button>
        <button type="button" className="lw__btn" onClick={() => reset()}>
          Recomeçar
        </button>
      </div>
      <div className="mob__bars" style={{ ['--n' as string]: GROUPS }}>
        {pack.map((g, i) => {
          const bad = loaded[i]! < CELL_LOW + 0.15;
          return (
            <div key={i}>
              <div className={`mob__bar${bad ? ' mob__bar--bad' : ''}`} aria-hidden="true">
                <div
                  className="mob__fill"
                  style={{ height: `${clamp(groupSoc(g), 0, 1) * 100}%` }}
                />
              </div>
              <p className="num">{fmt(loaded[i]!, 'V', 2)}</p>
              <p className="lw__note">G{i + 1}</p>
            </div>
          );
        })}
      </div>
      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Rodados', fmt(km, 'km')],
            ['Bateria em repouso', fmt(total, 'V', 1)],
            ['Corrente', fmt(amps, 'A', 1)],
            ['Grupo mais baixo, com carga', `G${lowest + 1}: ${fmt(loaded[lowest]!, 'V', 2)}`],
          ]}
        />
        {trip === 'low' ? (
          <Status tone="danger">
            O BMS cortou: o grupo {lowest + 1} caiu abaixo de {fmt(CELL_LOW, 'V', 1)} com
            {` ${fmt(amps, 'A', 0)}`}. A bateria inteira ainda marca {fmt(total, 'V', 1)} em
            repouso, e o painel mostrava carga.
          </Status>
        ) : trip === 'current' ? (
          <Status tone="danger">Corrente acima do limite do BMS: corte por sobrecorrente.</Status>
        ) : groupVoltages(pack, -2).some((v) => v >= CHEMISTRIES.nmc.full) &&
          pack.some((g) => groupSoc(g) < 0.9) ? (
          <Status tone="warn">
            Carga parada no limite de um grupo: o grupo que enche primeiro decide, e os outros ficam
            sem completar.
          </Status>
        ) : (
          <Status tone="ok">Todos os grupos dentro dos limites.</Status>
        )}
      </div>
    </Frame>
  );
}
