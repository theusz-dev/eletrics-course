/**
 * Lesson 51.3: a secure boot chain. The ROM checks the bootloader, the
 * bootloader checks the application, each against a signature made by the
 * maker's private key. A signature is modeled as {key, digest}: it checks
 * when the key is the trusted one and the digest is the SHA-256 of the image
 * that is in the flash. The trusted key lives in eFuses (immutable) or, in
 * the wrong design, in the flash. Pure, tested.
 */
import { bytes, hex, sha256 } from './cripto';

export type Ataque = 'nenhum' | 'aplicacao' | 'bootloader' | 'chave-propria';
export type Chave = 'fabricante' | 'atacante';
export type Resultado = 'original' | 'alterado' | 'recusado';

export interface Imagem {
  nome: string;
  conteudo: string;
  assinatura: { chave: Chave; resumo: string } | null;
}

const BOOT_OK = 'bootloader 2.1: confere a aplicação antes de pular';
const BOOT_MAU = 'bootloader 2.1 alterado: pula direto para a aplicação';
const APP_OK = 'fechadura 1.4.0: abre só com o código certo';
const APP_MAU = 'fechadura 1.4.0 alterada: abre com qualquer código';

export const resumo = (s: string) => hex(sha256(bytes(s)));

function assinada(nome: string, conteudo: string, chave: Chave): Imagem {
  return { nome, conteudo, assinatura: { chave, resumo: resumo(conteudo) } };
}

export interface Flash {
  bootloader: Imagem;
  aplicacao: Imagem;
  /** Only used when the design keeps the public key in the flash. */
  chaveNaFlash: Chave;
}

/** The flash after the attack. The attacker never has the maker's private key. */
export function flashDepois(ataque: Ataque): Flash {
  const boot = assinada('bootloader', BOOT_OK, 'fabricante');
  const app = assinada('aplicação', APP_OK, 'fabricante');
  switch (ataque) {
    case 'nenhum':
      return { bootloader: boot, aplicacao: app, chaveNaFlash: 'fabricante' };
    case 'aplicacao':
      // Changes the code and keeps the old signature: nothing else to do.
      return {
        bootloader: boot,
        aplicacao: { ...app, conteudo: APP_MAU },
        chaveNaFlash: 'fabricante',
      };
    case 'bootloader':
      return {
        bootloader: { ...boot, conteudo: BOOT_MAU },
        aplicacao: { ...app, conteudo: APP_MAU },
        chaveNaFlash: 'fabricante',
      };
    case 'chave-propria':
      // Makes a key pair, writes the public key where the chip looks for it
      // and signs its own images.
      return {
        bootloader: assinada('bootloader', BOOT_MAU, 'atacante'),
        aplicacao: assinada('aplicação', APP_MAU, 'atacante'),
        chaveNaFlash: 'atacante',
      };
  }
}

export interface Linha {
  etapa: string;
  texto: string;
  ok: boolean;
}

export interface Boot {
  linhas: Linha[];
  resultado: Resultado;
}

function conferir(img: Imagem, confiavel: Chave, quem: string): Linha[] {
  const calculado = resumo(img.conteudo);
  if (!img.assinatura) return [{ etapa: quem, texto: `${img.nome} sem assinatura`, ok: false }];
  const linhas: Linha[] = [
    {
      etapa: quem,
      texto: `SHA-256 do ${img.nome}: ${calculado.slice(0, 16)}…`,
      ok: true,
    },
  ];
  const chaveOk = img.assinatura.chave === confiavel;
  const resumoOk = img.assinatura.resumo === calculado;
  linhas.push({
    etapa: quem,
    texto: chaveOk
      ? resumoOk
        ? `assinatura confere (resumo assinado: ${img.assinatura.resumo.slice(0, 16)}…)`
        : `assinatura não confere: o resumo assinado era ${img.assinatura.resumo.slice(0, 16)}…`
      : 'assinatura feita por uma chave que não é a gravada no chip',
    ok: chaveOk && resumoOk,
  });
  return linhas;
}

/**
 * Runs the boot. `seguro`: the ROM and the bootloader check signatures.
 * `chaveEm`: where the ROM reads the trusted public key from.
 */
export function bootar(ataque: Ataque, seguro: boolean, chaveEm: 'efuse' | 'flash'): Boot {
  const f = flashDepois(ataque);
  const alterado = ataque !== 'nenhum';
  const linhas: Linha[] = [
    { etapa: 'ROM', texto: 'reset: a ROM do chip começa a rodar', ok: true },
  ];
  if (!seguro) {
    linhas.push({ etapa: 'ROM', texto: 'boot seguro desligado: pula para o bootloader', ok: true });
    linhas.push({ etapa: 'bootloader', texto: 'pula para a aplicação', ok: true });
    linhas.push({ etapa: 'aplicação', texto: f.aplicacao.conteudo, ok: !alterado });
    return { linhas, resultado: alterado ? 'alterado' : 'original' };
  }
  const confiavel: Chave = chaveEm === 'efuse' ? 'fabricante' : f.chaveNaFlash;
  linhas.push({
    etapa: 'ROM',
    texto:
      chaveEm === 'efuse'
        ? 'lê o resumo da chave pública nos eFuses (gravados na fábrica, imutáveis)'
        : 'lê a chave pública na flash (que pode ser regravada)',
    ok: true,
  });
  const b = conferir(f.bootloader, confiavel, 'ROM');
  linhas.push(...b);
  if (!b.every((l) => l.ok)) {
    linhas.push({ etapa: 'ROM', texto: 'recusa o bootloader e para', ok: false });
    return { linhas, resultado: 'recusado' };
  }
  const bootAlterado = f.bootloader.conteudo === BOOT_MAU;
  linhas.push({ etapa: 'ROM', texto: 'pula para o bootloader', ok: !bootAlterado });
  if (bootAlterado) {
    linhas.push({
      etapa: 'bootloader',
      texto: 'não confere nada: pula para a aplicação',
      ok: false,
    });
    linhas.push({ etapa: 'aplicação', texto: f.aplicacao.conteudo, ok: false });
    return { linhas, resultado: 'alterado' };
  }
  const a = conferir(f.aplicacao, confiavel, 'bootloader');
  linhas.push(...a);
  if (!a.every((l) => l.ok)) {
    linhas.push({
      etapa: 'bootloader',
      texto: 'recusa a aplicação e fica no modo de recuperação',
      ok: false,
    });
    return { linhas, resultado: 'recusado' };
  }
  linhas.push({ etapa: 'bootloader', texto: 'pula para a aplicação', ok: true });
  linhas.push({ etapa: 'aplicação', texto: f.aplicacao.conteudo, ok: true });
  return { linhas, resultado: 'original' };
}

export const VERIFICAR_C = `/* No bootloader: conferir a aplicação antes de pular */
const uint8_t *img = (const uint8_t *)APP_INICIO;
const cabecalho_t *cab = (const cabecalho_t *)img;

uint8_t resumo[32];
sha256(img + sizeof(cabecalho_t), cab->tamanho, resumo);

/* Chave pública: no próprio bootloader, que a ROM já conferiu */
if (!ecdsa_p256_verificar(CHAVE_PUBLICA, resumo, cab->assinatura)) {
    modo_recuperacao();        /* nunca pula para código não conferido */
}
pular_para(APP_INICIO + sizeof(cabecalho_t));`;
