/*
 * Lesson 33.6: a big plant trips on an 80 GW grid. Change the size of the
 * loss, the inertia of the spinning machines, the governors' droop, the
 * primary reserve and the secondary control (AGC); watch the frequency fall,
 * stop at the nadir and come back. Below 58,5 Hz the load shedding acts.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { DEFAULT_GRID, simulateFrequency } from './frequencia';
import { GraficoFrequencia } from './GraficoFrequencia';
import '../m00/widget.css';
import './m33.css';

export default function FrequenciaDaRede() {
  const titleId = useId();
  const [loss, setLoss] = useState(DEFAULT_GRID.loss);
  const [h, setH] = useState(DEFAULT_GRID.h);
  const [droop, setDroop] = useState(DEFAULT_GRID.droop);
  const [reserve, setReserve] = useState(DEFAULT_GRID.reserve);
  const [agc, setAgc] = useState(true);

  const run = useMemo(
    () => simulateFrequency({ loss, h, droop, reserve, agc }),
    [loss, h, droop, reserve, agc],
  );
  const state = run.shed > 0 ? 'corte' : run.nadir < 59.5 ? 'baixa' : 'ok';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Frequência da rede</p>
        <h3 className="lw__title" id={titleId}>
          Uma usina desarma: segure os 60 Hz
        </h3>
        <p className="lw__lead">
          Uma rede com 80 GW de carga perde uma usina de uma vez. Veja a frequência cair e voltar, e
          mude o que segura a queda.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Potência perdida</span>
            <input
              type="range"
              min={500}
              max={10000}
              step={100}
              value={loss}
              onChange={(e) => setLoss(Number(e.target.value))}
            />
            <output>{formatNumber(loss, 0)} MW</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Inércia H das máquinas</span>
            <input
              type="range"
              min={1}
              max={8}
              step={0.5}
              value={h}
              onChange={(e) => setH(Number(e.target.value))}
            />
            <output>{formatNumber(h, 1)} s</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Estatismo dos reguladores</span>
            <input
              type="range"
              min={0.02}
              max={0.1}
              step={0.01}
              value={droop}
              onChange={(e) => setDroop(Number(e.target.value))}
            />
            <output>{formatNumber(droop * 100, 0)} %</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Reserva girante</span>
            <input
              type="range"
              min={0.01}
              max={0.08}
              step={0.005}
              value={reserve}
              onChange={(e) => setReserve(Number(e.target.value))}
            />
            <output>
              {formatNumber(reserve * 100, 1)} % ({formatNumber(reserve * DEFAULT_GRID.load, 0)} MW)
            </output>
          </label>
        </div>
        <label className="lw__check">
          <input type="checkbox" checked={agc} onChange={(e) => setAgc(e.target.checked)} />
          Controle secundário (CAG) ligado
        </label>
        <GraficoFrequencia
          run={run}
          label={`Frequência nos ${formatNumber(DEFAULT_GRID.duration, 0)} s depois da perda de ${formatNumber(loss, 0)} MW: cai a ${formatNumber(run.nadir, 2)} Hz em ${formatNumber(run.nadirTime, 1)} s e termina em ${formatNumber(run.final, 2)} Hz.`}
        />
        <div className="m33__numeros">
          <p className="m33__numero">
            <span>Taxa de queda inicial</span>
            <strong data-rocof>{formatNumber(run.rocof, 2)} Hz/s</strong>
          </p>
          <p className="m33__numero">
            <span>Frequência mínima (nadir)</span>
            <strong data-nadir>{formatNumber(run.nadir, 2)} Hz</strong>
          </p>
          <p className="m33__numero">
            <span>No fim dos 2 minutos</span>
            <strong data-final>{formatNumber(run.final, 2)} Hz</strong>
          </p>
          <p className="m33__numero">
            <span>Estágios de corte de carga</span>
            <strong data-corte>{run.shed}</strong>
          </p>
        </div>
        <div role="status" data-estado={state}>
          {state === 'corte' ? (
            <p className="lw__status lw__status--danger">
              <strong>Corte de carga.</strong> A frequência passou de 58,5 Hz para baixo e{' '}
              {run.shed} {run.shed === 1 ? 'estágio' : 'estágios'} do alívio de carga{' '}
              {run.shed === 1 ? 'desligou' : 'desligaram'} cerca de {formatNumber(run.shed * 7, 0)}{' '}
              % do consumo, de propósito, para salvar o resto da rede.
            </p>
          ) : state === 'baixa' ? (
            <p className="lw__status lw__status--warn">
              <strong>Passou perto.</strong> O nadir de {formatNumber(run.nadir, 2)} Hz não chegou
              ao corte de carga, mas motores e proteções já sentem.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              A rede segurou: a frequência parou em {formatNumber(run.nadir, 2)} Hz e{' '}
              {agc
                ? 'o CAG a traz de volta para 60 Hz.'
                : 'ficou parada abaixo de 60 Hz, sem o CAG.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
