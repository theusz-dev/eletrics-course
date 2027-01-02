/*
 * Lesson 47.5: layers stacked by priority, the recipes they provide and the
 * .bbappend files that change them. Turn layers on and off, set
 * PREFERRED_VERSION and upgrade Poky to see which recipe wins.
 */
import { useId, useState } from 'react';
import { ARQUIVOS, CAMADAS, resolver, type Config, type Receita } from './yocto';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

/** Folder name of a layer, without the note in brackets. */
const pasta = (id: string) => CAMADAS.find((c) => c.id === id)!.nome.split(' (')[0]!;

export default function CamadasYocto() {
  const titleId = useId();
  const [c, setC] = useState<Config>({
    receita: 'linux-placa',
    camadas: ['meta-comunidade', 'meta-fabricante', 'meta-empresa'],
    preferredVersion: '',
    pokyNovo: false,
  });
  const r = resolver(c);
  const arquivos = ARQUIVOS(c.pokyNovo).filter((a) => a.pn === c.receita);
  const ordenadas = [...CAMADAS].sort((a, b) => b.prioridade - a.prioridade);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Yocto</p>
        <h3 className="lw__title" id={titleId}>
          Camadas empilhadas: qual receita vence?
        </h3>
        <p className="lw__lead">
          Quatro camadas, da sua (em cima) ao núcleo (embaixo). Ligue e desligue camadas, fixe uma
          versão e veja qual receita o BitBake usa e quais .bbappend entram.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Receita</span>
            <select
              value={c.receita}
              onChange={(e) => setC({ ...c, receita: e.target.value as Receita })}
            >
              <option value="linux-placa">linux-placa (o kernel)</option>
              <option value="busybox">busybox</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">PREFERRED_VERSION_linux-placa</span>
            <select
              value={c.preferredVersion}
              onChange={(e) => setC({ ...c, preferredVersion: e.target.value })}
            >
              <option value="">(não definido)</option>
              <option value="6.12%">6.12%</option>
              <option value="6.6%">6.6%</option>
              <option value="6.1%">6.1%</option>
            </select>
          </label>
        </div>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={c.pokyNovo}
            onChange={(e) => setC({ ...c, pokyNovo: e.target.checked })}
          />
          Atualizar o Poky para a versão seguinte (o busybox passa a 1.37.0)
        </label>
        <ul className="m47__stack" aria-label="Camadas, da maior para a menor prioridade">
          {ordenadas.map((cam) => {
            const on = cam.fixa || c.camadas.includes(cam.id);
            const aqui = arquivos.filter((a) => a.camada === cam.id);
            const vence = r.vencedor?.camada === cam.id;
            return (
              <li key={cam.id} data-off={on ? undefined : ''} data-vence={vence ? '' : undefined}>
                <label className="lw__check" style={{ minHeight: 0 }}>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={cam.fixa}
                    onChange={() =>
                      setC((x) => ({
                        ...x,
                        camadas: x.camadas.includes(cam.id)
                          ? x.camadas.filter((y) => y !== cam.id)
                          : [...x.camadas, cam.id],
                      }))
                    }
                  />
                  <span>
                    <strong>{cam.nome}</strong> · prioridade {cam.prioridade}
                  </span>
                </label>
                <span style={{ color: 'var(--fg-muted)' }}>{cam.papel}</span>
                {aqui.map((a) => (
                  <code key={a.pv + a.tipo}>
                    {a.pn}_{a.pv}.{a.tipo}
                    {vence && a.tipo === 'bb' ? '  ← usada' : ''}
                    {a.tipo === 'bbappend' && r.appends.some((x) => x.camada === a.camada)
                      ? '  ← aplicado'
                      : ''}
                  </code>
                ))}
              </li>
            );
          })}
        </ul>
        <p
          className={`lw__status ${r.erros.length ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-vencedor={r.vencedor ? `${r.vencedor.camada}:${r.vencedor.pv}` : 'nenhum'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {r.vencedor ? (
            <>
              Usada: <code>{`${r.vencedor.pn}_${r.vencedor.pv}.bb`}</code> de{' '}
              {pasta(r.vencedor.camada)}.{' '}
            </>
          ) : null}
          {r.porque}
        </p>
        {r.erros.map((e) => (
          <pre key={e} className="emb__term-log m47__console" data-erro>
            {e}
          </pre>
        ))}
        {r.vencedor && (
          <pre className="emb__code" tabIndex={0} aria-label="Receita final depois dos .bbappend">
            <code>
              {[
                `# ${r.vencedor.pn}_${r.vencedor.pv}.bb (${pasta(r.vencedor.camada)})`,
                ...r.vencedor.conteudo,
                ...r.appends.flatMap((a) => [
                  ``,
                  `# ${a.pn}_${a.pv}.bbappend (${pasta(a.camada)})`,
                  ...a.conteudo,
                ]),
              ].join('\n')}
            </code>
          </pre>
        )}
      </div>
    </section>
  );
}
