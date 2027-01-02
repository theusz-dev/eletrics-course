/*
 * Lesson 38.2: three documents of a fictitious chip and four questions whose
 * answers are in one of them. The student opens the right document and
 * finds the number.
 */
import { useId, useState } from 'react';
import {
  CR1_BITS,
  ERRATA,
  PINS,
  REGISTER_MAP,
  TASKS,
  USART2_BASE,
  checkTask,
  type Task,
} from './manual';
import { formatAddress } from '../embarcados/memoria';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

type Doc = 'datasheet' | 'manual' | 'errata';

const DOCS: readonly { id: Doc; label: string }[] = [
  { id: 'datasheet', label: 'Datasheet' },
  { id: 'manual', label: 'Manual de referência' },
  { id: 'errata', label: 'Errata' },
];

const h = (n: number, d = 2) => '0x' + n.toString(16).toUpperCase().padStart(d, '0');

function DocView({ doc }: { doc: Doc }) {
  if (doc === 'datasheet')
    return (
      <div className="m38__doc" data-doc="datasheet">
        <h4>Datasheet · Tabela 9: funções dos pinos (encapsulamento de 64 pinos)</h4>
        <p>
          O datasheet diz o que o chip tem e o que cada pino faz, com os limites elétricos. Não traz
          os registradores.
        </p>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="Tabela (role para o lado se precisar)"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th>Pino</th>
                <th>Nº no encapsulamento</th>
                <th>Funções (AF = função alternativa)</th>
              </tr>
            </thead>
            <tbody>
              {PINS.map((p) => (
                <tr key={p.pin}>
                  <td>{p.pin}</td>
                  <td className="emb__num">{p.pkg}</td>
                  <td>{p.funcs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Corrente máxima por pino: 25 mA. Tensão de alimentação: 1,8 a 3,6 V.</p>
      </div>
    );
  if (doc === 'manual')
    return (
      <div className="m38__doc" data-doc="manual">
        <h4>Manual de referência · 30.6: registradores da USART</h4>
        <p>
          Mapa de memória (seção 2.3): USART2 em{' '}
          <span className="emb__mono">{formatAddress(USART2_BASE)}</span>. Os endereços abaixo são
          offsets a partir da base.
        </p>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="Tabela (role para o lado se precisar)"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th>Offset</th>
                <th>Registrador</th>
                <th>Valor de reset</th>
                <th>Conteúdo</th>
              </tr>
            </thead>
            <tbody>
              {REGISTER_MAP.map((r) => (
                <tr key={r.name}>
                  <td className="emb__num">{h(r.offset)}</td>
                  <td className="emb__mono">{r.name}</td>
                  <td className="emb__num">{h(r.reset, 8)}</td>
                  <td>{r.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>USART_CR1</strong>, bits usados (os outros são reservados e ficam como estão):
        </p>
        <div
          className="emb__scroll"
          tabIndex={0}
          role="region"
          aria-label="Tabela (role para o lado se precisar)"
        >
          <table className="emb__table">
            <thead>
              <tr>
                <th>Bit</th>
                <th>Nome</th>
                <th>Função</th>
              </tr>
            </thead>
            <tbody>
              {CR1_BITS.map((b) => (
                <tr key={b.name}>
                  <td className="emb__num">{b.bits}</td>
                  <td className="emb__mono">{b.name}</td>
                  <td>{b.what}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Taxa de transmissão (30.3.4), com OVER8 = 0: USARTDIV = f<sub>ck</sub> / (16 × taxa). A
          parte inteira vai em DIV_Mantissa; a parte fracionária vezes 16, arredondada, em
          DIV_Fraction.
        </p>
      </div>
    );
  return (
    <div className="m38__doc" data-doc="errata">
      <h4>Errata · Tabela 3: limitações da USART</h4>
      <p>
        <strong>
          {ERRATA.id} {ERRATA.title}
        </strong>
      </p>
      <p>Revisões afetadas: {ERRATA.affected.join(' e ')}.</p>
      <p>{ERRATA.text}</p>
      <p>A revisão do silício está gravada no chip, na linha abaixo do nome.</p>
    </div>
  );
}

function TaskCard({ task, n, onSolved }: { task: Task; n: number; onSolved: () => void }) {
  const inputId = useId();
  const [text, setText] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [state, setState] = useState<'nova' | 'errada' | 'certa'>('nova');
  function check(value: string | number) {
    const ok = checkTask(task, value);
    setState(ok ? 'certa' : 'errada');
    if (ok) onSolved();
  }
  return (
    <div className="m38__task" data-tarefa={task.id} data-estado={state}>
      <p>
        <strong>{n}.</strong> {task.prompt}
      </p>
      {task.kind === 'hex' ? (
        <form
          className="m38__row"
          onSubmit={(e) => {
            e.preventDefault();
            check(text);
          }}
        >
          <label className="lw__sr" htmlFor={inputId}>
            Resposta da pergunta {n}
          </label>
          <input
            id={inputId}
            className="emb__mono m38__input"
            value={text}
            placeholder="0x..."
            spellCheck={false}
            autoComplete="off"
            disabled={state === 'certa'}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="lw__btn" disabled={state === 'certa'}>
            Conferir
          </button>
        </form>
      ) : (
        <fieldset className="lw__group">
          <legend className="lw__sr">Resposta da pergunta {n}</legend>
          <div className="lw__choices lw__choices--stack">
            {task.options!.map((o, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`tarefa-${task.id}`}
                  checked={choice === i}
                  disabled={state === 'certa'}
                  onChange={() => {
                    setChoice(i);
                    check(i);
                  }}
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {state === 'errada' && (
        <p className="lw__status lw__status--warn" aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />
          Ainda não. Pista: {task.hint}
        </p>
      )}
      {state === 'certa' && (
        <p className="lw__status lw__status--ok" aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />
          Certo. {task.explain}
        </p>
      )}
    </div>
  );
}

export default function CacaAoRegistrador() {
  const titleId = useId();
  const [doc, setDoc] = useState<Doc>('datasheet');
  const [solved, setSolved] = useState<ReadonlySet<string>>(new Set());
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Documentação</p>
        <h3 className="lw__title" id={titleId}>
          Caça ao registrador
        </h3>
        <p className="lw__lead">
          Trechos dos três documentos de um chip fictício, no formato dos reais. Cada pergunta tem a
          resposta em um deles: abra o documento certo e encontre.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Documento aberto">
          {DOCS.map((d) => (
            <button
              key={d.id}
              type="button"
              className="lw__btn"
              aria-pressed={doc === d.id}
              onClick={() => setDoc(d.id)}
            >
              {d.label}
            </button>
          ))}
        </div>
        <DocView doc={doc} />
        {TASKS.map((t, i) => (
          <TaskCard
            key={t.id}
            task={t}
            n={i + 1}
            onSolved={() => setSolved((s) => new Set(s).add(t.id))}
          />
        ))}
        <p className="lw__note" data-acertos={solved.size}>
          Respondidas: {solved.size} de {TASKS.length}
        </p>
      </div>
    </section>
  );
}
