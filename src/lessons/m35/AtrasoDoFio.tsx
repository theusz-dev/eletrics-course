/*
 * Lesson 35.7: how long a signal takes to cross a wire on a chip. Choose the
 * metal layer and the length; compare the wire delay with a gate delay.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  GATE_DELAY,
  LAYERS,
  findLayer,
  resistivity,
  wireCapacitance,
  wireDelay,
  wireResistance,
} from './interconexao';
import { Numero, Select } from './ui';
import '../m00/widget.css';
import './m35.css';

export default function AtrasoDoFio() {
  const titleId = useId();
  const [layerId, setLayerId] = useState('local');
  const [logL, setLogL] = useState(-4); // 100 µm
  const layer = findLayer(layerId);
  const length = Number((10 ** logL).toPrecision(2));
  const delay = wireDelay(layer, length);
  const ratio = delay / GATE_DELAY;
  const state = ratio > 10 ? 'lento' : ratio > 1 ? 'atencao' : 'ok';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Fios do chip</p>
        <h3 className="lw__title" id={titleId}>
          Quanto demora atravessar um fio
        </h3>
        <p className="lw__lead">
          O fio é um resistor e um capacitor espalhados pelo caminho. Dobre o comprimento e veja o
          atraso quadruplicar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <Select
            label="Camada de metal"
            value={layerId}
            options={LAYERS.map((l) => ({ value: l.id, label: l.label }))}
            onChange={setLayerId}
          />
          <label className="lw__group">
            <span className="lw__legend">Comprimento do fio</span>
            <input
              type="range"
              min={-6}
              max={-2}
              step={0.05}
              value={logL}
              aria-valuetext={formatSI(length, 'm', 2)}
              onChange={(e) => setLogL(Number(e.target.value))}
            />
            <output>{formatSI(length, 'm', 2)}</output>
          </label>
        </div>
        <div className="m35__numeros">
          <Numero label="Seção do fio">
            {formatSI(layer.w, 'm', 2)} × {formatSI(layer.t, 'm', 2)}
          </Numero>
          <Numero label="Resistividade efetiva">
            {formatNumber(resistivity(layer.w) * 1e8, 1)} µΩ·cm
          </Numero>
          <Numero label="Resistência">{formatSI(wireResistance(layer, length), 'Ω', 2)}</Numero>
          <Numero label="Capacitância">{formatSI(wireCapacitance(length), 'F', 2)}</Numero>
          <Numero label="Atraso do fio" data="atraso">
            {formatSI(delay, 's', 2)}
          </Numero>
          <Numero label="Em atrasos de uma porta (10 ps)">
            {ratio < 0.01 ? 'menos de 0,01' : formatNumber(ratio, ratio < 10 ? 2 : 0)}
          </Numero>
        </div>
        <div role="status" data-fio={state}>
          {state === 'lento' ? (
            <p className="lw__status lw__status--danger">
              O fio demora mais de dez portas. Fios longos assim sobem para as camadas grossas de
              cima ou ganham repetidores no caminho.
            </p>
          ) : state === 'atencao' ? (
            <p className="lw__status lw__status--warn">
              O fio já demora mais que uma porta: o projetista precisa contar com ele.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">Fio rápido: quem manda no tempo é a porta.</p>
          )}
        </div>
      </div>
    </section>
  );
}
