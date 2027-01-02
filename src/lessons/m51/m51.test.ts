import { describe, expect, it } from 'vitest';
import * as cripto from './cripto';
import { AMEACAS, ORCAMENTO, nivel, resumir, risco } from './ameacas';
import { bootar } from './boot';
import { LOCAIS, SEGREDOS, avaliar } from './chaves';
import { placaNova, tentar } from './protecao';
import { APARELHO, OFERTAS, instalar } from './atualizacao';
import { ATAQUE, BASE, entradaBytes, executar } from './pilha';
import { PIN, atacar, medir } from './tempo';
import { ITENS, relatorio, relatorioTexto } from './auditoria';

const oferta = (id: string) => OFERTAS.find((o) => o.id === id)!;

describe('51.1 threat model', () => {
  it('has seven high risks that fit the budget with one week left', () => {
    expect(resumir(new Set()).altos).toBe(7);
    const altos = AMEACAS.filter((a) => nivel(risco(a, false)) === 'alto');
    const custo = altos.reduce((s, a) => s + a.mitigacao.semanas, 0);
    expect(custo).toBe(ORCAMENTO - 1);
    const r = resumir(new Set(altos.map((a) => a.id)));
    expect(r.pronto).toBe(true);
    expect(r.sobra).toBe(1);
  });

  it('flags a plan over budget', () => {
    expect(resumir(new Set(AMEACAS.map((a) => a.id))).estourou).toBe(true);
  });
});

describe('51.2 cryptography', () => {
  it('matches the standard test vectors', () => {
    const { sha256, hmacSha256, crc32, bytes, hex } = cripto;
    expect(hex(sha256(bytes('abc')))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(hex(sha256(bytes('')))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(hex(sha256(new Uint8Array(1000).fill(0x61))).slice(0, 16)).toBe('41edece42d63e8d9');
    expect(hex(hmacSha256(bytes('Jefe'), bytes('what do ya want for nothing?')))).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );
    expect(crc32(bytes('123456789'))).toBe(0xcbf43926);
  });

  it('changes about half of the hash bits when one bit flips', () => {
    const m = cripto.bytes('ABRIR 1');
    const d = cripto.bitsDiferentes(cripto.sha256(m), cripto.sha256(cripto.trocarBit(m, 6, 1)));
    expect(d).toBeGreaterThan(90);
    expect(d).toBeLessThan(166);
  });

  it('knows who can forge what', () => {
    const r = cripto.receber;
    expect(r('crc', 'ruido', false).aceita).toBe(false);
    expect(r('crc', 'atacante', false).aceita).toBe(true);
    expect(r('hash', 'atacante', false).aceita).toBe(true);
    expect(r('hmac', 'atacante', false).aceita).toBe(false);
    expect(r('hmac', 'chave-vazada', false).aceita).toBe(true);
    expect(r('assinatura', 'chave-vazada', false).aceita).toBe(false);
    expect(r('assinatura', 'reenvio', false).aceita).toBe(true);
    expect(r('assinatura', 'reenvio', true).aceita).toBe(false);
    expect(r('crc', 'reenvio', true).aceita).toBe(true);
  });
});

describe('51.3 secure boot', () => {
  it('runs anything without secure boot', () => {
    expect(bootar('aplicacao', false, 'efuse').resultado).toBe('alterado');
    expect(bootar('nenhum', false, 'efuse').resultado).toBe('original');
  });

  it('refuses changed images with the key in eFuses', () => {
    expect(bootar('nenhum', true, 'efuse').resultado).toBe('original');
    expect(bootar('aplicacao', true, 'efuse').resultado).toBe('recusado');
    expect(bootar('bootloader', true, 'efuse').resultado).toBe('recusado');
    expect(bootar('chave-propria', true, 'efuse').resultado).toBe('recusado');
  });

  it('falls to an own key when the public key is in the flash', () => {
    expect(bootar('chave-propria', true, 'flash').resultado).toBe('alterado');
  });
});

describe('51.4 keys', () => {
  it('has exactly one best place per secret', () => {
    for (const s of SEGREDOS) {
      const notas = LOCAIS.map((l) => avaliar(s, l.id).nota);
      expect(notas.filter((n) => n === 'melhor')).toHaveLength(1);
      for (const l of LOCAIS) expect(avaliar(s, l.id).texto.length).toBeGreaterThan(10);
    }
    expect(avaliar(SEGREDOS[0]!, 'codigo').nota).toBe('ruim');
  });
});

describe('51.5 debug port', () => {
  it('follows the three levels', () => {
    const p0 = placaNova();
    expect(tentar(p0, 'ler-flash').efeito).toBe('permitido');
    const p1 = { ...p0, nivel: 1 as const };
    expect(tentar(p1, 'conectar').efeito).toBe('permitido');
    expect(tentar(p1, 'ler-flash').efeito).toBe('bloqueado');
    const volta = tentar(p1, 'voltar-nivel-0');
    expect(volta.efeito).toBe('apagado');
    expect(volta.placa.firmware).toBe(false);
    expect(tentar(volta.placa, 'console').efeito).toBe('bloqueado');
    const p2 = { ...p0, nivel: 2 as const };
    expect(tentar(p2, 'conectar').efeito).toBe('bloqueado');
    expect(tentar(p2, 'voltar-nivel-0').efeito).toBe('bloqueado');
  });

  it('does not close the console or the external flash', () => {
    const p2 = { ...placaNova(), nivel: 2 as const };
    expect(tentar(p2, 'console').efeito).toBe('permitido');
    expect(tentar(p2, 'flash-externa').efeito).toBe('permitido');
    expect(tentar({ ...p2, externaCripto: true }, 'flash-externa').efeito).toBe('bloqueado');
  });
});

describe('51.6 signed update', () => {
  const tudo = { assinatura: true, antiRollback: true };
  it('accepts only good images', () => {
    expect(instalar(APARELHO, oferta('v1.5.0'), tudo).aceita).toBe(true);
    expect(instalar(APARELHO, oferta('v1.3.2'), tudo).motivo).toBe('rollback');
    expect(instalar(APARELHO, oferta('v1.5.0-mod'), tudo).motivo).toBe('assinatura');
    expect(instalar(APARELHO, oferta('v2.0.0-teste'), tudo).motivo).toBe('chave');
  });

  it('raises the counter and then blocks 1.5.0', () => {
    const d = instalar(APARELHO, oferta('v1.6.0'), tudo);
    expect(d.depois.contador).toBe(4);
    expect(instalar(d.depois, oferta('v1.5.0'), tudo).motivo).toBe('rollback');
  });

  it('lets the danger in with a check off', () => {
    const d = instalar(APARELHO, oferta('v1.3.2'), { assinatura: true, antiRollback: false });
    expect(d.aceita && d.perigo).toBe(true);
  });
});

describe('51.7 buffer overflow', () => {
  const vul = { corrigido: false, canario: false, mpu: false };
  it('fits seven letters', () => {
    expect(executar(entradaBytes('JOANA'), vul).desfecho).toBe('ok');
    expect(executar(entradaBytes('ABCDEFG'), vul).desfecho).toBe('ok');
  });

  it('breaks the return address past seven letters', () => {
    expect(executar(entradaBytes('ABCDEFGH'), vul).desfecho).toBe('desvio');
    const q = executar(entradaBytes('AAAAAAAAAAAAAAAA'), vul);
    expect(q.desfecho).toBe('hardfault');
    expect(q.retorno).toBe(0x41414141);
  });

  it('runs the attacker bytes unless the MPU or the canary stop it', () => {
    const q = executar(ATAQUE, vul);
    expect(q.desfecho).toBe('executou');
    expect(q.retorno).toBe(BASE + 1);
    expect(executar(ATAQUE, { ...vul, mpu: true }).desfecho).toBe('mpu');
    expect(executar(ATAQUE, { ...vul, canario: true }).desfecho).toBe('canario');
    expect(executar(entradaBytes('ABCDEFGH'), { ...vul, canario: true }).desfecho).toBe('canario');
  });

  it('refuses long names when fixed', () => {
    const q = executar(ATAQUE, { ...vul, corrigido: true });
    expect(q.desfecho).toBe('recusado');
    expect(q.corrompidos).toHaveLength(0);
  });
});

describe('51.8 timing', () => {
  it('leaks one digit at a time with the naive compare', () => {
    expect(medir('7000', false).comparados).toBe(2);
    expect(medir('1000', false).comparados).toBe(1);
    const a = atacar(false);
    expect(a.descoberto).toBe(PIN);
    expect(a.tentativas).toBe(40);
  });

  it('leaks nothing with the constant-time compare', () => {
    expect(medir('7000', true).comparados).toBe(4);
    expect(medir(PIN, true).ok).toBe(true);
    expect(atacar(true).acertou).toBe(false);
  });
});

describe('51.9 audit', () => {
  it('has eight problems among twelve items', () => {
    expect(ITENS).toHaveLength(12);
    expect(ITENS.filter((i) => i.certo === 'problema')).toHaveLength(8);
    for (const i of ITENS) if (i.certo === 'problema') expect(i.correcao).toBeTruthy();
  });

  it('builds the report', () => {
    const marcas = Object.fromEntries(ITENS.map((i) => [i.id, i.certo]));
    const r = relatorio(marcas);
    expect(r.certos).toBe(12);
    expect(r.problemasAchados).toHaveLength(8);
    expect(relatorioTexto(r)).toContain('1. [ALTA]');
    expect(relatorio({ tls: 'problema' }).falsosAlarmes).toHaveLength(1);
  });
});
