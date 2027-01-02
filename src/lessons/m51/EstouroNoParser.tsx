/*
 * Lesson 51.7: the NOME command of the lock's serial parser copies its
 * argument into char nome[8] on the stack. Send short and long names (or the
 * attacker's line), turn on the canary, the MPU or the fix, and watch the
 * stack frame.
 */
import { useId, useState, type FormEvent } from 'react';
import CodeListing from '../embarcados/CodeListing';
import MemoryView from '../embarcados/MemoryView';
import { ATAQUE, CORRIGIDO_C, VULNERAVEL_C, entradaBytes, executar } from './pilha';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const RUIM: readonly string[] = ['executou', 'desvio', 'hardfault'];
const PRESETS: readonly { nome: string; bytes: readonly number[] }[] = [
  { nome: 'JOANA', bytes: entradaBytes('JOANA') },
  { nome: 'FECHADURA', bytes: entradaBytes('FECHADURA') },
  { nome: '16 letras A', bytes: entradaBytes('A'.repeat(16)) },
  { nome: 'A linha do atacante', bytes: ATAQUE },
];

const mostrar = (b: readonly number[]) =>
  b.every((x) => x >= 32 && x < 127)
    ? String.fromCharCode(...b)
    : b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');

export default function EstouroNoParser() {
  const titleId = useId();
  const inputId = useId();
  const [texto, setTexto] = useState('');
  const [entrada, setEntrada] = useState<readonly number[]>(entradaBytes('JOANA'));
  const [corrigido, setCorrigido] = useState(false);
  const [canario, setCanario] = useState(false);
  const [mpu, setMpu] = useState(false);
  const q = executar(entrada, { corrigido, canario, mpu });

  function enviar(e: FormEvent) {
    e.preventDefault();
    setEntrada(entradaBytes(texto));
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Falhas de memória</p>
        <h3 className="lw__title" id={titleId}>
          O comando NOME e a pilha
        </h3>
        <p className="lw__lead">
          <code>NOME Joana</code> guarda o nome da fechadura num vetor de 8 bytes na pilha. Logo
          acima dele está o endereço para onde a função volta.
        </p>
      </div>
      <div className="lw__body">
        <form className="lw__controls" onSubmit={enviar}>
          <label className="lw__field" htmlFor={inputId}>
            <span className="lw__legend">Texto depois de NOME</span>
            <input
              id={inputId}
              type="text"
              value={texto}
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          <div className="emb__tabs">
            <button type="submit" className="lw__btn lw__btn--primary">
              Enviar
            </button>
            {PRESETS.map((p) => (
              <button
                key={p.nome}
                type="button"
                className="lw__btn"
                onClick={() => setEntrada(p.bytes)}
              >
                {p.nome}
              </button>
            ))}
          </div>
        </form>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={canario}
              onChange={(e) => setCanario(e.target.checked)}
            />
            Compilar com -fstack-protector-strong (canário)
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={mpu} onChange={(e) => setMpu(e.target.checked)} />
            MPU: RAM não executável
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={corrigido}
              onChange={(e) => setCorrigido(e.target.checked)}
            />
            Código corrigido
          </label>
        </div>
        <p className="lw__note">
          Chegou: <code data-entrada>{mostrar(entrada)}</code> ({entrada.length}{' '}
          {entrada.length === 1 ? 'byte' : 'bytes'}, mais o zero final)
        </p>
        <MemoryView
          cells={q.cells}
          label="Quadro da pilha da função cmd_nome"
          danger={q.corrompidos}
          alt={['canário', 'chamador']}
        />
        <p className="emb__legend">
          <span>Endereços baixos à esquerda. A pilha cresce para baixo; o vetor, para cima.</span>
        </p>
        <p
          className={`lw__status ${RUIM.includes(q.desfecho) ? 'lw__status--danger' : q.desfecho === 'ok' || q.desfecho === 'recusado' ? 'lw__status--ok' : 'lw__status--warn'}`}
          aria-live="polite"
          data-desfecho={q.desfecho}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {q.texto}
        </p>
        <CodeListing
          code={corrigido ? CORRIGIDO_C : VULNERAVEL_C}
          label={corrigido ? 'cmd_nome corrigida' : 'cmd_nome com a falha'}
          bad={corrigido ? [] : [3]}
          on={corrigido ? [4] : []}
        />
      </div>
    </section>
  );
}
