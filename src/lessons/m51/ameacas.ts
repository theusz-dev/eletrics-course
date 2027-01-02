/**
 * Lesson 51.1: the threat model of a connected door lock. Each threat has a
 * surface, who can exploit it, a likelihood and an impact (1 to 3); risk is
 * the product. Mitigations cost engineering weeks and lower the likelihood
 * or the impact. Pure, tested.
 */

export type Superficie = 'radio' | 'rede' | 'nuvem' | 'fisica' | 'atualizacao';
export type Nivel = 'alto' | 'medio' | 'baixo';

export interface Mitigacao {
  texto: string;
  semanas: number;
  /** New likelihood or impact when the mitigation is in place. */
  p?: number;
  i?: number;
}

export interface Ameaca {
  id: string;
  titulo: string;
  superficie: Superficie;
  atacante: string;
  /** What is lost. */
  ativo: string;
  p: number;
  i: number;
  mitigacao: Mitigacao;
}

export const SUPERFICIES: Record<Superficie, string> = {
  radio: 'Rádio (BLE)',
  rede: 'Rede local (Wi-Fi)',
  nuvem: 'Nuvem e aplicativo',
  fisica: 'Acesso físico à placa',
  atualizacao: 'Atualização',
};

export const AMEACAS: readonly Ameaca[] = [
  {
    id: 'reenvio-ble',
    titulo: 'Gravar o "abrir" do celular pelo rádio e reenviar depois',
    superficie: 'radio',
    atacante: 'Alguém na calçada com um rádio de R$ 100',
    ativo: 'A porta fechada',
    p: 3,
    i: 3,
    mitigacao: { texto: 'Desafio e resposta com contador em cada abertura', semanas: 2, p: 1 },
  },
  {
    id: 'senha-de-fabrica',
    titulo: 'Senha de fábrica igual em todas as fechaduras',
    superficie: 'radio',
    atacante: 'Qualquer pessoa que leia um fórum',
    ativo: 'A porta fechada, em todas as casas',
    p: 3,
    i: 3,
    mitigacao: { texto: 'Segredo único por aparelho, gravado na fábrica', semanas: 2, p: 1 },
  },
  {
    id: 'conta-do-app',
    titulo: 'Entrar na conta do dono com uma senha vazada de outro site',
    superficie: 'nuvem',
    atacante: 'Robôs que testam senhas vazadas',
    ativo: 'A porta e o histórico de quem entrou',
    p: 2,
    i: 3,
    mitigacao: { texto: 'Verificação em duas etapas e limite de tentativas', semanas: 1, p: 1 },
  },
  {
    id: 'mqtt-sem-tls',
    titulo: 'Comandos e códigos passando sem criptografia pelo Wi-Fi',
    superficie: 'rede',
    atacante: 'Alguém na mesma rede, como um visitante',
    ativo: 'Os códigos de acesso e a porta',
    p: 2,
    i: 3,
    mitigacao: { texto: 'TLS com certificado único por aparelho', semanas: 3, p: 1 },
  },
  {
    id: 'ota-sem-assinatura',
    titulo: 'Atualização aceita qualquer arquivo que chegue',
    superficie: 'atualizacao',
    atacante: 'Quem invadir o servidor ou a rede',
    ativo: 'Todas as fechaduras de uma vez',
    p: 2,
    i: 3,
    mitigacao: { texto: 'Atualização assinada e verificada no boot', semanas: 3, p: 1 },
  },
  {
    id: 'swd-aberto',
    titulo: 'Porta de depuração aberta: ler a flash inteira com uma sonda',
    superficie: 'fisica',
    atacante: 'Quem tiver a placa na mão por 10 minutos',
    ativo: 'O firmware e os segredos daquele aparelho',
    p: 2,
    i: 3,
    mitigacao: { texto: 'Travar a depuração e a leitura da flash', semanas: 1, p: 1 },
  },
  {
    id: 'console-uart',
    titulo: 'Console de manutenção da fábrica esquecido na serial',
    superficie: 'fisica',
    atacante: 'Quem abrir a tampa e achar os pinos',
    ativo: 'O controle total daquele aparelho',
    p: 2,
    i: 3,
    mitigacao: { texto: 'Tirar o console do firmware de produção', semanas: 1, p: 1 },
  },
  {
    id: 'flash-externa',
    titulo: 'Senha do Wi-Fi do cliente em texto na flash externa',
    superficie: 'fisica',
    atacante: 'Quem achar a fechadura no lixo',
    ativo: 'A rede da casa',
    p: 2,
    i: 2,
    mitigacao: { texto: 'Criptografar a flash com chave do próprio chip', semanas: 2, p: 1 },
  },
  {
    id: 'drenar-bateria',
    titulo: 'Pedidos de conexão sem parar até a bateria acabar',
    superficie: 'radio',
    atacante: 'Alguém na calçada',
    ativo: 'Poder entrar em casa',
    p: 2,
    i: 2,
    mitigacao: {
      texto: 'Limite de conexões, aviso de bateria fraca e chave mecânica',
      semanas: 1,
      i: 1,
    },
  },
];

export const ORCAMENTO = 14;

export function nivel(risco: number): Nivel {
  return risco >= 6 ? 'alto' : risco >= 3 ? 'medio' : 'baixo';
}

export function risco(a: Ameaca, mitigada: boolean): number {
  const p = mitigada ? (a.mitigacao.p ?? a.p) : a.p;
  const i = mitigada ? (a.mitigacao.i ?? a.i) : a.i;
  return p * i;
}

export interface Resumo {
  gasto: number;
  sobra: number;
  estourou: boolean;
  altos: number;
  total: number;
  /** No high risk left and within the budget. */
  pronto: boolean;
}

export function resumir(escolhidas: ReadonlySet<string>): Resumo {
  let gasto = 0;
  let altos = 0;
  let total = 0;
  for (const a of AMEACAS) {
    const m = escolhidas.has(a.id);
    if (m) gasto += a.mitigacao.semanas;
    const r = risco(a, m);
    total += r;
    if (nivel(r) === 'alto') altos++;
  }
  const estourou = gasto > ORCAMENTO;
  return {
    gasto,
    sobra: ORCAMENTO - gasto,
    estourou,
    altos,
    total,
    pronto: altos === 0 && !estourou,
  };
}
