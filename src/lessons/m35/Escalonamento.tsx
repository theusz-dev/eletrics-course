/*
 * Lesson 35.8: shrink the transistor by generations (×0,7 in size each)
 * under three regimes and watch what happens to the power density.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { REGIMES, scale, type Regime } from './escalonamento';
import { Numero } from './ui';
import '../m00/widget.css';
import './m35.css';

/** Power density of the starting chip (W/cm²), typical of a desktop CPU. */
const START = 50;

const fmt = (v: number) => (v >= 10 ? formatNumber(v, 0) : formatNumber(v, 2));

export default function Escalonamento() {
  const titleId = useId();
  const [gens, setGens] = useState(4);
  const [regime, setRegime] = useState<Regime>('dennard');
  const s = scale(gens, regime);
  const density = START * s.powerDensity;
  const state = density > 150 ? 'derrete' : density > 60 ? 'quente' : 'ok';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Escalonamento</p>
        <h3 className="lw__title" id={titleId}>
          Encolha o transistor e veja o calor
        </h3>
        <p className="lw__lead">
          Cada geração encolhe tudo para 70 % e cabe o dobro de transistores na mesma área. O que
          acontece com o calor depende da tensão e do clock.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Regra</legend>
          <div className="lw__choices lw__choices--stack">
            {REGIMES.map((r) => (
              <label key={r.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-regime`}
                  checked={regime === r.id}
                  onChange={() => setRegime(r.id)}
                />
                {r.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__group">
          <span className="lw__legend">Gerações</span>
          <input
            type="range"
            min={0}
            max={8}
            step={1}
            value={gens}
            onChange={(e) => setGens(Number(e.target.value))}
          />
          <output>{gens}</output>
        </label>
        <div className="m35__numeros">
          <Numero label="Tamanho">× {fmt(s.size)}</Numero>
          <Numero label="Tensão">× {fmt(s.voltage)}</Numero>
          <Numero label="Clock">× {fmt(s.frequency)}</Numero>
          <Numero label="Potência por transistor">× {fmt(s.power)}</Numero>
          <Numero label="Transistores por área">× {fmt(s.density)}</Numero>
          <Numero label="Potência por área" data="densidade">
            × {fmt(s.powerDensity)}
          </Numero>
          <Numero label="Um chip que dissipava 50 W/cm²">{formatNumber(density, 0)} W/cm²</Numero>
        </div>
        <div role="status" data-calor={state}>
          {state === 'derrete' ? (
            <p className="lw__status lw__status--danger">
              Calor demais para um dissipador comum: mais de dez vezes a potência por área da boca
              de um fogão elétrico.{' '}
              {regime === 'tensao'
                ? 'Foi isso que parou a corrida do clock por volta de 2005.'
                : 'Por isso os chips de hoje deixam partes desligadas e baixam o clock quando esquentam.'}
            </p>
          ) : state === 'quente' ? (
            <p className="lw__status lw__status--warn">
              Esquenta a cada geração: o chip precisa de dissipadores maiores ou de desligar partes.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              O calor por área não sobe: mais transistores, mais rápidos, no mesmo dissipador.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
