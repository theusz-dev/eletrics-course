/**
 * Lesson 18.8: the three door switches of a microwave oven. The student opens
 * the door millimetre by millimetre, with good or welded switches, and sees
 * why two failures blow the fuse instead of leaving the oven on.
 */
import { useId, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { formatNumber } from '../m00/formato';
import { DOOR_MAX, doorState, type DoorFault } from './microondas';
import '../m00/widget.css';
import './m18.css';

const FAULTS: [DoorFault, string][] = [
  ['nenhum', 'Chaves boas'],
  ['primaria', 'Primária colada'],
  ['ambas', 'Primária e secundária coladas'],
];

export default function PortaMicroondas() {
  const id = useId();
  const [mm, setMm] = useState(0);
  const [fault, setFault] = useState<DoorFault>('nenhum');
  const [blown, setBlown] = useState(false);
  const s = doorState(mm, fault, blown);
  const apply = (nextMm: number, nextFault: DoorFault, fuseBlown: boolean) => {
    setMm(nextMm);
    setFault(nextFault);
    // The slider can jump over the switching point, so look at where it stops.
    setBlown(fuseBlown || doorState(nextMm, nextFault, fuseBlown).short);
  };

  const status = blown
    ? {
        tone: 'danger',
        text: 'O fusível abriu. A monitora fechou com as outras duas coladas e pôs a rede em curto de propósito. O forno não liga mais.',
      }
    : s.heating
      ? mm === 0
        ? { tone: 'ok', text: 'Porta fechada: a rede chega ao transformador e o forno aquece.' }
        : { tone: 'warn', text: 'A porta começou a se mover e o forno ainda está ligado.' }
      : { tone: 'ok', text: 'O caminho está aberto: não há micro-ondas.' };

  const rows: [string, boolean, string][] = [
    ['Primária', s.primary, fault !== 'nenhum' ? 'colada' : ''],
    ['Secundária', s.secondary, fault === 'ambas' ? 'colada' : ''],
    ['Monitora', s.monitor, ''],
  ];

  return (
    <section
      className="lw"
      aria-labelledby={`${id}-titulo`}
      data-porta={blown ? 'fusivel' : s.heating ? 'ligado' : 'desligado'}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          As três chaves da porta
        </h3>
        <p className="lw__lead">
          Aqui o comando do forno continua pedindo potência com a porta aberta, que é o pior caso.
        </p>
      </header>
      <div className="lw__body">
        <Viewer
          part="microwave-oven"
          height={360}
          controls={false}
          label="Chaves da porta do micro-ondas"
          description="Trinco da porta do micro-ondas com as chaves primária, secundária e monitora e o fusível."
          props={{
            show: 'chaves',
            door: mm / 100,
            primary: s.primary,
            secondary: s.secondary,
            monitor: s.monitor,
            heating: s.heating,
            blown,
          }}
        />
        <fieldset className="lw__group">
          <legend className="lw__legend">Estado das chaves</legend>
          <div className="lw__choices">
            {FAULTS.map(([value, name]) => (
              <label key={value} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-defeito`}
                  checked={fault === value}
                  onChange={() => apply(0, value, false)}
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__range">
          <div className="lw__range-head">
            <label htmlFor={`${id}-porta`}>Abertura da porta</label>
            <output htmlFor={`${id}-porta`}>{formatNumber(mm, 0)} mm</output>
          </div>
          <input
            id={`${id}-porta`}
            type="range"
            min={0}
            max={DOOR_MAX}
            step={1}
            value={mm}
            onChange={(e) => apply(Number(e.target.value), fault, blown)}
          />
        </div>
        <dl className="lavadora__sinais">
          {rows.map(([name, closed, extra]) => (
            <div key={name} data-ligado={closed || undefined}>
              <dt>{name}</dt>
              <dd>
                {closed ? 'fechada' : 'aberta'}
                {extra && ` (${extra})`}
              </dd>
            </div>
          ))}
          <div>
            <dt>Fusível</dt>
            <dd>{blown ? 'aberto' : 'inteiro'}</dd>
          </div>
        </dl>
        <div className={`lw__status lw__status--${status.tone}`} role="status">
          <span className="lw__status-dot" aria-hidden="true" />
          <p>{status.text}</p>
        </div>
        {blown && (
          <div>
            <button type="button" className="lw__btn" onClick={() => apply(0, fault, false)}>
              Fechar a porta e trocar só o fusível
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
