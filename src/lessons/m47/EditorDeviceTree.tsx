/*
 * Lesson 47.6: edit the device tree node of the temperature sensor and see
 * what the kernel does at boot: no bus, a device with no driver, a probe
 * that fails, or the sensor in /sys/class/hwmon.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { dts, PADRAO, sondar, type DtConfig } from './devicetree';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

const ROTULO = {
  'sem-barramento': 'O barramento nem existe',
  'sem-driver': 'Dispositivo criado, nenhum driver',
  'nao-responde': 'O driver tentou e o sensor não respondeu',
  funciona: 'Sensor funcionando',
} as const;

export default function EditorDeviceTree() {
  const titleId = useId();
  const [c, setC] = useState<DtConfig>(PADRAO);
  const s = sondar(c);
  const texto = dts(c);
  const linhas = texto.split('\n');
  const destaque = [
    linhas.findIndex((l) => l.includes('status')) + 1,
    linhas.findIndex((l) => l.includes('compatible')) + 1,
    linhas.findIndex((l) => l.includes('reg =')) + 1,
  ];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Device tree</p>
        <h3 className="lw__title" id={titleId}>
          Faça o sensor de temperatura aparecer
        </h3>
        <p className="lw__lead">
          O sensor está soldado no barramento I2C 1, com o pino de endereço ligado ao GND. Ajuste o
          nó do device tree, reinicie e veja o que o kernel encontra.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={c.barramentoOk}
              onChange={(e) => setC({ ...c, barramentoOk: e.target.checked })}
            />
            Barramento i2c1 ligado (status = "okay")
          </label>
          <label className="lw__field">
            <span className="lw__legend">compatible</span>
            <select
              value={c.compatible}
              onChange={(e) => setC({ ...c, compatible: e.target.value as DtConfig['compatible'] })}
            >
              <option value="ti,tmp102">"ti,tmp102"</option>
              <option value="ti,tmp-102">"ti,tmp-102"</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Endereço (reg)</span>
            <select
              value={c.endereco}
              onChange={(e) =>
                setC({ ...c, endereco: Number(e.target.value) as DtConfig['endereco'] })
              }
            >
              <option value={0x48}>0x48</option>
              <option value={0x49}>0x49</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">CONFIG_SENSORS_TMP102 no kernel</span>
            <select
              value={c.driver}
              onChange={(e) => setC({ ...c, driver: e.target.value as DtConfig['driver'] })}
            >
              <option value="y">y (dentro do kernel)</option>
              <option value="m">m (módulo)</option>
              <option value="n">n (não compilado)</option>
            </select>
          </label>
        </div>
        <CodeListing code={texto} label="Trecho do device tree da placa" on={destaque} />
        <p
          className={`lw__status ${s.estado === 'funciona' ? 'lw__status--ok' : s.estado === 'nao-responde' ? 'lw__status--danger' : 'lw__status--warn'}`}
          aria-live="polite"
          data-estado={s.estado}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          <strong>{ROTULO[s.estado]}.</strong> {s.explica}
        </p>
        <pre
          className="emb__term-log m47__console"
          aria-label="O que o terminal mostra depois do boot"
        >
          {[
            '# dmesg | grep -i tmp102',
            ...(s.dmesg.length ? s.dmesg : ['(nada)']),
            '# ls /sys/bus/i2c/devices/',
            s.sysI2c.join('  '),
            '# cat /sys/class/hwmon/hwmon0/name',
            s.hwmon ?? 'cat: /sys/class/hwmon/hwmon0/name: No such file or directory',
            ...(s.hwmon ? ['# cat /sys/class/hwmon/hwmon0/temp1_input', '25062'] : []),
          ].join('\n')}
        </pre>
      </div>
    </section>
  );
}
