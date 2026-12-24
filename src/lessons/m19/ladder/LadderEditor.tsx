/*
 * The Ladder editor: pick a contact or an output, then act on it with the
 * buttons under its rung. Controlled by `program` / `onChange`; keeps its own
 * selection and undo history (give it a `key` to reset them).
 */
import { useEffect, useId, useRef, useState } from 'react';
import {
  MAX_OUTPUTS,
  MAX_RUNGS,
  addFirstContact,
  addOutput,
  addParallel,
  addRung,
  addSeries,
  find,
  moveRung,
  remove,
  removeRung,
  setContact,
  setOutput,
  warnings,
  type Edit,
} from './edit';
import { RungView, type ViewContext } from './LadderView';
import {
  CONTACT_TAGS,
  tagsFor,
  type Contact,
  type Output,
  type OutputType,
  type PlcState,
  type Power,
  type Program,
} from './program';

const OUTPUT_TYPES: { id: OutputType; label: string }[] = [
  { id: 'coil', label: 'Bobina ( )' },
  { id: 'set', label: 'Set (S)' },
  { id: 'reset', label: 'Reset (R)' },
  { id: 'ton', label: 'Temporizador TON' },
  { id: 'ctu', label: 'Contador CTU' },
];

function TagSelect({
  label,
  value,
  tags,
  symbols,
  onChange,
}: {
  label: string;
  value: string;
  tags: readonly string[];
  symbols: Record<string, string>;
  onChange: (tag: string) => void;
}) {
  return (
    <label className="lw__field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {tags.map((tag) => (
          <option key={tag} value={tag}>
            {symbols[tag] ? `${tag} · ${symbols[tag]}` : tag}
          </option>
        ))}
      </select>
    </label>
  );
}

export interface LadderEditorProps {
  program: Program;
  onChange: (program: Program) => void;
  power: Record<string, Power>;
  state?: PlcState;
  symbols: Record<string, string>;
}

export function LadderEditor({ program, onChange, power, state, symbols }: LadderEditorProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState<Program[]>([]);
  const focus = useRef<string | null>(null);

  const found = selected ? find(program, selected) : null;
  // New contacts start on the first address of the exercise.
  const tag = Object.keys(symbols).find((t) => t.startsWith('I')) ?? 'I0';

  useEffect(() => {
    if (!focus.current) return;
    root.current?.querySelector<HTMLElement>(`[data-node="${focus.current}"]`)?.focus();
    focus.current = null;
  }, [program]);

  const apply = (edit: Edit) => {
    if (edit.program !== program) {
      setHistory((h) => [...h.slice(-40), program]);
      onChange(edit.program);
    }
    setSelected(edit.selected);
    if (edit.selected !== selected) focus.current = edit.selected;
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    onChange(last);
  };

  const ctx: ViewContext = {
    power,
    state,
    symbols,
    selected,
    onSelect: (node) => setSelected((s) => (s === node ? null : node)),
  };

  const panel = () => {
    if (!found) return null;
    if (found.type === 'output') {
      const o: Output = found.output;
      return (
        <>
          <p className="lad-panel__title">Saída selecionada</p>
          <div className="lad-panel__fields">
            <label className="lw__field">
              <span>Tipo</span>
              <select
                value={o.type}
                onChange={(e) =>
                  apply(setOutput(program, o.id, { type: e.target.value as OutputType }))
                }
              >
                {OUTPUT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <TagSelect
              label="Endereço"
              value={o.tag}
              tags={tagsFor(o.type)}
              symbols={symbols}
              onChange={(t) => apply(setOutput(program, o.id, { tag: t }))}
            />
            {(o.type === 'ton' || o.type === 'ctu') && (
              <label className="lw__field">
                <span>{o.type === 'ton' ? 'Tempo (PT), em segundos' : 'Contagem (PV)'}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={o.type === 'ton' ? 0.5 : 1}
                  max={o.type === 'ton' ? 60 : 999}
                  step={o.type === 'ton' ? 0.5 : 1}
                  value={o.preset}
                  onChange={(e) =>
                    e.target.value !== '' &&
                    apply(setOutput(program, o.id, { preset: Number(e.target.value) }))
                  }
                />
              </label>
            )}
            {o.type === 'ctu' && (
              <TagSelect
                label="Reset (R)"
                value={o.resetTag ?? 'I0'}
                tags={CONTACT_TAGS}
                symbols={symbols}
                onChange={(t) => apply(setOutput(program, o.id, { resetTag: t }))}
              />
            )}
          </div>
          <div className="lad-panel__buttons">
            <button type="button" className="lw__btn" onClick={() => apply(remove(program, o.id))}>
              Apagar saída
            </button>
            <button type="button" className="lw__btn" onClick={() => setSelected(null)}>
              Fechar
            </button>
          </div>
        </>
      );
    }
    const { node, parent } = found;
    const block = node.kind !== 'contact';
    return (
      <>
        <p className="lad-panel__title">
          {block
            ? `Bloco selecionado (${node.kind === 'series' ? 'em série' : 'em paralelo'})`
            : 'Contato selecionado'}
        </p>
        {node.kind === 'contact' && (
          <div className="lad-panel__fields">
            <label className="lw__field">
              <span>Tipo</span>
              <select
                value={node.nc ? 'nf' : 'na'}
                onChange={(e) =>
                  apply(setContact(program, node.id, { nc: e.target.value === 'nf' }))
                }
              >
                <option value="na">Normalmente aberto (NA)</option>
                <option value="nf">Normalmente fechado (NF)</option>
              </select>
            </label>
            <TagSelect
              label="Endereço"
              value={(node as Contact).tag}
              tags={CONTACT_TAGS}
              symbols={symbols}
              onChange={(t) => apply(setContact(program, node.id, { tag: t }))}
            />
          </div>
        )}
        <div className="lad-panel__buttons">
          <button
            type="button"
            className="lw__btn"
            onClick={() => apply(addSeries(program, node.id, 'before', tag))}
          >
            + Série antes
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => apply(addSeries(program, node.id, 'after', tag))}
          >
            + Série depois
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => apply(addParallel(program, node.id, tag))}
          >
            + Paralelo
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={!parent}
            onClick={() => parent && setSelected(parent.id)}
          >
            Selecionar o bloco de fora
          </button>
          <button type="button" className="lw__btn" onClick={() => apply(remove(program, node.id))}>
            Apagar
          </button>
          <button type="button" className="lw__btn" onClick={() => setSelected(null)}>
            Fechar
          </button>
        </div>
      </>
    );
  };

  const notes = warnings(program);
  return (
    <div
      ref={root}
      className="lad-editor"
      onKeyDown={(e) => {
        const target = e.target as HTMLElement;
        if (!found || !target.dataset.node) return;
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          apply(remove(program, selected!));
        } else if (e.key === 'Escape') setSelected(null);
      }}
    >
      <p id={`${id}-help`} className="lw__note">
        Toque ou clique num contato ou numa saída para mudar, apagar ou acrescentar ao lado. No
        teclado: Tab anda, Enter seleciona, Delete apaga. O caminho com energia fica destacado.
      </p>
      <ol className="lad-list" aria-label="Programa Ladder" aria-describedby={`${id}-help`}>
        {program.rungs.map((rung, i) => (
          <li key={rung.id} className="lad-item">
            <div className="lad-item__head">
              <span>Degrau {i + 1}</span>
              <span className="lad-item__actions">
                <button
                  type="button"
                  className="lad-mini"
                  aria-label={`Acrescentar saída no degrau ${i + 1}`}
                  disabled={rung.outputs.length >= MAX_OUTPUTS}
                  onClick={() => apply(addOutput(program, rung.id))}
                >
                  + Saída
                </button>
                <button
                  type="button"
                  className="lad-mini"
                  aria-label={`Subir o degrau ${i + 1}`}
                  disabled={i === 0}
                  onClick={() => apply(moveRung(program, rung.id, -1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="lad-mini"
                  aria-label={`Descer o degrau ${i + 1}`}
                  disabled={i === program.rungs.length - 1}
                  onClick={() => apply(moveRung(program, rung.id, 1))}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="lad-mini"
                  aria-label={`Apagar o degrau ${i + 1}`}
                  onClick={() => apply(removeRung(program, rung.id))}
                >
                  Apagar
                </button>
              </span>
            </div>
            <RungView
              rung={rung}
              number={i + 1}
              ctx={ctx}
              onAddContact={() => apply(addFirstContact(program, rung.id, tag))}
            />
            {found && found.rung.id === rung.id && (
              <div className="lad-panel" role="group" aria-label={`Edição do degrau ${i + 1}`}>
                {panel()}
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="lad-panel__buttons">
        <button
          type="button"
          className="lw__btn"
          disabled={program.rungs.length >= MAX_RUNGS}
          onClick={() => apply(addRung(program))}
        >
          + Degrau
        </button>
        <button type="button" className="lw__btn" disabled={history.length === 0} onClick={undo}>
          Desfazer
        </button>
      </div>
      {notes.length > 0 && (
        <div className="lw__status lw__status--warn" role="status">
          <span className="lw__status-dot" aria-hidden="true" />
          <span>{notes.join(' ')}</span>
        </div>
      )}
    </div>
  );
}
