import { describe, expect, it } from 'vitest';
import { ARQUIVOS, TAREFAS, conferir } from './aplicacao';
import { INICIAL, compilar, gerado } from './devicetree';
import { PADRAO as THREADS, simular, trechos } from './escalonador';
import { executar, inicial, sensorValue } from './shell';
import { alcance, sensibilidade, taxaDeBits, tempoDeSimbolo, tempoNoAr } from './lora';
import { passos } from './lorawan';
import { PADRAO, calcular } from './bateria';
import { bytesTemperatura, bytesUmidade, correnteAnuncio } from './ble';
import { ESTRATEGIAS, FALHAS, simularSemana } from './estacao';

describe('49.1 application map', () => {
  it('every task points to an existing file', () => {
    for (const t of TAREFAS) expect(ARQUIVOS.some((a) => a.id === t.certo)).toBe(true);
    expect(conferir(0, 'overlay')).toBe(true);
    expect(conferir(0, 'main')).toBe(false);
  });
});

describe('49.2 devicetree', () => {
  it('blinks the board LED without an overlay', () => {
    const b = compilar(INICIAL);
    expect(b.pino).toBe(13);
    expect(b.emFase).toBe(true);
  });

  it('needs the alias, the right pin and the right polarity', () => {
    const base = { ...INICIAL, usarOverlay: true };
    expect(compilar({ ...base, alias: false }).pino).toBe(13);
    expect(compilar(base).emFase).toBe(false);
    const ok = compilar({ ...base, nivel: 'GPIO_ACTIVE_HIGH' });
    expect(ok.pino).toBe(17);
    expect(ok.emFase).toBe(true);
    expect(compilar({ ...base, pino: 6 }).conflito).toBeTruthy();
    expect(compilar({ ...base, gpio: false }).ok).toBe(false);
    expect(gerado({ ...base, nivel: 'GPIO_ACTIVE_HIGH' })).toContain('pin    17');
  });
});

describe('49.3 scheduler', () => {
  const com = (id: string, p: object) => THREADS.map((t) => (t.id === id ? { ...t, ...p } : t));

  it('serves the sensor in its own run time with the default priorities', () => {
    const r = simular({ threads: THREADS, filaMax: 16 });
    expect(r.pior.sensor).toBe(4);
    expect(r.filaPico).toBe(10);
    expect(r.descartadas).toBe(0);
  });

  it('delays the sensor behind a higher priority filter or a cooperative radio', () => {
    expect(simular({ threads: com('filtro', { prioridade: 3 }), filaMax: 16 }).pior.sensor).toBe(
      64,
    );
    expect(simular({ threads: com('radio', { prioridade: -1 }), filaMax: 16 }).pior.sensor).toBe(
      49,
    );
  });

  it('drops readings when the queue is smaller than one second of readings', () => {
    expect(simular({ threads: THREADS, filaMax: 8 }).descartadas).toBe(3);
    expect(simular({ threads: THREADS, filaMax: 10 }).descartadas).toBe(0);
  });

  it('loses jobs when the CPU is overloaded', () => {
    const r = simular({ threads: com('filtro', { custo: 240 }), filaMax: 16 });
    expect(r.perdidos.filtro + r.perdidos.radio).toBeGreaterThan(0);
  });

  it('groups runs', () => {
    expect(trechos(['sensor', 'sensor', null, 'radio'])).toEqual([
      { id: 'sensor', inicio: 0, fim: 2 },
      { id: null, inicio: 2, fim: 3 },
      { id: 'radio', inicio: 3, fim: 4 },
    ]);
  });
});

describe('49.4 shell', () => {
  it('reads the sensor, saves a setting and keeps it across reboot', () => {
    let s = inicial();
    let r = executar(s, 'sensor get sht4x@44');
    expect(r.linhas[0]!.text).toContain('ambient_temp');
    r = executar(r.estado, 'app intervalo 300');
    r = executar(r.estado, 'kernel reboot');
    expect(r.estado.intervalo).toBe(300);
    r = executar(r.estado, 'settings read app/intervalo');
    expect(r.linhas[0]!.text).toMatch(/^2c 01 00 00/);
    s = inicial(false);
    expect(executar(s, 'sensor get sht4x@44').linhas[0]!.kind).toBe('err');
    expect(executar(s, 'app intervalo 5').linhas[0]!.kind).toBe('err');
    expect(sensorValue(24.75)).toEqual({ val1: 24, val2: 750000 });
  });
});

describe('49.5 LoRa', () => {
  it('matches the time on air of the lesson', () => {
    expect(tempoNoAr({ sf: 7, bw: 125, pl: 17 }) * 1000).toBeCloseTo(51.5, 1);
    expect(tempoNoAr({ sf: 10, bw: 125, pl: 17 }) * 1000).toBeCloseTo(329.7, 1);
    expect(tempoNoAr({ sf: 12, bw: 125, pl: 17 }) * 1000).toBeCloseTo(1318.9, 1);
    expect(tempoNoAr({ sf: 12, bw: 125, pl: 24 }) * 1000).toBeCloseTo(1482.8, 1);
    expect(tempoDeSimbolo(12, 125) * 1000).toBeCloseTo(32.768, 3);
  });

  it('gains 2,5 dB of sensitivity per SF step', () => {
    expect(sensibilidade(7, 125)).toBeCloseTo(-124.5, 1);
    expect(sensibilidade(12, 125)).toBeCloseTo(-137, 1);
    expect(taxaDeBits(7, 125)).toBeCloseTo(5468.75, 1);
  });

  it('gives the ranges of the lesson', () => {
    const e = { bw: 125 as const, potencia: 14, ganhos: 4, margem: 10 };
    expect(alcance({ ...e, sf: 7, ambiente: 'urbano' })).toBeCloseTo(1.5, 1);
    expect(alcance({ ...e, sf: 12, ambiente: 'urbano' })).toBeCloseTo(3.3, 1);
    expect(alcance({ ...e, sf: 7, ambiente: 'rural' })).toBeCloseTo(9.5, 1);
    expect(alcance({ ...e, sf: 12, ambiente: 'rural' })).toBeCloseTo(21.6, 1);
  });
});

describe('49.6 LoRaWAN', () => {
  it('ends with a downlink when all is right and stops at the fault', () => {
    expect(passos('nenhuma')).toHaveLength(8);
    for (const f of ['appkey', 'regiao', 'longe', 'abp-contador'] as const) {
      const p = passos(f);
      expect(p[p.length - 1]!.estado).toBe('falha');
    }
  });
});

describe('49.7 battery', () => {
  it('lasts years at SF7 and much less at SF12', () => {
    const a = calcular(PADRAO);
    expect(a.mediaUa).toBeCloseTo(6.6, 1);
    expect(a.limitadoPor).toBe('validade');
    const b = calcular({ ...PADRAO, sf: 12 });
    expect(b.mediaUa).toBeGreaterThan(70);
    expect(b.anos).toBeLessThan(4);
    expect(calcular({ ...PADRAO, sonoUa: 50 }).anos).toBeCloseTo(5.1, 1);
    expect(calcular({ ...PADRAO, sf: 10 }).arPorDia).toBeGreaterThan(30);
  });

  it('charges confirmed messages for the lost ACKs', () => {
    expect(calcular({ ...PADRAO, sf: 10, confirmada: true }).mediaUa).toBeGreaterThan(
      calcular({ ...PADRAO, sf: 10 }).mediaUa,
    );
  });
});

describe('49.8 BLE', () => {
  it('encodes GATT values little endian', () => {
    expect(bytesTemperatura(23.45)).toBe('29 09');
    expect(bytesTemperatura(-1)).toBe('9C FF');
    expect(bytesUmidade(58.2)).toBe('BC 16');
    expect(correnteAnuncio(1000)).toBe(12);
  });
});

describe('49.9 field station', () => {
  it('is done only with every strategy', () => {
    const todas = FALHAS.map((f) => f.id);
    expect(simularSemana(todas, []).pronto).toBe(false);
    const s = simularSemana(
      todas,
      ESTRATEGIAS.map((e) => e.id),
    );
    expect(s.pronto).toBe(true);
    expect(s.entregues).toBe(672);
    expect(simularSemana(['reset'], []).entregues).toBe(672 - 3 * 96);
  });
});
