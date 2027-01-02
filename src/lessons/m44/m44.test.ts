import { describe, expect, it } from 'vitest';
import { analisarLog, converterDump, DUMP, LOG, tabelaSeno, TAREFAS } from './tarefas';
import { combina, COMANDOS_PADRAO, respostasEsperadas, rodar } from './serial';
import {
  calcsize,
  CORROMPIDO,
  crc16Modbus,
  decodificar,
  FORMATO_CERTO,
  LEITURAS,
  montarQuadro,
  pack,
  QUADROS,
  unpack,
} from './quadros';
import { MUDANCAS, rodarBateria, saidaPytest, TESTES } from './bateria';
import { LIMITES, PLACAS_BANCADA, testarPlaca } from './bancada';
import { checar, RAM_TOTAL, SLOT_APP, tamanho } from './tamanho';
import { csv, LOTE, resumir, rodarLote } from './producao';
import { DEFEITOS, rodarOficina, sortear } from './oficina';

describe('44.1 everyday scripts', () => {
  it('prints what Python prints (checked with CPython)', () => {
    const r = analisarLog(LOG);
    expect(r.n).toBe(11);
    expect(r.ignoradas).toBe(1);
    expect(r.media.toFixed(1)).toBe('27.1');
    expect(r.max).toEqual({ hora: '14:00', t: 31.8 });
    expect(tabelaSeno()).toEqual([
      500, 691, 854, 962, 1000, 962, 854, 691, 500, 309, 146, 38, 0, 38, 146, 309,
    ]);
    expect(converterDump(DUMP).map((x) => x.mv)).toEqual([1052, 1067, 1084, 1077, 3300, 1071]);
  });

  it('every task has a script and an output', () => {
    for (const t of TAREFAS) {
      expect(t.script.length).toBeGreaterThan(50);
      expect(t.saida().length).toBeGreaterThan(0);
    }
    expect(
      TAREFAS.find((t) => t.id === 'canais')!
        .saida()
        .at(-1),
    ).toBe('C1=LIG:0% C2=LIG:0% C3=LIG:0% C4=LIG:0%');
  });
});

describe('44.2 serial script', () => {
  const esperadas = respostasEsperadas(COMANDOS_PADRAO);

  it('works on a normal board with any timeout', () => {
    for (const t of [null, 100, 1000] as const) {
      const r = rodar(COMANDOS_PADRAO, t, 'normal', false);
      expect(r.resultado).toBe('certo');
      expect(r.respostas).toEqual(esperadas);
    }
  });

  it('a slow answer with a short timeout shifts every answer after it', () => {
    const r = rodar(COMANDOS_PADRAO, 100, 'lenta', false);
    expect(r.resultado).toBe('dessincronizado');
    expect(r.respostas[1]).toBe('');
    expect(r.respostas[2]).toMatch(/^C1=/); // the STATUS answer, read as the PWM answer
    expect(rodar(COMANDOS_PADRAO, 1000, 'lenta', false).resultado).toBe('certo');
  });

  it('the robust script survives the slow board', () => {
    const r = rodar(COMANDOS_PADRAO, 100, 'lenta', true);
    expect(r.resultado).toBe('certo');
    expect(r.respostas).toEqual(esperadas);
  });

  it('timeout=None hangs on a silent board; the robust script gives up clearly', () => {
    expect(rodar(COMANDOS_PADRAO, null, 'muda', false).resultado).toBe('travado');
    expect(rodar(COMANDOS_PADRAO, 1000, 'muda', false).resultado).toBe('vazio');
    expect(rodar(COMANDOS_PADRAO, 1000, 'muda', true).resultado).toBe('desistiu');
  });

  it('a pulled cable kills the simple script; the robust one reconnects', () => {
    expect(rodar(COMANDOS_PADRAO, 1000, 'desconecta', false).resultado).toBe('excecao');
    const r = rodar(COMANDOS_PADRAO, 1000, 'desconecta', true);
    expect(r.respostas).toHaveLength(COMANDOS_PADRAO.length);
    expect(r.eventos.some((e) => e.text.includes('reaberta'))).toBe(true);
    // the board rebooted: channel 1 is off again, so the last STATUS differs
    expect(r.resultado).toBe('dessincronizado');
    expect(r.respostas.at(-1)).toBe('C1=DES:75% C2=LIG:0% C3=DES:0% C4=DES:0%');
  });

  it('matches answers to commands', () => {
    expect(combina('STATUS', 'OK')).toBe(false);
    expect(combina('LIGA 1', 'OK')).toBe(true);
    expect(combina('PWM 1 7', 'ERRO valor invalido')).toBe(true);
  });
});

describe('44.3 struct and CRC', () => {
  it('computes CRC-16/MODBUS', () => {
    const ascii = [...'123456789'].map((c) => c.charCodeAt(0));
    expect(crc16Modbus(ascii)).toBe(0x4b37);
  });

  it('packs and unpacks like Python', () => {
    const p = pack(FORMATO_CERTO, [41, -1812, 734, 600000]);
    expect(p.map((b) => b.toString(16).padStart(2, '0')).join('')).toBe('29ecf8de02c0270900');
    expect(unpack('>BhHI', p)).toEqual([41, -4872, 56834, 3223783680]);
    expect(unpack('<BHHI', p)).toEqual([41, 63724, 734, 600000]);
    expect(calcsize('BhHI')).toBe(12);
    expect(calcsize('<BhHI')).toBe(9);
    expect(() => unpack('BhHI', p)).toThrow('unpack requires a buffer of 12 bytes');
    const q = montarQuadro(LEITURAS[0]!);
    expect(q.slice(-2)).toEqual([0xc5, 0x4e]); // CRC 0x4EC5, low byte first
  });

  it('only the corrupted frame fails the CRC', () => {
    const ok = QUADROS.map((q) => decodificar(q, FORMATO_CERTO, true).crcOk);
    expect(ok.filter((x) => !x)).toHaveLength(1);
    expect(ok[CORROMPIDO.quadro]).toBe(false);
    expect(decodificar(QUADROS[CORROMPIDO.quadro]!, FORMATO_CERTO, true).valores).toBeUndefined();
    const sem = decodificar(QUADROS[CORROMPIDO.quadro]!, FORMATO_CERTO, false).valores!;
    expect(sem[1]).toBe(-1205 - 2048); // bit 3 of the high byte (0xFB): 8 × 256
  });
});

describe('44.4 pytest', () => {
  it('v1.2.0 and v1.3.1 pass, v1.3.0 fails only at PWM 100', () => {
    expect(rodarBateria('1.2.0').every((r) => r.passou)).toBe(true);
    expect(rodarBateria('1.3.1').every((r) => r.passou)).toBe(true);
    const falhas = rodarBateria('1.3.0').filter((r) => !r.passou);
    expect(falhas.map((f) => f.id)).toEqual(['test_pwm_aceita[100]']);
    expect(TESTES).toHaveLength(16);
    expect(MUDANCAS.filter((m) => m.culpada)).toHaveLength(1);
  });

  it('prints a pytest-like summary', () => {
    const out = saidaPytest('1.3.0', rodarBateria('1.3.0'));
    expect(out.at(-1)).toBe('===== 1 failed, 15 passed in 0.24s =====');
  });
});

describe('44.5 hardware in the loop', () => {
  it('each board fails where the lesson says', () => {
    expect(testarPlaca('nenhum').aprovada).toBe(true);
    expect(testarPlaca('curto').abortou).toBe('Partida');
    expect(
      testarPlaca('consumo')
        .medidas.filter((m) => !m.passou)
        .map((m) => m.passo),
    ).toEqual(['Consumo em repouso']);
    expect(
      testarPlaca('botao')
        .medidas.filter((m) => !m.passou)
        .map((m) => m.passo),
    ).toEqual(['Botão pelo relé']);
    for (const d of ['nenhum', 'curto', 'consumo', 'botao'] as const)
      expect(testarPlaca(d).log.at(-2)!.text).toBe('fonte << OUTP OFF');
    expect(LIMITES.correnteMaxFonte).toBe(0.1);
    for (const c of PLACAS_BANCADA) expect(c.opcoes.filter((o) => o.certo)).toHaveLength(1);
  });
});

describe('44.6 size check', () => {
  it('matches the numbers of the lesson', () => {
    expect(SLOT_APP).toBe(229_376);
    expect(RAM_TOTAL).toBe(65_536);
    const padrao = tamanho(['tls', 'log-debug'], '-Os');
    expect(padrao.flash).toBe(205_608);
    expect(checar(padrao).codigo).toBe(0);
    const tela = tamanho(['tls', 'log-debug', 'tela'], '-Os');
    expect(tela.flash).toBe(227_608);
    expect(checar(tela).flash).toBe('aviso');
    const tudo = tamanho(['tls', 'log-debug', 'tela', 'printf-float'], '-Os');
    expect(tudo.flash - SLOT_APP).toBe(7_182);
    expect(checar(tudo).codigo).toBe(1);
    expect(checar(tamanho(['tls', 'log-debug'], '-O0')).codigo).toBe(1);
  });

  it('prints the arm-none-eabi-size table', () => {
    const out = checar(tamanho([], '-Os')).saida;
    expect(out[2]).toBe(' 118240    1208   21480  140928   22680 build/sensor.elf');
  });
});

describe('44.7 production', () => {
  it('one station or a central counter never repeats a serial number', () => {
    expect(resumir(rodarLote(1, 'local')).duplicados).toBe(0);
    expect(resumir(rodarLote(2, 'central')).duplicados).toBe(0);
    const r = resumir(rodarLote(2, 'local'));
    expect(r.duplicados).toBe(6);
  });

  it('counts the lot', () => {
    const rs = rodarLote(1, 'central');
    expect(resumir(rs)).toEqual({
      aprovadas: 6,
      reprovadas: 1,
      naoDetectadas: 1,
      duplicados: 0,
      rendimento: 86,
    });
    expect(rs.find((r) => r.posicao === 6)!.sn).toBe('EC-2701-001206');
    expect(csv(rs)).toHaveLength(LOTE.length + 1);
  });
});

describe('44.8 workshop bench', () => {
  it('each defect fails exactly one test', () => {
    expect(rodarOficina('nenhum').every((t) => t.passou)).toBe(true);
    for (const d of DEFEITOS.filter((x) => x.id !== 'nenhum'))
      expect(rodarOficina(d.id).filter((t) => !t.passou)).toHaveLength(1);
  });

  it('draws are reproducible and vary', () => {
    const vistos = new Set<string>();
    for (let s = 0; s < 60; s++) vistos.add(sortear(s));
    expect(vistos.size).toBe(DEFEITOS.length);
    for (let s = 0; s < 60; s++) expect(sortear(s, sortear(s))).not.toBe(sortear(s));
  });
});

describe('44.2 robust script needs a timeout', () => {
  it('hangs with timeout=None too', () => {
    expect(rodar(COMANDOS_PADRAO, null, 'muda', true).resultado).toBe('travado');
  });
});
