/*
 * Lesson 47.4: a simulated Buildroot menuconfig. Pick the C library, the init
 * system and packages; see the image size, whether it fits the flash (once
 * or twice, for A/B) and the defconfig it would save.
 */
import { useId, useState } from 'react';
import {
  FLASHES,
  INIT,
  LIBC,
  mb,
  montar,
  PACOTES,
  type Config,
  type Init,
  type Libc,
} from './buildroot';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

export default function ConfiguradorBuildroot() {
  const titleId = useId();
  const [c, setC] = useState<Config>({
    libc: 'musl',
    init: 'busybox',
    pacotes: ['dropbear'],
    flash: 'nor32',
  });
  const img = montar(c);
  const pct = (kb: number) => `${Math.min(100, (kb / img.flashKb) * 100)}%`;
  const toggle = (id: string) =>
    setC((x) => ({
      ...x,
      pacotes: x.pacotes.includes(id) ? x.pacotes.filter((p) => p !== id) : [...x.pacotes, id],
    }));
  const puxados = img.incluidos.filter((id) => !c.pacotes.includes(id));

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Buildroot</p>
        <h3 className="lw__title" id={titleId}>
          Monte a imagem do gateway
        </h3>
        <p className="lw__lead">
          Escolha o que entra no sistema e veja o tamanho. O gateway precisa de SSH, i2c-tools,
          libgpiod e MQTT com TLS, numa flash SPI NOR de 32 MB, com espaço para duas cópias do
          sistema.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Biblioteca C</span>
            <select value={c.libc} onChange={(e) => setC({ ...c, libc: e.target.value as Libc })}>
              {(Object.keys(LIBC) as Libc[]).map((k) => (
                <option key={k} value={k}>
                  {LIBC[k].nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Sistema de init</span>
            <select value={c.init} onChange={(e) => setC({ ...c, init: e.target.value as Init })}>
              {(Object.keys(INIT) as Init[]).map((k) => (
                <option key={k} value={k}>
                  {INIT[k].nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Memória da placa</span>
            <select
              value={c.flash}
              onChange={(e) => setC({ ...c, flash: e.target.value as Config['flash'] })}
            >
              {FLASHES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Pacotes (Target packages)</legend>
          <div className="lw__controls lw__controls--cols">
            {PACOTES.filter((p) => !p.oculto).map((p) => (
              <label key={p.id} className="lw__check">
                <input
                  type="checkbox"
                  checked={c.pacotes.includes(p.id)}
                  onChange={() => toggle(p.id)}
                />
                <span>
                  {p.nome} <small style={{ color: 'var(--fg-muted)' }}>({mb(p.kb)})</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {puxados.length > 0 && (
          <p className="lw__note">
            Selecionados automaticamente como dependência:{' '}
            {puxados.map((id) => PACOTES.find((p) => p.id === id)!.nome).join(', ')}.
          </p>
        )}
        <div
          className="emb__bar"
          role="img"
          aria-label={`Ocupação da flash: ${mb(img.totalKb)} de ${mb(img.flashKb)}`}
        >
          <span className="emb__seg-a" style={{ width: pct(img.bootKb) }} />
          <span
            className={img.cabe ? 'emb__seg-b' : 'emb__seg-danger'}
            style={{ width: pct(img.rootfsKb) }}
          />
          <span className="emb__seg-c" style={{ width: pct(img.rootfsKb), opacity: 0.45 }} />
        </div>
        <p className="emb__legend">
          <span>
            <i className="emb__seg-a" style={{ background: '#4f86e8' }} />
            U-Boot, kernel e device tree
          </span>
          <span>
            <i style={{ background: '#36a873' }} />
            Sistema de arquivos
          </span>
          <span>
            <i style={{ background: '#d99a2b', opacity: 0.45 }} />
            Segunda cópia (A/B)
          </span>
        </p>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Boot (U-Boot, kernel, dtb)</span>
            <strong>{mb(img.bootKb)}</strong>
          </p>
          <p className="emb__tile">
            <span>Sistema de arquivos</span>
            <strong data-rootfs>{mb(img.rootfsKb)}</strong>
          </p>
          <p className={`emb__tile ${img.cabe ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>Cabe na flash?</span>
            <strong data-cabe={img.cabe ? 'sim' : 'nao'}>{img.cabe ? 'Sim' : 'Não'}</strong>
          </p>
          <p className={`emb__tile ${img.cabeAB ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
            <span>Cabe duas vezes (A/B)?</span>
            <strong data-ab={img.cabeAB ? 'sim' : 'nao'}>{img.cabeAB ? 'Sim' : 'Não'}</strong>
          </p>
        </div>
        {img.erros.map((e) => (
          <p key={e} className="lw__status lw__status--danger" aria-live="polite">
            <span className="lw__status-dot" aria-hidden="true" />
            {e}
          </p>
        ))}
        <details>
          <summary>O defconfig que o make savedefconfig gravaria</summary>
          <pre className="emb__code" tabIndex={0} aria-label="configs/gateway_defconfig">
            <code>{img.defconfig.join('\n')}</code>
          </pre>
        </details>
      </div>
    </section>
  );
}
