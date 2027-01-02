/**
 * Lesson 47.5: which recipe BitBake picks when several layers provide the
 * same one, and which .bbappend files apply. The rules follow the Yocto
 * Project reference manual: with no PREFERRED_VERSION, the recipe from the
 * layer with the highest BBFILE_PRIORITY wins regardless of version (ties go
 * to the highest version); PREFERRED_VERSION overrides that; every
 * .bbappend whose name matches the chosen version applies, in priority
 * order; a .bbappend that matches no recipe is an error. Layer priorities
 * here are an example.
 */

export interface Camada {
  id: string;
  nome: string;
  prioridade: number;
  papel: string;
  /** Always in bblayers.conf (the core). */
  fixa?: boolean;
}

export const CAMADAS: Camada[] = [
  {
    id: 'meta',
    nome: 'meta (OpenEmbedded-Core)',
    prioridade: 5,
    papel: 'Receitas básicas: toolchain, BusyBox, bibliotecas',
    fixa: true,
  },
  {
    id: 'meta-comunidade',
    nome: 'meta-placa-comunidade',
    prioridade: 6,
    papel: 'Suporte à placa mantido pela comunidade, com kernel mais novo',
  },
  {
    id: 'meta-fabricante',
    nome: 'meta-placa (BSP do fabricante)',
    prioridade: 8,
    papel: 'BSP oficial: kernel, U-Boot e firmware da placa',
  },
  {
    id: 'meta-empresa',
    nome: 'meta-empresa (a sua camada)',
    prioridade: 10,
    papel: 'A aplicação, as configurações e os ajustes do produto',
  },
];

export interface Arquivo {
  camada: string;
  pn: string;
  /** Version, or '%' for a .bbappend that matches any. */
  pv: string;
  tipo: 'bb' | 'bbappend';
  /** What the file contributes (for the listing). */
  conteudo: string[];
}

export type Receita = 'linux-placa' | 'busybox';

export const ARQUIVOS = (pokyNovo: boolean): Arquivo[] => [
  {
    camada: 'meta-fabricante',
    pn: 'linux-placa',
    pv: '6.6',
    tipo: 'bb',
    conteudo: [
      'SRC_URI = "git://.../linux-placa.git;branch=placa-6.6"',
      'KBUILD_DEFCONFIG = "placa_defconfig"',
    ],
  },
  {
    camada: 'meta-comunidade',
    pn: 'linux-placa',
    pv: '6.12',
    tipo: 'bb',
    conteudo: [
      'SRC_URI = "git://.../linux.git;branch=linux-6.12.y"',
      'KBUILD_DEFCONFIG = "defconfig"',
    ],
  },
  {
    camada: 'meta-empresa',
    pn: 'linux-placa',
    pv: '%',
    tipo: 'bbappend',
    conteudo: [
      'FILESEXTRAPATHS:prepend := "${THISDIR}/files:"',
      'SRC_URI += "file://gateway.cfg file://0001-rs485-na-uart2.patch"',
    ],
  },
  {
    camada: 'meta',
    pn: 'busybox',
    pv: pokyNovo ? '1.37.0' : '1.36.1',
    tipo: 'bb',
    conteudo: ['SRC_URI = "https://busybox.net/downloads/busybox-${PV}.tar.bz2"'],
  },
  {
    camada: 'meta-empresa',
    pn: 'busybox',
    pv: '1.36.1',
    tipo: 'bbappend',
    conteudo: ['SRC_URI += "file://sem-telnet.cfg"'],
  },
];

export interface Config {
  receita: Receita;
  camadas: string[];
  preferredVersion: string;
  pokyNovo: boolean;
}

export interface Resolucao {
  candidatos: (Arquivo & { prioridade: number })[];
  vencedor: (Arquivo & { prioridade: number }) | null;
  appends: (Arquivo & { prioridade: number })[];
  erros: string[];
  porque: string;
}

const prio = (id: string) => CAMADAS.find((c) => c.id === id)!.prioridade;

/** Compares dotted versions numerically. */
export function compararVersao(a: string, b: string): number {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** PREFERRED_VERSION match, with a trailing % as wildcard. */
const casa = (pv: string, pref: string) =>
  pref.endsWith('%') ? pv.startsWith(pref.slice(0, -1)) : pv === pref;

export function resolver(c: Config): Resolucao {
  const ativas = new Set(['meta', ...c.camadas]);
  const todos = ARQUIVOS(c.pokyNovo)
    .filter((a) => ativas.has(a.camada))
    .map((a) => ({ ...a, prioridade: prio(a.camada) }));
  const receitas = todos.filter((a) => a.tipo === 'bb');
  const erros: string[] = [];

  // A .bbappend that matches no recipe anywhere in the build is an error.
  for (const ap of todos.filter((a) => a.tipo === 'bbappend')) {
    const alvo = receitas.some((r) => r.pn === ap.pn && (ap.pv === '%' || r.pv === ap.pv));
    if (!alvo)
      erros.push(
        `ERROR: No recipes in default available for:\n  ${ap.camada}/recipes-*/${ap.pn}/${ap.pn}_${ap.pv}.bbappend`,
      );
  }

  const candidatos = receitas
    .filter((r) => r.pn === c.receita)
    .sort((a, b) => b.prioridade - a.prioridade || compararVersao(b.pv, a.pv));
  let vencedor = candidatos[0] ?? null;
  let porque = vencedor
    ? candidatos.length > 1
      ? `Duas camadas têm ${c.receita}. Vence a da camada com maior prioridade (${vencedor.prioridade}), mesmo com versão mais velha.`
      : `Só uma camada ativa tem ${c.receita}.`
    : `Nenhuma camada ativa tem a receita ${c.receita}.`;

  const pref = c.receita === 'linux-placa' ? c.preferredVersion : '';
  if (pref && candidatos.length) {
    const escolhido = candidatos.find((r) => casa(r.pv, pref));
    if (escolhido) {
      vencedor = escolhido;
      porque = `PREFERRED_VERSION_${c.receita} = "${pref}" passa por cima da prioridade das camadas.`;
    } else {
      porque = `Nenhuma receita tem a versão ${pref}. O BitBake avisa e volta para a regra da prioridade.`;
    }
  }
  if (!vencedor) erros.push(`ERROR: Nothing PROVIDES '${c.receita}'`);

  const appends = vencedor
    ? todos
        .filter(
          (a) =>
            a.tipo === 'bbappend' && a.pn === vencedor.pn && (a.pv === '%' || a.pv === vencedor.pv),
        )
        .sort((a, b) => a.prioridade - b.prioridade)
    : [];

  return { candidatos, vencedor, appends, erros, porque };
}
