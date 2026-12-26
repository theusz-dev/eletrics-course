/**
 * Lesson 30.5: why a device on the home network cannot reach the internet.
 * A home router at 192.168.0.1/24 hands out addresses from .100 to .199 by
 * DHCP and answers DNS. Each case is a device configuration; the checks
 * are computed from it the way the network would behave.
 */

export const ROUTER = '192.168.0.1';
export const MASK = '255.255.255.0';
/** Addresses already in use on the network (the printer has a fixed one). */
export const TAKEN = ['192.168.0.1', '192.168.0.105', '192.168.0.120'];
export const PUBLIC_DNS = ['8.8.8.8', '1.1.1.1'];

export interface DeviceConfig {
  mode: 'automático (DHCP)' | 'manual';
  ip: string;
  mask: string;
  gateway: string;
  dns: string;
}

export interface NetCase {
  id: string;
  label: string;
  symptom: string;
  config: DeviceConfig;
  explanation: string;
}

export const CASES: NetCase[] = [
  {
    id: 'apipa',
    label: 'O aparelho não recebeu endereço do roteador (DHCP)',
    symptom: 'O notebook mostra "conectado, sem internet" no cabo novo.',
    config: {
      mode: 'automático (DHCP)',
      ip: '169.254.37.12',
      mask: '255.255.0.0',
      gateway: '',
      dns: '',
    },
    explanation:
      'Um endereço 169.254.x.x é o que o aparelho inventa para si quando ninguém responde ao pedido de DHCP. O problema está antes do IP: cabo, porta, Wi-Fi ou o DHCP do roteador. Comece pelo cabo e pela luz da porta.',
  },
  {
    id: 'gateway',
    label: 'Gateway errado',
    symptom: 'A impressora de rede funciona, mas a internet não abre neste computador.',
    config: {
      mode: 'manual',
      ip: '192.168.0.50',
      mask: MASK,
      gateway: '192.168.0.254',
      dns: '8.8.8.8',
    },
    explanation:
      'O endereço está na rede certa, por isso a impressora responde. Mas o gateway, a porta de saída para a internet, aponta para 192.168.0.254, onde não há ninguém. O roteador é o 192.168.0.1.',
  },
  {
    id: 'outra-rede',
    label: 'Endereço manual de outra rede',
    symptom: 'Depois da troca do roteador, a câmera com IP fixo sumiu do aplicativo.',
    config: {
      mode: 'manual',
      ip: '192.168.1.50',
      mask: MASK,
      gateway: '192.168.1.1',
      dns: '192.168.1.1',
    },
    explanation:
      'A câmera ficou com o endereço da rede do roteador antigo (192.168.1.x). O novo usa 192.168.0.x: ela não conversa com ninguém. Ponha a câmera em DHCP ou num endereço livre da rede nova, fora da faixa do DHCP.',
  },
  {
    id: 'dns',
    label: 'DNS que não responde',
    symptom: 'Os jogos online funcionam, mas nenhum site abre no navegador.',
    config: { mode: 'manual', ip: '192.168.0.60', mask: MASK, gateway: ROUTER, dns: '10.0.0.53' },
    explanation:
      'O caminho até a internet está bom: o ping em 8.8.8.8 responde. O que falha é o DNS, o "catálogo" que transforma nomes em endereços. 10.0.0.53 era o DNS de uma rede antiga. Use o do roteador ou um público.',
  },
  {
    id: 'conflito',
    label: 'Endereço repetido (conflito de IP)',
    symptom: 'A internet do PC do escritório cai e volta, e a impressora some de vez em quando.',
    config: { mode: 'manual', ip: '192.168.0.105', mask: MASK, gateway: ROUTER, dns: ROUTER },
    explanation:
      'Alguém pôs no PC, à mão, o 192.168.0.105, que fica dentro da faixa do DHCP. O roteador já tinha entregado esse número a outro aparelho, e os dois brigam por ele: cada um funciona por vez. Use DHCP ou um endereço livre fora da faixa do DHCP.',
  },
  {
    id: 'ok',
    label: 'Nada de errado na rede deste aparelho',
    symptom: 'O celular diz que o Wi-Fi está lento.',
    config: {
      mode: 'automático (DHCP)',
      ip: '192.168.0.142',
      mask: MASK,
      gateway: ROUTER,
      dns: ROUTER,
    },
    explanation:
      'Endereço, gateway e DNS estão certos e tudo responde. A lentidão está em outro lugar: sinal do Wi-Fi, canal ou a própria conexão. É assunto da aula de Wi-Fi.',
  },
];

function toInt(ip: string): number | null {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255))
    return null;
  return ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0;
}

/** Both addresses on the same network for this mask. */
export function sameNetwork(a: string, b: string, mask: string): boolean {
  const [x, y, m] = [toInt(a), toInt(b), toInt(mask)];
  if (x === null || y === null || m === null) return false;
  return (x & m) >>> 0 === (y & m) >>> 0;
}

export type CheckId = 'config' | 'roteador' | 'impressora' | 'ping-internet' | 'site';

export const CHECKS: { id: CheckId; label: string }[] = [
  { id: 'config', label: 'Ver a configuração de rede do aparelho' },
  { id: 'roteador', label: 'Ping no roteador (192.168.0.1)' },
  { id: 'impressora', label: 'Ping na impressora (192.168.0.120)' },
  { id: 'ping-internet', label: 'Ping num endereço da internet (8.8.8.8)' },
  { id: 'site', label: 'Abrir um site pelo nome' },
];

/** Which way the network answers, for this configuration. */
export function reach(c: DeviceConfig): {
  local: boolean;
  internet: boolean;
  names: boolean;
  conflict: boolean;
} {
  const local = sameNetwork(c.ip, ROUTER, c.mask) && sameNetwork(c.ip, ROUTER, MASK);
  const conflict = local && c.mode === 'manual' && TAKEN.includes(c.ip);
  const internet = local && c.gateway === ROUTER;
  const dnsOk = c.dns === ROUTER || PUBLIC_DNS.includes(c.dns);
  return { local, internet, names: internet && dnsOk, conflict };
}

export function check(c: DeviceConfig, id: CheckId): string {
  const r = reach(c);
  const flaky = r.conflict ? ' às vezes; outras vezes, nada' : '';
  switch (id) {
    case 'config':
      return `Modo ${c.mode}. IP ${c.ip}, máscara ${c.mask}, gateway ${c.gateway || '(nenhum)'}, DNS ${c.dns || '(nenhum)'}.`;
    case 'roteador':
      return r.local ? `Responde em 1 ms${flaky}.` : 'Sem resposta.';
    case 'impressora':
      return r.local ? `Responde${flaky}.` : 'Sem resposta.';
    case 'ping-internet':
      return r.internet ? `Responde em 12 ms${flaky}.` : 'Sem resposta.';
    case 'site':
      if (r.names)
        return r.conflict
          ? 'Abre às vezes; outras vezes, a página não carrega.'
          : 'Abre normalmente.';
      return r.internet
        ? 'Erro: "não foi possível encontrar o endereço do servidor".'
        : 'Não abre.';
  }
}
