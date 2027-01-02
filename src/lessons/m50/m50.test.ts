import { describe, expect, it } from 'vitest';
import * as bus from './barramento';
import * as mb from './escravo';
import * as vr from './varredura';
import * as co from './canopen';
import * as ec from './ethercat';
import * as io from './iolink';
import * as pi from './piramide';
import * as tr from './transmissor';

describe('50.1 determinism', () => {
  it('the main-loop firmware has a fine average and a bad worst case', () => {
    const laco = pi.estatisticas(pi.temposDeResposta('laco'), 20);
    const ev = pi.estatisticas(pi.temposDeResposta('eventos'), 20);
    expect(laco.media).toBeLessThan(10);
    expect(laco.pior).toBeGreaterThan(40);
    expect(laco.atrasados).toBeGreaterThan(5);
    expect(ev.pior).toBeLessThan(1.5);
    expect(ev.atrasados).toBe(0);
    expect(pi.histograma(pi.temposDeResposta('laco')).reduce((a, b) => a + b, 0)).toBe(1000);
  });
});

describe('50.2 RS-485', () => {
  it('computes the idle voltage of the lesson', () => {
    expect(bus.repouso({ terminacao: 'duas', polarizacao: 'certa' })).toBeCloseTo(0.245, 2);
    expect(bus.repouso({ terminacao: 'duas', polarizacao: 'fraca' })).toBeLessThan(bus.LIMIAR);
    expect(bus.repouso({ terminacao: 'todas', polarizacao: 'certa' })).toBeLessThan(bus.LIMIAR);
    expect(bus.repouso({ terminacao: 'duas', polarizacao: 'nenhuma' })).toBe(0);
    expect(bus.polarizacaoPara(60, 0.25)).toBeCloseTo(570, 0);
  });

  it('a matched line has no reflections; an open one rings', () => {
    const term = bus.onda({ terminacao: 'duas', metros: 300, baud: 115200 });
    expect(term.transicoes).toBe(2);
    expect(term.amostrasCertas).toBe(true);
    expect(bus.gama(120)).toBe(0);
    expect(bus.gama(Infinity)).toBe(1);
    const aberto = bus.onda({ terminacao: 'nenhuma', metros: 300, baud: 115200 });
    expect(aberto.amostrasCertas && aberto.transicoes === 2).toBe(false);
    const curto = bus.onda({ terminacao: 'nenhuma', metros: 10, baud: 9600 });
    expect(curto.transicoes).toBe(2);
    expect(curto.amostrasCertas).toBe(true);
  });

  it('step response converges to 1', () => {
    for (const t of ['nenhuma', 'uma', 'duas', 'todas'] as const)
      expect(bus.degrau(1e6, 500, t)).toBeCloseTo(1, 3);
  });

  it('diagnoses the default bus and the fixed bus', () => {
    const mau = bus.diagnosticar({
      terminacao: 'nenhuma',
      polarizacao: 'nenhuma',
      metros: 300,
      baud: 115200,
      difTerra: 0,
      isolado: false,
    });
    expect(mau.problemas).toEqual(expect.arrayContaining(['repouso', 'reflexao']));
    const bom = bus.diagnosticar({
      terminacao: 'duas',
      polarizacao: 'certa',
      metros: 300,
      baud: 115200,
      difTerra: 0,
      isolado: false,
    });
    expect(bom.problemas).toEqual([]);
    const terra = bus.diagnosticar({
      ...bom,
      ...{ terminacao: 'duas', polarizacao: 'certa', metros: 300, baud: 115200 },
      difTerra: 12,
      isolado: false,
    });
    expect(terra.problemas).toContain('modo-comum');
    expect(
      bus.diagnosticar({
        terminacao: 'duas',
        polarizacao: 'certa',
        metros: 300,
        baud: 115200,
        difTerra: 12,
        isolado: true,
      }).problemas,
    ).toEqual([]);
    expect(
      bus.diagnosticar({
        terminacao: 'duas',
        polarizacao: 'certa',
        metros: 1200,
        baud: 115200,
        difTerra: 0,
        isolado: false,
      }).problemas,
    ).toContain('limite');
    expect(bus.amplitude('todas')).toBeLessThan(bus.AMPLITUDE_MIN + 0.2);
  });
});

describe('50.3 Modbus RTU server', () => {
  it('uses the real CRC and the lesson frames', () => {
    expect(mb.crc16([1, 3, 0, 0, 0, 1])).toBe(0x0a84);
    expect(
      mb.hexBytes(mb.montarPedido({ endereco: 1, funcao: 4, registrador: 0, quantidade: 1 })),
    ).toBe('01 04 00 00 00 01 31 CA');
    const t = mb.trocar(
      { endereco: 1, funcao: 4, registrador: 0, quantidade: 1 },
      mb.transmissorNovo(),
      19200,
    );
    expect(mb.hexBytes(t.resposta!)).toBe('01 04 02 09 08 BE A6');
    expect(t.resultado).toBe('ok');
    expect(mb.crcConfere(t.resposta!)).toBe(true);
  });

  it('computes t1.5 and t3.5', () => {
    expect(mb.tempos(9600).t35).toBeCloseTo(4.01, 2);
    expect(mb.tempos(19200).t15).toBeCloseTo(0.859, 3);
    expect(mb.tempos(115200).t35).toBe(1.75);
    expect(mb.duracao(8, 19200)).toBeCloseTo(4.58, 2);
  });

  it('answers exceptions and stays quiet when it must', () => {
    const t0 = mb.transmissorNovo();
    const exc = (p: mb.Pedido) => mb.trocar(p, t0, 19200).resposta;
    expect(mb.hexBytes(exc({ endereco: 1, funcao: 6, registrador: 2, valor: 900 })!)).toBe(
      '01 86 03 02 61',
    );
    expect(exc({ endereco: 1, funcao: 6, registrador: 7, valor: 1 })![2]).toBe(2);
    expect(exc({ endereco: 1, funcao: 5, registrador: 0, quantidade: 0xff00 })![1]).toBe(0x85);
    expect(
      mb.trocar({ endereco: 7, funcao: 4, registrador: 0, quantidade: 1 }, t0, 19200).resultado,
    ).toBe('sem-resposta');
    const bc = mb.trocar({ endereco: 0, funcao: 6, registrador: 3, valor: 50 }, t0, 19200);
    expect(bc.resposta).toBeNull();
    expect(bc.estado.holding[3]).toBe(50);
  });

  it('writes, calibrates and applies the offset', () => {
    const w = mb.trocar(
      { endereco: 1, funcao: 6, registrador: 2, valor: 150 },
      mb.transmissorNovo(),
      19200,
    );
    expect(w.resposta).toEqual(w.pedido);
    expect(mb.inputRegs(w.estado)[0]).toBe(2462);
    const m = mb.trocar(
      { endereco: 1, funcao: 16, registrador: 3, valores: [20, 9000] },
      mb.transmissorNovo(),
      19200,
    );
    expect(m.resultado).toBe('ok');
    expect(m.resposta!.length).toBe(8);
    expect(m.estado.holding.slice(3)).toEqual([20, 9000]);
    const neg = { ...mb.transmissorNovo(), bruto: -512 };
    expect(mb.inputRegs(neg)[0]).toBe(65536 - 512);
  });

  it('handles noise, gaps and slow firmware', () => {
    const p: mb.Pedido = { endereco: 1, funcao: 4, registrador: 0, quantidade: 1 };
    const t0 = mb.transmissorNovo();
    const bit = mb.trocar(p, t0, 19200, { bitTrocado: 2 });
    expect(bit.resultado).toBe('sem-resposta');
    expect(bit.estado.crcErrados).toBe(1);
    expect(mb.trocar(p, t0, 19200, { pausa: { antes: 4, ms: 1.5 } }).atendimentos[0]!.motivo).toBe(
      'incompleto',
    );
    expect(mb.trocar(p, t0, 9600, { pausa: { antes: 4, ms: 1.5 } }).resultado).toBe('ok');
    const longa = mb.trocar(p, t0, 19200, { pausa: { antes: 4, ms: 3 } });
    expect(longa.quadros.length).toBe(2);
    expect(longa.resultado).toBe('sem-resposta');
    expect(mb.trocar(p, t0, 19200, { atrasoMs: 120 }).resultado).toBe('tarde');
  });

  it('highlights the right line of the C listing', () => {
    const lines = mb.ESCRAVO_C.split('\n');
    expect(lines[mb.LINHA_DO_MOTIVO.crc - 1]).toContain('CRC errado');
    expect(lines[mb.LINHA_DO_MOTIVO.broadcast - 1]).toContain('broadcast');
    expect(lines[mb.LINHA_DO_MOTIVO.resposta - 1]).toContain('rs485_enviar');
    expect(lines[mb.LINHA_DO_MOTIVO.excecao - 1]).toContain('montar_excecao');
    expect(lines[mb.LINHA_DO_MOTIVO.incompleto - 1]).toContain('t1,5');
    expect(lines[mb.LINHA_DO_MOTIVO['outro-endereco'] - 1]).toContain('não é para mim');
  });
});

describe('50.4 polling and gateway', () => {
  const base: vr.Config = {
    baud: 19200,
    timeoutMs: 100,
    tentativas: 2,
    pularOffline: false,
    escravos: vr.ESCRAVOS_PADRAO,
  };
  const com = (end: number, estado: vr.EstadoEscravo) =>
    base.escravos.map((s) => (s.endereco === end ? { ...s, estado } : s));

  it('a dead server costs (1 + retries) × timeout every cycle', () => {
    const ok = vr.varrer(base);
    const morto = vr.varrer({ ...base, escravos: com(3, 'desligado') });
    const bom3 = vr.tempoTransacao(19200, 4);
    const perda = 3 * (mb.duracao(8, 19200) + 100 + mb.tempos(19200).t35);
    expect(morto.cicloMedio - ok.cicloMedio).toBeCloseTo(perda - bom3, 3);
    expect(morto.offline[3]).toBe(true);
    const pulando = vr.varrer({ ...base, escravos: com(3, 'desligado'), pularOffline: true });
    expect(pulando.cicloMedio).toBeLessThan(morto.cicloMedio / 3);
  });

  it('a slow server with a short timeout causes collisions', () => {
    expect(vr.varrer({ ...base, escravos: com(2, 'lento') }).colisoes).toBe(0);
    const r = vr.varrer({ ...base, timeoutMs: 50, escravos: com(2, 'lento') });
    expect(r.colisoes).toBeGreaterThan(0);
    expect(r.offline[2]).toBe(true);
  });

  it('builds Modbus TCP frames and gateway exceptions', () => {
    expect(mb.hexBytes(vr.quadroTcp(1, 3, [3, 0, 0, 0, 2]))).toBe(
      '00 01 00 00 00 06 03 03 00 00 00 02',
    );
    const c = { ...base, escravos: com(3, 'desligado') };
    const r = vr.varrer(c);
    const pass = vr.perguntarGateway(3, 'passagem', c, r);
    expect(pass.resposta.slice(7)).toEqual([0x83, 0x0b]);
    expect(pass.esperaMs).toBeGreaterThan(300);
    const cache = vr.perguntarGateway(3, 'cache', c, r);
    expect(cache.resposta.slice(7)).toEqual([0x83, 0x0b]);
    expect(cache.esperaMs).toBeLessThan(1);
    expect(vr.perguntarGateway(9, 'cache', c, r).resposta.slice(7)).toEqual([0x83, 0x0a]);
    expect(vr.perguntarGateway(1, 'cache', c, r).resposta[7]).toBe(3);
  });
});

describe('50.5 CANopen and J1939', () => {
  it('goes from boot-up to operational and sends PDOs only there', () => {
    let n = co.noNovo();
    let r = co.ligar(n);
    n = r.no;
    expect(r.quadros[0]).toMatchObject({ id: 0x705, dados: [0] });
    expect(co.passarTempo(n, 1000)).toEqual([]);
    n = co.escreverSdo(n, 0x1800, 5, 500).no;
    n = co.escreverSdo(n, 0x1017, 0, 1000).no;
    expect(co.passarTempo(n, 1000).map((q) => q.id)).toEqual([0x705]);
    r = co.comandoNmt(n, co.NMT.iniciar);
    n = r.no;
    expect(n.estado).toBe('operacional');
    const q = co.passarTempo(n, 1000);
    expect(q.filter((x) => x.id === 0x185)).toHaveLength(2);
    expect(q.find((x) => x.id === 0x705)!.dados).toEqual([0x05]);
    expect(q[0]!.dados).toEqual([235, 0]);
  });

  it('aborts bad SDO requests with the CiA 301 codes', () => {
    const n = co.ligar(co.noNovo()).no;
    const ro = co.escreverSdo(n, 0x1000, 0, 1, 4).quadros[1]!;
    expect(ro.dados.slice(0, 4)).toEqual([0x80, 0x00, 0x10, 0x00]);
    expect(co.lerLe(ro.dados.slice(4))).toBe(0x06010002);
    expect(co.lerLe(co.lerSdo(n, 0x2000, 0).quadros[1]!.dados.slice(4))).toBe(0x06020000);
    const op = co.comandoNmt(n, co.NMT.iniciar).no;
    expect(co.lerLe(co.escreverSdo(op, 0x1800, 5, 100).quadros[1]!.dados.slice(4))).toBe(
      0x08000022,
    );
    expect(co.lerSdo(n, 0x6000, 1).quadros[1]!.dados).toEqual([0x4b, 0x00, 0x60, 1, 235, 0, 0, 0]);
    const parado = co.comandoNmt(n, co.NMT.parar).no;
    expect(co.lerSdo(parado, 0x6000, 1).quadros).toHaveLength(1);
  });

  it('decodes the J1939 example', () => {
    expect(co.j1939(0x0cf00400)).toEqual({ prioridade: 3, pgn: 61444, origem: 0 });
    expect(co.rotacaoEec1([0, 0, 0, 0x40, 0x1f, 0, 0, 0])).toBe(1000);
  });
});

describe('50.6 EtherCAT', () => {
  it('times the cycle', () => {
    expect(ec.bytesDoQuadro(ec.nos(2))).toBe(84);
    expect(ec.bytesDoQuadro(ec.nos(8))).toBe(18 + 14 + 64 + 20);
    expect(ec.cicloEthercat(ec.nos(8))).toBeCloseTo(18.08, 2);
    expect(ec.cicloPorAparelho(ec.nos(8)) / ec.cicloEthercat(ec.nos(8))).toBeGreaterThan(50);
  });

  it('counts the working counter', () => {
    const p = ec.percurso(ec.nos(4));
    expect(p[p.length - 1]!.wkc).toBe(12);
    const q = ec.percurso(ec.nos(4), 2);
    expect(q[q.length - 1]!.wkc).toBe(6);
    expect(q[q.length - 1]!.trocou).toEqual([true, true, false, false]);
  });
});

describe('50.7 IO-Link and 4–20 mA', () => {
  it('restores the parameters into a replacement sensor with Data Storage', () => {
    let p = io.conectar(io.portaNova(true), io.SENSOR_ORIGINAL).porta;
    expect(io.dadosDeProcesso(p)!.saida).toBe(false);
    p = io.escreverPonto(p, 150).porta;
    expect(io.dadosDeProcesso(p)!.saida).toBe(true);
    const novo = io.conectar({ ...p, estado: 'vazia', sensor: null }, io.sensorNovoIgual()).porta;
    expect(novo.sensor!.pontoMm).toBe(150);
    let q = io.conectar(io.portaNova(false), io.SENSOR_ORIGINAL).porta;
    q = io.escreverPonto(q, 150).porta;
    const semBackup = io.conectar(
      { ...q, estado: 'vazia', sensor: null },
      io.sensorNovoIgual(),
    ).porta;
    expect(io.dadosDeProcesso(semBackup)!.saida).toBe(false);
    expect(io.conectar(p, io.sensorOutroModelo()).porta.estado).toBe('erro');
    expect(io.escreverPonto(p, 500).porta.sensor!.pontoMm).toBe(150);
  });

  it('scales 4–20 mA', () => {
    expect(io.corrente(50, 0, 200)).toBe(8);
    expect(io.valorDaCorrente(12, -50, 150)).toBe(50);
  });
});

describe('50.8 workshop transmitters', () => {
  const run = (d: tr.Defeito, op: tr.Operacao) =>
    tr
      .executarOperacao(d, op, tr.transmissorNovo())
      .linhas.map((l) => l.texto)
      .join('\n');

  it('the reference works', () => {
    expect(run('nenhum', 'temperatura')).toContain('23,12 °C');
    expect(run('nenhum', 'horas')).toContain('70.000 h');
    expect(run('nenhum', 'calibrar')).toContain('Escrita confirmada');
    expect(run('nenhum', 'broadcast')).toContain('ninguém responde');
  });

  it('each bug shows its symptom', () => {
    expect(run('menos-um', 'temperatura')).toContain('Exceção 2');
    expect(run('palavras', 'horas')).toContain('292.552.705 h');
    expect(run('crc-invertido', 'temperatura')).toContain('7 bytes recebidos');
    expect(run('de-cedo', 'temperatura')).toContain('6 bytes recebidos');
    expect(run('broadcast', 'broadcast')).toContain('Resposta a um broadcast');
    expect(run('flash-lenta', 'calibrar')).toContain('o ajuste agora vale 0,50 °C');
    expect(run('escala', 'temperatura')).toContain('2,31 °C');
  });

  it('has one right option per case', () => {
    expect(tr.CASOS).toHaveLength(7);
    for (const c of tr.CASOS) expect(c.opcoes.filter((o) => o.certo)).toHaveLength(1);
  });
});
