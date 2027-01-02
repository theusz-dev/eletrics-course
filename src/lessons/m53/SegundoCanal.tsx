/*
 * Lesson 53.6: the heater with one, two or three sensors. Inject a fault in
 * sensor A at t = 60 s and see the real temperature, what each sensor reads,
 * and whether the firmware reaches the safe state.
 */
import { useEffect, useId, useMemo, useState } from 'react';
import Palco from '../embarcados/Palco';
import {
  DT,
  DURACAO,
  fmt,
  LIMITADOR,
  PERIGO,
  simular,
  T_FALHA,
  type Arquitetura,
  type ConfigAquecedor,
  type Desfecho,
  type FalhaSensor,
} from './aquecedor';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m53.css';

const W = 360;
const H = 200;
const L = 32;
const B = 22;
const TMIN = 0;
const TMAX = 160;
const x = (t: number) => L + ((W - L - 6) * t) / DURACAO;
const y = (T: number) =>
  H - B - ((H - B - 8) * (Math.min(TMAX, Math.max(TMIN, T)) - TMIN)) / (TMAX - TMIN);

const FALHAS: { id: FalhaSensor; nome: string }[] = [
  { id: 'nenhuma', nome: 'Nenhuma' },
  { id: 'solto', nome: 'Sensor descolado (lê o ar)' },
  { id: 'aberto', nome: 'Fio rompido (lê −40 °C)' },
  { id: 'curto', nome: 'Curto-circuito (lê 150 °C)' },
  { id: 'deriva', nome: 'Deriva lenta (−0,5 °C/s)' },
];

const ARQ: { id: Arquitetura; nome: string }[] = [
  { id: 'um', nome: 'Um sensor' },
  { id: 'dois', nome: 'Dois, comparados' },
  { id: 'tres', nome: 'Três, com votação' },
];

const TOM: Record<Desfecho, string> = {
  normal: 'ok',
  seguro: 'ok',
  degradado: 'warn',
  'parado-sem-aviso': 'warn',
  limitador: 'warn',
  superaquecido: 'danger',
};

const TITULO: Record<Desfecho, string> = {
  normal: 'Funcionando',
  seguro: 'Estado seguro',
  degradado: 'Funcionando com um sensor a menos',
  'parado-sem-aviso': 'Parou sem avisar',
  limitador: 'Salvo pelo hardware',
  superaquecido: 'Superaquecimento',
};

function linhaSvg(pts: { t: number; v: number }[]): string {
  return pts
    .filter((p) => Number.isFinite(p.v))
    .map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`)
    .join('');
}

export default function SegundoCanal({ poster }: { poster?: string }) {
  const titleId = useId();
  const [cfg, setCfg] = useState<ConfigAquecedor>({
    arquitetura: 'um',
    falha: 'solto',
    faixa: false,
    limitador: false,
  });
  const r = useMemo(() => simular(cfg), [cfg]);
  const s = r.serie;
  const [t, setT] = useState(DURACAO);
  const [tocando, setTocando] = useState(false);
  useEffect(() => {
    if (!tocando) return;
    const id = window.setInterval(() => {
      setT((v) => {
        if (v + 2 < DURACAO) return v + 2;
        setTocando(false);
        return DURACAO;
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [tocando]);
  const agora = s[Math.min(s.length - 1, Math.round(t / DT))]!;
  const falhou = t >= T_FALHA;
  const emSeguro = r.desfecho === 'seguro' && t >= r.tDeteccao!;
  const set = <K extends keyof ConfigAquecedor>(k: K, v: ConfigAquecedor[K]) =>
    setCfg((c) => ({ ...c, [k]: v }));

  const faixasLigado: [number, number][] = [];
  let ini: number | undefined;
  for (const p of s) {
    if (p.ligado && ini === undefined) ini = p.t;
    if (!p.ligado && ini !== undefined) {
      faixasLigado.push([ini, p.t]);
      ini = undefined;
    }
  }
  if (ini !== undefined) faixasLigado.push([ini, DURACAO]);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Redundância</p>
        <h3 className="lw__title" id={titleId}>
          O sensor mente em t = 60 s
        </h3>
        <p className="lw__lead">
          Um aquecedor de água mantido em 60 °C. Escolha a falha do sensor A, quantos sensores a
          placa tem e quais proteções o firmware usa.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="water-heater"
          props={{
            temp: Math.round(agora.T),
            reading: Math.round(agora.a),
            heating: agora.ligado,
            safe: emSeguro,
            sensors: { um: 1, dois: 2, tres: 3 }[cfg.arquitetura],
            cutoff: cfg.limitador,
            fault:
              falhou && (cfg.falha === 'solto' || cfg.falha === 'aberto') ? cfg.falha : 'nenhuma',
          }}
          label="Aquecedor de água na bancada"
          description={`Tanque de vidro com resistência, sensores e controlador. Em ${fmt(t)} segundos, a água está a ${fmt(agora.T)} graus e o visor mostra ${fmt(agora.a)} graus.`}
          poster={poster}
          height={400}
          caption={`t = ${fmt(t)} s: a água está a ${fmt(Math.round(agora.T))} °C e o sensor A diz ${fmt(Math.round(agora.a))} °C.`}
        />
        <div className="m53__tempo">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => {
              if (!tocando && t >= DURACAO) setT(40);
              setTocando((v) => !v);
            }}
          >
            {tocando ? 'Pausar' : 'Rodar'}
          </button>
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Instante</span>
              <output className="emb__mono">{fmt(t)} s</output>
            </span>
            <input
              type="range"
              min={0}
              max={DURACAO}
              step={2}
              value={t}
              onChange={(e) => {
                setTocando(false);
                setT(Number(e.target.value));
              }}
            />
          </label>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Falha no sensor A</span>
            <select value={cfg.falha} onChange={(e) => set('falha', e.target.value as FalhaSensor)}>
              {FALHAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Sensores</span>
            <select
              value={cfg.arquitetura}
              onChange={(e) => set('arquitetura', e.target.value as Arquitetura)}
            >
              {ARQ.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={cfg.faixa}
              onChange={(e) => set('faixa', e.target.checked)}
            />
            Verificar se a leitura está entre 0 °C e 120 °C
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={cfg.limitador}
              onChange={(e) => set('limitador', e.target.checked)}
            />
            Limitador térmico de hardware em {LIMITADOR} °C
          </label>
        </div>
        <svg
          className="m53__chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Temperatura real e leituras dos sensores em 240 segundos. Máxima real: ${fmt(r.Tmax)} °C.`}
        >
          {faixasLigado.map(([a, b]) => (
            <rect
              key={a}
              className="m53__on"
              x={x(a)}
              y={8}
              width={Math.max(0.5, x(b) - x(a))}
              height={H - B - 8}
            />
          ))}
          {[0, 40, 80, 120, 160].map((T) => (
            <g key={T}>
              <line className="m53__grid" x1={L} x2={W - 6} y1={y(T)} y2={y(T)} />
              <text x={L - 4} y={y(T) + 4} textAnchor="end">
                {T}
              </text>
            </g>
          ))}
          {[0, 60, 120, 180, 240].map((t) => (
            <text key={t} x={x(t)} y={H - 6} textAnchor={t === 240 ? 'end' : 'middle'}>
              {t} s
            </text>
          ))}
          <line className="m53__limit" x1={L} x2={W - 6} y1={y(PERIGO)} y2={y(PERIGO)} />
          <line className="m53__fault" x1={x(T_FALHA)} x2={x(T_FALHA)} y1={8} y2={H - B} />
          <line className="m53__agora" x1={x(t)} x2={x(t)} y1={8} y2={H - B} />
          <path className="m53__real" d={linhaSvg(s.map((p) => ({ t: p.t, v: p.T })))} />
          <path className="m53__a" d={linhaSvg(s.map((p) => ({ t: p.t, v: p.a })))} />
          <path className="m53__b" d={linhaSvg(s.map((p) => ({ t: p.t, v: p.b })))} />
          <path className="m53__c" d={linhaSvg(s.map((p) => ({ t: p.t, v: p.c })))} />
          <circle className="m53__ponto" cx={x(t)} cy={y(agora.T)} r={4} />
        </svg>
        <p className="emb__legend">
          <span>
            <i style={{ background: 'var(--danger)' }} />
            Temperatura real
          </span>
          <span>
            <i style={{ background: '#4f86e8' }} />
            Sensor A
          </span>
          {cfg.arquitetura !== 'um' && (
            <span>
              <i style={{ background: '#36a873' }} />
              Sensor B
            </span>
          )}
          {cfg.arquitetura === 'tres' && (
            <span>
              <i style={{ background: '#b770d4' }} />
              Sensor C
            </span>
          )}
          <span>
            <i style={{ background: 'var(--warning-soft)', border: '1px solid var(--warning)' }} />
            Aquecendo
          </span>
          <span>Tracejado vermelho: {PERIGO} °C, perigo</span>
        </p>
        <div className="emb__tiles">
          <div className={`emb__tile emb__tile--${TOM[r.desfecho]}`}>
            <span>Desfecho</span>
            <strong data-desfecho={r.desfecho}>{TITULO[r.desfecho]}</strong>
          </div>
          <div className={`emb__tile ${r.Tmax > PERIGO ? 'emb__tile--danger' : ''}`}>
            <span>Temperatura máxima real</span>
            <strong data-tmax>{fmt(r.Tmax)} °C</strong>
          </div>
        </div>
        <p className={`lw__status lw__status--${TOM[r.desfecho]}`} aria-live="polite" data-mensagem>
          <span className="lw__status-dot" aria-hidden="true" />
          {r.mensagem}
        </p>
      </div>
    </section>
  );
}
