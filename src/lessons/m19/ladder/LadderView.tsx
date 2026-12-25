/*
 * Drawing of Ladder rungs with live power flow. Made of HTML, not SVG: each
 * contact and output is a real button, so the keyboard, touch and screen
 * readers work. Read-only when `onSelect` is absent.
 */
import { formatNumber } from '../../m00/formato';
import type { LadderNode, Output, PlcState, Power, Program, Rung } from './program';
import './ladder.css';

export interface ViewContext {
  power: Record<string, Power>;
  state?: PlcState;
  symbols: Record<string, string>;
  selected?: string | null;
  onSelect?: (id: string) => void;
}

const flag = (on: boolean | undefined) => (on ? 'true' : undefined);

function Wire({ on, grow }: { on?: boolean; grow?: boolean }) {
  return <span className={grow ? 'lad-wire lad-wire--grow' : 'lad-wire'} data-on={flag(on)} />;
}

const tag = (node: { tag: string }, symbol: string | undefined) =>
  symbol ? `${node.tag} ${symbol}` : node.tag;

function ContactCell({
  node,
  ctx,
}: {
  node: Extract<LadderNode, { kind: 'contact' }>;
  ctx: ViewContext;
}) {
  const p = ctx.power[node.id];
  const symbol = ctx.symbols[node.tag];
  const conducts = !!ctx.state && !!ctx.state.bits[node.tag] !== node.nc;
  // Starts with what is written on the button, as voice control expects.
  const label = `${tag(node, symbol)}: contato normalmente ${node.nc ? 'fechado' : 'aberto'}${ctx.state ? `, ${conducts ? 'conduzindo' : 'aberto'}` : ''}`;
  const art = (
    <>
      <span className="lad-tag">{node.tag}</span>{' '}
      <span className="lad-symbol" aria-hidden="true">
        <Wire on={p?.in} />
        <span className="lad-plates" data-nc={flag(node.nc)} data-conducts={flag(conducts)} />
        <Wire on={p?.out} />
      </span>
      <span className="lad-name">{symbol ?? ' '}</span>
    </>
  );
  return ctx.onSelect ? (
    <button
      type="button"
      className="lad-cell"
      data-node={node.id}
      aria-label={label}
      aria-pressed={ctx.selected === node.id}
      onClick={() => ctx.onSelect!(node.id)}
    >
      {art}
    </button>
  ) : (
    <span className="lad-cell" role="img" aria-label={label}>
      {art}
    </span>
  );
}

function NodeView({ node, ctx }: { node: LadderNode; ctx: ViewContext }) {
  if (node.kind === 'contact') return <ContactCell node={node} ctx={ctx} />;
  const chosen = flag(ctx.selected === node.id);
  if (node.kind === 'series') {
    return (
      <span className="lad-series" data-chosen={chosen}>
        {node.items.map((item) => (
          <NodeView key={item.id} node={item} ctx={ctx} />
        ))}
      </span>
    );
  }
  const p = ctx.power[node.id];
  return (
    <span className="lad-parallel" data-chosen={chosen}>
      {node.items.map((item, index) => (
        <span
          key={item.id}
          className="lad-branch"
          data-first={flag(index === 0)}
          data-last={flag(index === node.items.length - 1)}
          data-in={flag(p?.in)}
          data-out={flag(p?.out)}
        >
          <NodeView node={item} ctx={ctx} />
          <Wire grow on={ctx.power[item.id]?.out} />
        </span>
      ))}
    </span>
  );
}

const KIND_NAMES = {
  coil: 'Bobina',
  set: 'Bobina Set',
  reset: 'Bobina Reset',
  ton: 'Temporizador TON',
  ctu: 'Contador CTU',
} as const;

function OutputCell({ output, ctx }: { output: Output; ctx: ViewContext }) {
  const p = ctx.power[output.id];
  const { tag, type } = output;
  const symbol = ctx.symbols[tag];
  const on = !!ctx.state?.bits[tag];
  let detail = '';
  if (type === 'ton') {
    const seconds = (ctx.state?.timers[tag]?.elapsedMs ?? 0) / 1000;
    detail = `${formatNumber(Math.floor(seconds * 10) / 10, 2)}/${formatNumber(output.preset ?? 0, 2)} s`;
  }
  if (type === 'ctu') detail = `${ctx.state?.counters[tag]?.count ?? 0}/${output.preset ?? 0}`;
  const box = type === 'ton' || type === 'ctu';
  const written = [tag, detail || symbol, type === 'ctu' ? `R: ${output.resetTag}` : '']
    .filter(Boolean)
    .join(' ');
  const label = `${written}: ${KIND_NAMES[type]}${detail && symbol ? `, ${symbol}` : ''}${ctx.state ? `, ${p?.in ? 'energizada' : 'sem energia'}, bit ${on ? '1' : '0'}` : ''}`;
  const art = (
    <>
      <span className="lad-tag">{tag}</span>{' '}
      <span className="lad-symbol" aria-hidden="true">
        <Wire on={p?.in} />
        <span className={box ? 'lad-box' : 'lad-coil'} data-on={flag(p?.in)} data-bit={flag(on)}>
          {type === 'set'
            ? 'S'
            : type === 'reset'
              ? 'R'
              : type === 'coil'
                ? ''
                : type.toUpperCase()}
        </span>
      </span>
      <span className="lad-name">{detail || symbol || ' '}</span>{' '}
      {type === 'ctu' && <span className="lad-name">R: {output.resetTag}</span>}
    </>
  );
  return ctx.onSelect ? (
    <button
      type="button"
      className="lad-cell lad-cell--output"
      data-node={output.id}
      aria-label={label}
      aria-pressed={ctx.selected === output.id}
      onClick={() => ctx.onSelect!(output.id)}
    >
      {art}
    </button>
  ) : (
    <span className="lad-cell lad-cell--output" role="img" aria-label={label}>
      {art}
    </span>
  );
}

export function RungView({
  rung,
  number,
  ctx,
  onAddContact,
}: {
  rung: Rung;
  number: number;
  ctx: ViewContext;
  onAddContact?: () => void;
}) {
  const last = rung.logic ? ctx.power[rung.logic.id]?.out : !!ctx.state;
  return (
    <div
      className="lad-scroll"
      tabIndex={0}
      role="group"
      aria-label={`Desenho do degrau ${number}`}
    >
      <div className="lad-rung">
        <span className="lad-rail" data-on={flag(!!ctx.state)} />
        {rung.logic ? (
          <NodeView node={rung.logic} ctx={ctx} />
        ) : (
          onAddContact && (
            <button type="button" className="lad-add" onClick={onAddContact}>
              Adicionar contato
            </button>
          )
        )}
        <Wire grow on={last} />
        <span className="lad-outputs">
          {rung.outputs.map((output) => (
            <OutputCell key={output.id} output={output} ctx={ctx} />
          ))}
        </span>
        <span className="lad-rail lad-rail--right" />
      </div>
    </div>
  );
}

export function LadderView({ program, ctx }: { program: Program; ctx: ViewContext }) {
  return (
    <ol className="lad-list" aria-label="Programa Ladder">
      {program.rungs.map((rung, i) => (
        <li key={rung.id} className="lad-item">
          <p className="lad-item__head">Degrau {i + 1}</p>
          <RungView rung={rung} number={i + 1} ctx={ctx} />
        </li>
      ))}
    </ol>
  );
}
