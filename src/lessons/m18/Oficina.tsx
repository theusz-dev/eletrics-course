/**
 * Lesson 18.10: three appliances on the bench, one after the other. For each
 * one the student finds the fault and then decides, with the quote in hand,
 * whether to repair, send to a technician or replace.
 */
import { useId, useState } from 'react';
import { APPLIANCES, type ApplianceId, type BenchFault } from './bancada';
import { Bancada } from './BancadaAparelho';
import { TV, type CheckFault } from './verificacoes';
import { DiagnosticoCase } from './Diagnostico';
import { decide, DECISIONS, JOBS, jobFault, LIMIT, type Decision, type Quote } from './orcamentos';
import '../m00/widget.css';
import './m18.css';

const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR')}`;

function explain(q: Quote): string {
  const share = `O conserto custa ${Math.round((100 * q.repair) / q.replace)} % de um novo`;
  switch (decide(q)) {
    case 'trocar':
      return `${share}, mais que o limite de ${LIMIT * 100} %. Encaminhe o aparelho velho para a reciclagem de eletrônicos.`;
    case 'tecnico':
      return `${share}, então vale a pena, mas o serviço pede habilitação e ferramenta que esta bancada não tem.`;
    default:
      return `${share} e o serviço cabe nesta bancada.`;
  }
}

function DecisionStep({ quote, onNext }: { quote: Quote; onNext: (right: boolean) => void }) {
  const id = useId();
  const [choice, setChoice] = useState<Decision | null>(null);
  const [done, setDone] = useState(false);
  const right = choice === decide(quote);
  return (
    <div className="oficina__decisao">
      <p>
        <strong>Orçamento do exercício:</strong> peça e mão de obra, {reais(quote.repair)}. Um
        aparelho novo parecido, {reais(quote.replace)}.
      </p>
      <fieldset className="lw__group">
        <legend className="lw__legend">O que você recomenda ao dono?</legend>
        <div className="lw__choices">
          {(Object.keys(DECISIONS) as Decision[]).map((d) => (
            <label key={d} className="lw__choice">
              <input
                type="radio"
                name={`${id}-decisao`}
                checked={choice === d}
                disabled={done}
                onChange={() => setChoice(d)}
              />
              {DECISIONS[d]}
            </label>
          ))}
        </div>
      </fieldset>
      {done ? (
        <>
          <p className="aparelho__resultado" data-decisao={right ? 'sim' : 'nao'}>
            <strong>
              {right ? 'Boa decisão.' : `Melhor: ${DECISIONS[decide(quote)].toLowerCase()}.`}
            </strong>{' '}
            {explain(quote)}
          </p>
          <div>
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => onNext(right)}
            >
              Continuar
            </button>
          </div>
        </>
      ) : (
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={choice === null}
            onClick={() => setDone(true)}
          >
            Dar a recomendação
          </button>
        </div>
      )}
    </div>
  );
}

export default function Oficina() {
  const id = useId();
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [faults, setFaults] = useState(0);
  const [decisions, setDecisions] = useState(0);

  const job = JOBS[index];
  if (!job)
    return (
      <section className="lw" aria-labelledby={`${id}-titulo`} data-oficina="fim">
        <header className="lw__head">
          <p className="lw__kicker">Oficina</p>
          <h3 id={`${id}-titulo`} className="lw__title">
            Bancada vazia
          </h3>
        </header>
        <div className="lw__body">
          <div className="lw__output" role="status">
            <p>
              Você acertou <strong>{faults} de 3</strong> defeitos e{' '}
              <strong>{decisions} de 3</strong> recomendações.
            </p>
          </div>
          <div>
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              onClick={() => {
                setRound(round + 1);
                setIndex(0);
                setFaults(0);
                setDecisions(0);
              }}
            >
              Receber outros três aparelhos
            </button>
          </div>
        </div>
      </section>
    );

  const fault = jobFault(index, round);
  const shared = {
    kicker: `Aparelho ${index + 1} de 3: ${job.name}`,
    onAnswer: (right: boolean) => right && setFaults((n) => n + 1),
    after: (
      <DecisionStep
        quote={job.quotes[fault.id]!}
        onNext={(right) => {
          if (right) setDecisions((n) => n + 1);
          setIndex(index + 1);
        }}
      />
    ),
  };
  return job.id === 'tv' ? (
    <DiagnosticoCase key={`${round}-tv`} bench={TV} fault={fault as CheckFault} {...shared} />
  ) : (
    <Bancada
      key={`${round}-${job.id}`}
      appliance={APPLIANCES[job.id as ApplianceId]}
      fault={fault as BenchFault}
      {...shared}
    />
  );
}
