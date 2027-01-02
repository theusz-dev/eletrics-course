/**
 * Lesson 43.6: a TLS 1.3 handshake from the device's point of view, step by
 * step, with the checks that make it secure and the scenarios that break
 * each one (expired certificate, clock not set, fake server, wrong name,
 * missing client certificate) and what happens if verification is off.
 */

export type TlsScenario = 'ok' | 'vencido' | 'relogio' | 'falso' | 'nome' | 'sem-cert-cliente';

export const TLS_SCENARIOS: readonly { id: TlsScenario; name: string; story: string }[] = [
  {
    id: 'ok',
    name: 'Tudo certo',
    story: 'O servidor verdadeiro, com certificado válido, e o relógio do dispositivo acertado.',
  },
  {
    id: 'vencido',
    name: 'Certificado vencido',
    story: 'O certificado do servidor venceu ontem e ninguém renovou.',
  },
  {
    id: 'relogio',
    name: 'Relógio em 1970',
    story:
      'O dispositivo acabou de ligar, sem bateria de relógio, e ainda não acertou a hora pela rede.',
  },
  {
    id: 'falso',
    name: 'Servidor falso',
    story:
      'Alguém na mesma rede Wi-Fi responde no lugar do servidor, com um certificado feito por ele mesmo.',
  },
  {
    id: 'nome',
    name: 'Nome errado',
    story: 'O servidor apresenta um certificado válido, mas emitido para outro domínio.',
  },
  {
    id: 'sem-cert-cliente',
    name: 'Sem certificado do cliente',
    story: 'O broker exige TLS mútuo, e este dispositivo não recebeu um certificado na fábrica.',
  },
];

export type StepStatus = 'ok' | 'falha' | 'pulado' | 'nao-chegou';

export interface TlsStep {
  id: string;
  who: 'dispositivo' | 'servidor';
  title: string;
  detail: string;
  status: StepStatus;
  error?: string;
}

export interface TlsResult {
  steps: TlsStep[];
  connected: boolean;
  /** Connected to someone who is not the real server. */
  compromised: boolean;
}

export function handshake(sc: TlsScenario, verifyPeer: boolean, mutual: boolean): TlsResult {
  const fails: Partial<Record<string, string>> = {};
  if (sc === 'falso')
    fails.cadeia =
      'A cadeia não termina numa autoridade em que o dispositivo confia (X509: not trusted)';
  if (sc === 'vencido') fails.validade = 'O certificado venceu (X509: expired)';
  if (sc === 'relogio')
    fails.validade =
      'Para um relógio em 1970, o certificado ainda não começou a valer (X509: future)';
  if (sc === 'nome')
    fails.nome = 'O nome no certificado não é o do servidor pedido (X509: CN mismatch)';
  const needClient = mutual || sc === 'sem-cert-cliente';
  const verifySteps = ['cadeia', 'validade', 'nome', 'prova'];
  const defs: Omit<TlsStep, 'status'>[] = [
    {
      id: 'hello',
      who: 'dispositivo',
      title: 'ClientHello',
      detail:
        'Versões e cifras aceitas, uma chave pública efêmera (ECDHE) e o nome do servidor (SNI).',
    },
    {
      id: 'server-hello',
      who: 'servidor',
      title: 'ServerHello',
      detail: 'A cifra escolhida e a chave efêmera do servidor. Daqui em diante, tudo vai cifrado.',
    },
    {
      id: 'certificado',
      who: 'servidor',
      title: 'Certificate',
      detail: 'O certificado do servidor e o intermediário que o assinou.',
    },
    {
      id: 'cadeia',
      who: 'dispositivo',
      title: 'Confere a cadeia',
      detail: 'Cada certificado está assinado pelo seguinte, até uma raiz gravada no firmware.',
    },
    {
      id: 'validade',
      who: 'dispositivo',
      title: 'Confere a validade',
      detail:
        'A data de hoje, pelo relógio do dispositivo, está entre o início e o fim do certificado.',
    },
    {
      id: 'nome',
      who: 'dispositivo',
      title: 'Confere o nome',
      detail: 'O nome no certificado é o do servidor que o dispositivo pediu.',
    },
    {
      id: 'prova',
      who: 'servidor',
      title: 'CertificateVerify',
      detail:
        'O servidor assina o resumo da conversa com a chave privada do certificado: prova que é o dono.',
    },
    {
      id: 'cliente',
      who: 'dispositivo',
      title: 'Certificado do cliente',
      detail:
        'No TLS mútuo, o dispositivo manda o próprio certificado e prova que tem a chave privada.',
    },
    {
      id: 'finished',
      who: 'dispositivo',
      title: 'Finished',
      detail: 'Os dois lados confirmam que viram a mesma conversa. O canal está pronto.',
    },
  ];
  const steps: TlsStep[] = [];
  let failed = false;
  for (const d of defs) {
    if (d.id === 'cliente' && !needClient) {
      steps.push({ ...d, status: 'pulado' });
      continue;
    }
    if (failed) {
      steps.push({ ...d, status: 'nao-chegou' });
      continue;
    }
    if (verifySteps.includes(d.id) && d.who === 'dispositivo' && !verifyPeer) {
      steps.push({ ...d, status: 'pulado' });
      continue;
    }
    const err = fails[d.id];
    if (err) {
      steps.push({ ...d, status: 'falha', error: err });
      failed = true;
      continue;
    }
    if (d.id === 'cliente' && sc === 'sem-cert-cliente') {
      steps.push({
        ...d,
        status: 'falha',
        error: 'O servidor encerra: certificado do cliente ausente (alerta certificate_required)',
      });
      failed = true;
      continue;
    }
    steps.push({ ...d, status: 'ok' });
  }
  const connected = !failed;
  return { steps, connected, compromised: connected && sc === 'falso' };
}

/** Rough RAM for the handshake on a small microcontroller (mbedTLS-like). */
export const TLS_MEMORY: readonly { what: string; kb: number }[] = [
  { what: 'Buffers de entrada e saída do TLS (registros de até 16 KB)', kb: 32 },
  { what: 'Cadeia de certificados RSA-2048 sendo verificada', kb: 6 },
  { what: 'Cadeia de certificados ECDSA P-256 sendo verificada', kb: 2 },
  { what: 'Contexto da sessão, chaves e hash da conversa', kb: 3 },
];
