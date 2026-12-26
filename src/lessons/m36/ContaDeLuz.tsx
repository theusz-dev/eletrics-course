/*
 * Lesson 36.9: read the meter and build the bill: consumption, minimum of
 * the connection, tariff flag, taxes and where each real goes.
 */
import { useId, useState, type CSSProperties } from 'react';
import { formatMoney, formatNumber } from '../m00/formato';
import {
  bill,
  CONNECTIONS,
  FLAGS,
  ICMS,
  PIS_COFINS,
  pricePerKwh,
  TARIFF,
  type Connection,
  type Flag,
} from './conta';
import '../m00/widget.css';
import './m36.css';

const SPLIT = [
  { id: 'energia', label: 'Geração da energia', color: '#5ad08a' },
  { id: 'transmissao', label: 'Transmissão', color: '#ffb84a' },
  { id: 'distribuicao', label: 'Distribuição', color: '#8ab4ff' },
  { id: 'encargos', label: 'Encargos do setor', color: '#c58af0' },
  { id: 'tributos', label: 'ICMS e PIS/COFINS', color: '#ff6a4a' },
] as const;

export default function ContaDeLuz() {
  const titleId = useId();
  const [previous, setPrevious] = useState(12_345);
  const [current, setCurrent] = useState(12_545);
  const [connection, setConnection] = useState<Connection>('bi');
  const [flag, setFlag] = useState<Flag>('amarela');
  const b = bill({ previous, current, connection, flag });
  const sum = b.total - b.cip;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Conta de luz</p>
        <h3 className="lw__title" id={titleId}>
          Do medidor até o valor da conta
        </h3>
        <p className="lw__lead">
          Digite as duas leituras do medidor e escolha o tipo de ligação e a bandeira do mês. Tarifa
          típica de {formatMoney(TARIFF)} por kWh, sem impostos.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Leitura anterior (kWh)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={previous}
              onChange={(e) => setPrevious(Number(e.target.value))}
            />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Leitura atual (kWh)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={current}
              onChange={(e) => setCurrent(Number(e.target.value))}
            />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Tipo de ligação</span>
            <select
              value={connection}
              onChange={(e) => setConnection(e.target.value as Connection)}
            >
              {CONNECTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} (mínimo de {c.minimum} kWh)
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Bandeira tarifária</span>
            <select value={flag} onChange={(e) => setFlag(e.target.value as Flag)}>
              {FLAGS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                  {f.per100 ? ` (+${formatMoney(f.per100)} a cada 100 kWh)` : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ol className="m36__passos">
          <li>
            <span>Consumo do mês (atual − anterior)</span>
            <span data-consumo>{formatNumber(b.consumption, 0)} kWh</span>
          </li>
          <li>
            <span>
              Faturado
              {b.billed > b.consumption ? ' (mínimo da ligação: custo de disponibilidade)' : ''}
            </span>
            <span>{formatNumber(b.billed, 0)} kWh</span>
          </li>
          <li>
            <span>Energia na tarifa, sem impostos</span>
            <span>{formatMoney(b.energy)}</span>
          </li>
          <li>
            <span>Bandeira, sem impostos</span>
            <span>{formatMoney(b.flag)}</span>
          </li>
          <li>
            <span>
              ICMS ({formatNumber(ICMS * 100, 0)} %) e PIS/COFINS (
              {formatNumber(PIS_COFINS * 100, 0)} %), por dentro
            </span>
            <span>{formatMoney(b.taxes)}</span>
          </li>
          <li>
            <span>Contribuição de iluminação pública</span>
            <span>{formatMoney(b.cip)}</span>
          </li>
          <li>
            <strong>Total</strong>
            <strong data-total>{formatMoney(b.total)}</strong>
          </li>
        </ol>
        <p className="m36__card" role="status">
          <span>
            Cada kWh saiu, na média, por <strong>{formatMoney(pricePerKwh(b))}</strong> com impostos
            e bandeira, sem contar a iluminação pública.
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Para onde vai o dinheiro (sem a iluminação pública)</span>
          <div className="m36__barra" aria-hidden="true">
            {SPLIT.map((p) => (
              <span
                key={p.id}
                style={{ width: `${(b.split[p.id] / sum) * 100}%`, background: p.color }}
              />
            ))}
          </div>
          <p className="m36__legenda">
            {SPLIT.map((p) => (
              <span key={p.id} style={{ '--cor': p.color } as CSSProperties}>
                {p.label}: {formatMoney(b.split[p.id])} (
                {formatNumber((b.split[p.id] / sum) * 100, 0)} %)
              </span>
            ))}
          </p>
        </div>
        <p className="lw__note">
          Valores típicos: a tarifa, o ICMS, o PIS/COFINS e a iluminação pública mudam por
          distribuidora, estado e mês. Bandeiras com os valores de 2025. A divisão segue a média
          publicada pela associação das distribuidoras.
        </p>
      </div>
    </section>
  );
}
