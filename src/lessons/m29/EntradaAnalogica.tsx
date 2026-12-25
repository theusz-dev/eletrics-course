/*
 * Lesson 29.2: from the level of the tank to the number in the program,
 * with 4–20 mA or 0–10 V, and what a broken wire looks like in each.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { CARDS, chain, LEVEL_MAX, resolution, type Signal } from './analogico';
import { Check, Choices, Head, Readout, Slider } from './ui';
import '../m00/widget.css';
import './m29.css';

export default function EntradaAnalogica() {
  const titleId = useId();
  const [level, setLevel] = useState(2);
  const [signal, setSignal] = useState<Signal>('corrente');
  const [cardId, setCardId] = useState(CARDS[1]!.id);
  const [broken, setBroken] = useState(false);
  const card = CARDS.find((c) => c.id === cardId)!;
  const r = chain(level, { signal, broken }, card);
  const fill = Math.min(1, level / LEVEL_MAX);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Entrada analógica"
        title="Do nível da caixa ao número no programa"
        lead="Um transmissor mede de 0 a 4 m de água e manda o sinal ao cartão de entrada do CLP, que converte em contagens. O programa escalona as contagens de volta para metros."
      />
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <Slider
            label="Nível real da água"
            value={level}
            min={0}
            max={4}
            step={0.05}
            unit="m"
            decimals={2}
            onChange={setLevel}
          />
          <Choices
            legend="Sinal"
            value={signal}
            options={[
              { value: 'corrente', label: '4 a 20 mA' },
              { value: 'tensao', label: '0 a 10 V' },
            ]}
            onChange={setSignal}
          />
          <Choices
            legend="Cartão de entrada"
            value={cardId}
            options={CARDS.map((c) => ({ value: c.id, label: c.label }))}
            onChange={setCardId}
          />
          <Check label="Romper o fio do transmissor" checked={broken} onChange={setBroken} />
        </div>
        <div className="m29__cadeia">
          <svg
            viewBox="0 0 120 160"
            className="m29__tanque"
            role="img"
            aria-label={`Caixa com ${formatNumber(level, 2)} m de água`}
          >
            <rect x="20" y="10" width="80" height="140" rx="6" className="m29__tanque-corpo" />
            <rect
              x="22"
              y={12 + 136 * (1 - fill)}
              width="76"
              height={136 * fill}
              rx="4"
              className="m29__tanque-agua"
            />
            <line x1="60" y1="2" x2="60" y2="20" className="m29__tanque-fio" />
          </svg>
          <div className="m29__readouts">
            <Readout label="No fio" data="sinal">
              {signal === 'corrente'
                ? `${formatNumber(r.value, 2)} mA`
                : `${formatNumber(r.value, 2)} V`}
            </Readout>
            {signal === 'corrente' && (
              <Readout label="No resistor de 250 Ω">{formatNumber(r.shuntVolts, 2)} V</Readout>
            )}
            <Readout label="Contagens" data="contagens">
              {formatNumber(r.raw, 0)}
            </Readout>
            <Readout label="O programa lê" data="nivel">
              {r.fault ? 'FALHA' : `${formatNumber(r.level, 3)} m`}
            </Readout>
          </div>
        </div>
        <p className="lw__formula">
          {signal === 'corrente'
            ? `nível = (I − 4 mA) ÷ 16 mA × 4 m · resolução ≈ ${formatNumber(resolution(signal, card) * 1000, 2)} mm por contagem`
            : `nível = U ÷ 10 V × 4 m · resolução ≈ ${formatNumber(resolution(signal, card) * 1000, 2)} mm por contagem`}
        </p>
        <div role="status">
          {broken &&
            (r.fault ? (
              <p className="lw__status lw__status--ok">
                0 mA está abaixo de 3,6 mA: o programa sabe que é defeito, não caixa vazia, e pode
                alarmar e travar a bomba no seguro.
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                Fio rompido e o programa lê 0 m: a caixa parece vazia. Uma bomba comandada por esse
                nível ligaria e transbordaria a caixa.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
