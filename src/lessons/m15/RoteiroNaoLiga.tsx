/*
 * Lesson 15.4: the guided case "a placa não liga". One stage at a time, the
 * student picks an action and sees what really happens; the right one moves
 * on. Every action goes into the service log shown at the end, with the
 * count of wasted and unsafe moves. Model in ./roteiro.ts.
 */
import { useId, useState } from 'react';
import { STAGES, actionById, summarize, type ActionKind, type LogEntry } from './roteiro';
import '../m00/widget.css';
import './m15.css';

const KIND_LABEL: Record<ActionKind, string> = {
  certo: 'Bom passo',
  informa: 'Informa, mas não avança',
  desperdicio: 'Desperdício',
  perigo: 'Perigoso',
};

export default function RoteiroNaoLiga() {
  const id = useId();
  const [stage, setStage] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const done = stage >= STAGES.length;
  const current = STAGES[Math.min(stage, STAGES.length - 1)]!;
  const action = picked ? actionById(current, picked) : null;
  const summary = summarize(log);

  const pick = (actionId: string) => {
    const a = actionById(current, actionId);
    setPicked(actionId);
    setLog((l) => [...l, { stage: current.id, action: a.label, kind: a.kind }]);
  };
  const advance = () => {
    setPicked(null);
    setStage((s) => s + 1);
  };
  const restart = () => {
    setStage(0);
    setPicked(null);
    setLog([]);
  };

  return (
    <section className="lw roteiro" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Caso guiado</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          A placa que não liga
        </h3>
        <p className="lw__lead">
          Você é o técnico. Em cada etapa, escolha o que fazer e veja o que acontece. As escolhas
          ficam no registro do atendimento.
        </p>
      </header>
      <div className="lw__body">
        <ol className="roteiro__etapas" aria-label="Etapas do diagnóstico">
          {STAGES.map((s, i) => (
            <li
              key={s.id}
              data-feita={i < stage ? '' : undefined}
              data-atual={i === stage ? '' : undefined}
            >
              <span className="lw__sr">
                Etapa {i + 1}
                {i < stage ? ', concluída' : i === stage ? ', atual' : ''}
              </span>
            </li>
          ))}
        </ol>
        {done ? (
          <div className="lw__output" aria-live="polite">
            <p className="lw__value-label">Atendimento concluído</p>
            <p className="roteiro__resumo">
              {summary.steps} ações:{' '}
              {summary.steps - summary.informative - summary.wasted - summary.dangerous} no caminho
              certo, {summary.informative} só informativas, {summary.wasted} de desperdício e{' '}
              {summary.dangerous} perigosas.
            </p>
            <p className="lw__note">
              {summary.wasted + summary.dangerous === 0
                ? 'Diagnóstico limpo: nenhuma peça trocada no chute e nenhum atalho perigoso.'
                : 'Refaça tentando chegar ao fim sem desperdício nem atalho perigoso.'}
            </p>
            <details className="roteiro__registro">
              <summary>Registro do atendimento</summary>
              <ol>
                {log.map((e, i) => (
                  <li key={i} data-kind={e.kind}>
                    {e.action} <em>({KIND_LABEL[e.kind].toLowerCase()})</em>
                  </li>
                ))}
              </ol>
            </details>
            <div>
              <button type="button" className="lw__btn lw__btn--primary" onClick={restart}>
                Começar de novo
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="roteiro__situacao">
              <strong>
                Etapa {stage + 1} de {STAGES.length}.
              </strong>{' '}
              {current.situation}
            </p>
            <fieldset className="lw__group">
              <legend className="lw__legend">{current.question}</legend>
              <div className="lw__choices lw__choices--stack">
                {current.actions.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="lw__btn roteiro__acao"
                    disabled={action?.kind === 'certo'}
                    aria-pressed={picked === a.id}
                    onClick={() => pick(a.id)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="lw__output" aria-live="polite">
              {action ? (
                <>
                  <p
                    className="roteiro__retorno"
                    data-ok={action.kind === 'certo' ? '' : undefined}
                    data-erro={
                      action.kind === 'perigo' || action.kind === 'desperdicio' ? '' : undefined
                    }
                  >
                    <strong>{KIND_LABEL[action.kind]}.</strong>
                  </p>
                  <p>{action.result}</p>
                  {action.kind === 'certo' ? (
                    <div>
                      <button type="button" className="lw__btn lw__btn--primary" onClick={advance}>
                        {stage + 1 < STAGES.length ? 'Próxima etapa' : 'Fechar o atendimento'}
                      </button>
                    </div>
                  ) : (
                    <p className="lw__note">Escolha outra ação.</p>
                  )}
                </>
              ) : (
                <p className="lw__note">Ações registradas até agora: {log.length}</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
