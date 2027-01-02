/**
 * Lesson 51.6: the update gate of the door lock. Each offered image has a
 * version, a security counter and a signature key; the device keeps the
 * installed version and a monotonic counter (in OTP). With both checks on,
 * only images signed by the production key with a counter at least the
 * stored one get in; installing raises the stored counter. Pure, tested.
 */

export interface Oferta {
  id: string;
  versao: string;
  contador: number;
  chave: 'producao' | 'teste';
  /** Bytes changed after signing. */
  adulterada: boolean;
  nota: string;
}

export const OFERTAS: readonly Oferta[] = [
  {
    id: 'v1.5.0',
    versao: '1.5.0',
    contador: 3,
    chave: 'producao',
    adulterada: false,
    nota: 'Versão nova, com melhorias no aplicativo',
  },
  {
    id: 'v1.3.2',
    versao: '1.3.2',
    contador: 2,
    chave: 'producao',
    adulterada: false,
    nota: 'Versão antiga e verdadeira, com a falha do Bluetooth que a 1.4.0 corrigiu',
  },
  {
    id: 'v1.5.0-mod',
    versao: '1.5.0',
    contador: 3,
    chave: 'producao',
    adulterada: true,
    nota: 'A 1.5.0 com um byte trocado depois de assinada',
  },
  {
    id: 'v2.0.0-teste',
    versao: '2.0.0',
    contador: 4,
    chave: 'teste',
    adulterada: false,
    nota: 'Versão de laboratório, assinada com a chave de teste que circula na equipe',
  },
  {
    id: 'v1.6.0',
    versao: '1.6.0',
    contador: 4,
    chave: 'producao',
    adulterada: false,
    nota: 'Corrige uma falha grave e sobe o contador de segurança para 4',
  },
];

export interface Aparelho {
  versao: string;
  contador: number;
}

export const APARELHO: Aparelho = { versao: '1.4.0', contador: 3 };

export interface Checagens {
  assinatura: boolean;
  antiRollback: boolean;
}

export type Motivo = 'aceita' | 'assinatura' | 'chave' | 'rollback';

export interface Decisao {
  motivo: Motivo;
  aceita: boolean;
  /** Accepted something that should have been refused. */
  perigo: boolean;
  texto: string;
  depois: Aparelho;
}

export function instalar(ap: Aparelho, o: Oferta, c: Checagens): Decisao {
  const deveria = o.chave === 'producao' && !o.adulterada && o.contador >= ap.contador;
  const recusa = (motivo: Motivo, texto: string): Decisao => ({
    motivo,
    aceita: false,
    perigo: false,
    texto,
    depois: ap,
  });
  if (c.assinatura && o.adulterada)
    return recusa(
      'assinatura',
      'O SHA-256 da imagem não bate com o resumo assinado: alguém mudou a imagem depois da assinatura.',
    );
  if (c.assinatura && o.chave !== 'producao')
    return recusa(
      'chave',
      'A assinatura é válida, mas de uma chave que não é a de produção gravada no aparelho.',
    );
  if (c.antiRollback && o.contador < ap.contador)
    return recusa(
      'rollback',
      `Contador da imagem (${o.contador}) menor que o gravado no aparelho (${ap.contador}): versão antiga bloqueada.`,
    );
  const depois: Aparelho = {
    versao: o.versao,
    contador: c.antiRollback ? Math.max(ap.contador, o.contador) : ap.contador,
  };
  const subiu = depois.contador > ap.contador;
  return {
    motivo: 'aceita',
    aceita: true,
    perigo: !deveria,
    texto: deveria
      ? `Instalada.${subiu ? ` O contador gravado subiu para ${depois.contador}: versões com contador menor não entram mais.` : ''}`
      : o.adulterada
        ? 'Instalada uma imagem adulterada: o aparelho roda código que ninguém da empresa assinou.'
        : o.chave === 'teste'
          ? 'Instalada uma versão assinada com a chave de teste. Quem tiver essa chave controla o aparelho.'
          : 'Instalada uma versão antiga, com uma falha conhecida e publicada. O atacante só precisou mandar o arquivo verdadeiro de antes.',
    depois,
  };
}

export const ATUALIZAR_C = `/* Cabeçalho que vai na frente de cada imagem */
typedef struct {
    uint32_t magica;            /* 0x51A7E5A1 */
    uint32_t tamanho;           /* bytes da imagem */
    uint8_t  versao[3];         /* 1.6.0: só para mostrar */
    uint32_t contador;          /* de segurança: é o que vale */
    uint8_t  assinatura[64];    /* ECDSA P-256 do resumo */
} cabecalho_t;

bool aceitar_imagem(const cabecalho_t *c, const uint8_t *img) {
    uint8_t resumo[32];
    sha256_cabecalho_e_imagem(c, img, resumo);  /* o contador entra no resumo */
    if (!ecdsa_p256_verificar(CHAVE_PRODUCAO, resumo, c->assinatura)) {
        return false;                 /* adulterada ou de outra chave */
    }
    if (c->contador < otp_ler_contador()) {
        return false;                 /* versão antiga: anti-rollback */
    }
    return true;                      /* o contador sobe só depois do boot bom */
}`;
