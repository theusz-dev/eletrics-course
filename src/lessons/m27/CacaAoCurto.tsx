/*
 * Lesson 27.5: hunt the short on VDD_MAIN. The bench supply pushes current
 * into the line at C1; the student watches the board with a thermal camera,
 * rosin smoke or isopropyl alcohol, reads millivolts on the parts and takes
 * off the one that is shorted.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { display } from './visor';
import PlacaSvg from './PlacaSvg';
import {
  ALCOHOL_DRY,
  AMBIENT,
  field,
  inject,
  NODES,
  ROSIN_MELT,
  SHORT_CANDIDATES,
  temperatures,
  TOO_HOT,
} from './curto';
import { PART } from './placa';
import '../m00/widget.css';
import './m27.css';

type Method = 'termica' | 'breu' | 'alcool';

const METHODS: { id: Method; label: string }[] = [
  { id: 'termica', label: 'Câmera térmica' },
  { id: 'breu', label: 'Fumaça de breu' },
  { id: 'alcool', label: 'Álcool isopropílico' },
];

/** The order in which "Outra placa" draws the short. */
const DRAW = ['C6', 'C3', 'U7', 'C8', 'C2', 'U4', 'C9', 'C5', 'C4', 'C7', 'C1'];
const INJECT = 'C1';
const TICK = 0.1;

/** Iron palette of thermal cameras, from 0 (cold) to 1 (hot). */
function iron(x: number): string {
  const stops = [
    [27, 15, 58],
    [106, 27, 138],
    [208, 49, 45],
    [255, 154, 42],
    [255, 243, 160],
  ];
  const v = Math.max(0, Math.min(1, x)) * (stops.length - 1);
  const i = Math.min(Math.floor(v), stops.length - 2);
  const f = v - i;
  const c = stops[i]!.map((s, k) => Math.round(s + (stops[i + 1]![k]! - s) * f));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export default function CacaAoCurto() {
  const titleId = useId();
  const blur = `${titleId.replace(/:/g, '')}-blur`;
  const [draw, setDraw] = useState(0);
  const [volts, setVolts] = useState(1);
  const [limit, setLimit] = useState(1);
  const [on, setOn] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [method, setMethod] = useState<Method>('termica');
  const [ref, setRef] = useState<string | undefined>();
  const [removed, setRemoved] = useState<string[]>([]);

  const short = DRAW[draw % DRAW.length]!;
  const fixed = removed.includes(short);
  const f = useMemo(() => field(INJECT, short), [short]);
  const inj = inject(f, short, { volts, limit });
  const temps = on && !fixed ? temperatures(inj, seconds) : NODES.map(() => AMBIENT);
  const hottest = Math.max(...temps);

  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setSeconds((s) => Math.min(s + TICK, 120)), TICK * 1000);
    return () => window.clearInterval(id);
  }, [on]);

  const newBoard = () => {
    setDraw(draw + 1);
    setOn(false);
    setSeconds(0);
    setRemoved([]);
    setRef(undefined);
  };
  const toggle = () => {
    setSeconds(0);
    setOn(!on);
  };
  const remove = () => {
    if (!ref) return;
    setRemoved([...removed, ref]);
    setRef(undefined);
    setOn(false);
    setSeconds(0);
  };

  const node = (r: string) => NODES.findIndex((p) => p.ref === r);
  const selected = ref ? PART.get(ref) : undefined;
  const k = ref ? node(ref) : -1;
  const lastRemoved = removed.at(-1);

  const marks = NODES.map((p, i) => {
    if (removed.includes(p.ref)) return null;
    const rise = temps[i]! - AMBIENT;
    const x = p.at[0] * 10;
    const y = p.at[1] * 10;
    if (method === 'termica') {
      if (rise < 0.5) return null;
      return (
        <circle
          key={p.ref}
          cx={x}
          cy={y}
          r={18 + Math.min(rise, 120) * 0.5}
          fill={iron(rise / 90)}
          opacity={Math.min(1, 0.35 + rise / 40)}
          filter={`url(#${blur})`}
        />
      );
    }
    if (method === 'breu')
      return temps[i]! >= ROSIN_MELT ? (
        <circle
          key={p.ref}
          cx={x}
          cy={y}
          r={22}
          className="placa27__fumaca"
          filter={`url(#${blur})`}
        />
      ) : null;
    return temps[i]! >= ALCOHOL_DRY ? (
      <circle
        key={p.ref}
        cx={x}
        cy={y}
        r={10 + Math.min(temps[i]! - ALCOHOL_DRY, 40)}
        fill="#14313a"
        filter={`url(#${blur})`}
      />
    ) : null;
  });

  const under = (
    <>
      <defs>
        <filter id={blur} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      {method === 'termica' && (
        <rect x={0} y={0} width={700} height={380} rx={28} fill="#1b0f3a" opacity={0.75} />
      )}
      {method === 'breu' && (
        <rect x={0} y={0} width={700} height={380} rx={28} fill="#d9b25a" opacity={0.28} />
      )}
      {method === 'alcool' && (
        <rect x={0} y={0} width={700} height={380} rx={28} fill="#9fd6ff" opacity={0.25} />
      )}
      {method !== 'breu' && marks}
    </>
  );

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Caça ao curto</p>
        <h3 className="lw__title" id={titleId}>
          A linha VDD_MAIN está em curto. Qual peça é?
        </h3>
        <p className="lw__lead">
          A fonte entra pelo capacitor C1. Comece com pouca tensão e pouca corrente, observe a placa
          e suba a corrente aos poucos. Toque numa peça para ler a tensão nela e para retirá-la.
        </p>
      </div>
      <div className="lw__body">
        <p className="m27__card" data-resistencia>
          {fixed
            ? 'Resistência da VDD_MAIN para o terra, placa sem fonte: OL na escala de 200 Ω. A linha voltou ao normal.'
            : `Resistência da VDD_MAIN para o terra, placa sem fonte: ${formatNumber(f.ohms, 2)} Ω. É um curto.`}
        </p>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Tensão ajustada</span>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={volts}
              onChange={(e) => setVolts(Number(e.target.value))}
            />
            <output>{formatNumber(volts, 1)} V</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Limite de corrente</span>
            <input
              type="range"
              min={0.1}
              max={3}
              step={0.1}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            />
            <output>{formatNumber(limit, 1)} A</output>
          </label>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Como olhar a placa</legend>
          <div className="lw__choices">
            {METHODS.map((m) => (
              <label key={m.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-metodo`}
                  checked={method === m.id}
                  onChange={() => setMethod(m.id)}
                />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="m27__fonte">
          <div className="m27__visores">
            <div className="m27__visor">
              <small>tensão</small>
              <b data-tensao>{display(on && !fixed ? inj.volts : on ? volts : 0, 2)} V</b>
            </div>
            <div className="m27__visor m27__visor--a">
              <small>corrente</small>
              <b data-corrente>{display(on && !fixed ? inj.amps : 0, 2)} A</b>
            </div>
            {on && !fixed && inj.limiting && (
              <span className="m27__cc" data-cc>
                CC
              </span>
            )}
            <button type="button" className="lw__btn lw__btn--primary" onClick={toggle}>
              {on ? 'Desligar a fonte' : 'Ligar a fonte'}
            </button>
          </div>
          {method === 'termica' && (
            <p className="m27__escala">
              <span aria-hidden="true" />
              Ponto mais quente: <strong data-maxima>{formatNumber(hottest, 0)} °C</strong>
            </p>
          )}
        </div>
        <div className="m27__grid">
          <PlacaSvg
            label={`Placa de estudo vista de cima${method === 'termica' ? ' pela câmera térmica' : method === 'breu' ? ', coberta de vapor de breu' : ', molhada de álcool isopropílico'}. Ponto mais quente: ${formatNumber(hottest, 0)} °C.`}
            selected={ref}
            net="VDD_MAIN"
            onSelect={setRef}
            removed={removed}
            under={under}
            over={method === 'breu' ? marks : undefined}
          />
          <div className="m27__card" aria-live="polite">
            {selected ? (
              <>
                <h4>
                  {selected.ref}: {selected.name}
                </h4>
                {k >= 0 ? (
                  <>
                    <p>
                      Tensão na peça:{' '}
                      <strong className="m27__mono" data-mv>
                        {on && !fixed ? `${formatNumber(inj.node[k]! * 1000, 1)} mV` : '0 mV'}
                      </strong>
                    </p>
                    <p>Temperatura: {formatNumber(temps[k]!, 0)} °C</p>
                    {SHORT_CANDIDATES.includes(selected.ref) && (
                      <button type="button" className="lw__btn" onClick={remove}>
                        Retirar {selected.ref} com ar quente
                      </button>
                    )}
                    {!SHORT_CANDIDATES.includes(selected.ref) && (
                      <p>Esta peça não costuma ser a causa do curto: siga procurando.</p>
                    )}
                  </>
                ) : (
                  <p>Esta peça não está na VDD_MAIN.</p>
                )}
              </>
            ) : (
              <p>Toque numa peça destacada para medir a tensão nela.</p>
            )}
          </div>
        </div>
        <div role="status">
          {hottest > TOO_HOT && (
            <p className="lw__status lw__status--danger">
              Passou de {TOO_HOT} °C. Desligue: corrente demais pode descolar a ilha, empolar a
              placa ou espalhar o curto.
            </p>
          )}
          {volts > 3.85 && !fixed && (
            <p className="lw__status lw__status--warn">
              Acima da tensão da linha. Enquanto há curto a tensão fica baixa, mas se o curto abrir
              de repente, os {formatNumber(volts, 1)} V chegam a todas as peças da linha.
            </p>
          )}
          {lastRemoved &&
            (fixed ? (
              <p className="lw__status lw__status--ok" data-resolvido>
                <strong>Achou.</strong> Sem o {short}, a VDD_MAIN não tem mais curto. Coloque um
                capacitor novo, do mesmo valor e tamanho, e meça de novo antes de ligar.
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                O {lastRemoved} estava bom: o curto continua. Toda peça retirada sem necessidade é
                mais calor na placa e mais uma solda para refazer.
              </p>
            ))}
        </div>
        <div className="lw__controls">
          <button type="button" className="lw__btn" onClick={newBoard}>
            Outra placa
          </button>
        </div>
      </div>
    </section>
  );
}
