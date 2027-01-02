/**
 * Lesson 47.4: a simulated Buildroot configuration. Sizes are typical for an
 * ARM 64-bit build, stripped, in KB (1 MB = 1.024 KB); real numbers change
 * with versions and options. The dependencies mirror Buildroot's: systemd
 * needs a glibc toolchain, OpenSSH and Mosquitto with TLS pull in OpenSSL,
 * BlueZ pulls in D-Bus and GLib.
 */

export type Libc = 'musl' | 'uclibc' | 'glibc';
export type Init = 'busybox' | 'systemd';

export interface Pacote {
  id: string;
  nome: string;
  /** Buildroot option (BR2_PACKAGE_...). */
  opcao: string;
  kb: number;
  /** Packages it selects automatically. */
  puxa?: string[];
  /** Shown but not user-selectable (only pulled in). */
  oculto?: boolean;
  descricao: string;
}

export const PACOTES: Pacote[] = [
  {
    id: 'dropbear',
    nome: 'Dropbear',
    opcao: 'BR2_PACKAGE_DROPBEAR',
    kb: 350,
    descricao: 'Servidor SSH pequeno, feito para embarcados',
  },
  {
    id: 'openssh',
    nome: 'OpenSSH',
    opcao: 'BR2_PACKAGE_OPENSSH',
    kb: 3100,
    puxa: ['openssl'],
    descricao: 'O servidor SSH dos computadores',
  },
  {
    id: 'i2c-tools',
    nome: 'i2c-tools',
    opcao: 'BR2_PACKAGE_I2C_TOOLS',
    kb: 110,
    descricao: 'i2cdetect, i2cget e i2cset',
  },
  {
    id: 'libgpiod',
    nome: 'libgpiod e ferramentas',
    opcao: 'BR2_PACKAGE_LIBGPIOD_TOOLS',
    kb: 160,
    descricao: 'gpioset, gpioget e a biblioteca para C',
  },
  {
    id: 'mosquitto',
    nome: 'Mosquitto',
    opcao: 'BR2_PACKAGE_MOSQUITTO',
    kb: 650,
    puxa: ['openssl'],
    descricao: 'Cliente e broker MQTT, com TLS',
  },
  {
    id: 'bluez',
    nome: 'BlueZ',
    opcao: 'BR2_PACKAGE_BLUEZ5_UTILS',
    kb: 3300,
    puxa: ['dbus', 'glib2'],
    descricao: 'A pilha Bluetooth do Linux',
  },
  {
    id: 'python3',
    nome: 'Python 3',
    opcao: 'BR2_PACKAGE_PYTHON3',
    kb: 21000,
    puxa: ['libffi', 'zlib'],
    descricao: 'O interpretador e a biblioteca padrão',
  },
  {
    id: 'nodejs',
    nome: 'Node.js',
    opcao: 'BR2_PACKAGE_NODEJS',
    kb: 48000,
    puxa: ['openssl', 'zlib'],
    descricao: 'JavaScript no servidor',
  },
  {
    id: 'openssl',
    nome: 'OpenSSL (bibliotecas)',
    opcao: 'BR2_PACKAGE_OPENSSL',
    kb: 4600,
    oculto: true,
    descricao: 'Criptografia e TLS',
  },
  {
    id: 'dbus',
    nome: 'D-Bus',
    opcao: 'BR2_PACKAGE_DBUS',
    kb: 1100,
    oculto: true,
    descricao: 'Barramento de mensagens entre serviços',
  },
  {
    id: 'glib2',
    nome: 'GLib',
    opcao: 'BR2_PACKAGE_LIBGLIB2',
    kb: 4200,
    oculto: true,
    descricao: 'Biblioteca de utilidades do GNOME',
  },
  {
    id: 'libffi',
    nome: 'libffi',
    opcao: 'BR2_PACKAGE_LIBFFI',
    kb: 60,
    oculto: true,
    descricao: 'Chamadas de função em tempo de execução',
  },
  {
    id: 'zlib',
    nome: 'zlib',
    opcao: 'BR2_PACKAGE_ZLIB',
    kb: 110,
    oculto: true,
    descricao: 'Compressão',
  },
];

export const LIBC: Record<Libc, { nome: string; kb: number; opcao: string }> = {
  musl: { nome: 'musl', kb: 750, opcao: 'BR2_TOOLCHAIN_BUILDROOT_MUSL' },
  uclibc: { nome: 'uClibc-ng', kb: 650, opcao: 'BR2_TOOLCHAIN_BUILDROOT_UCLIBC' },
  glibc: { nome: 'glibc', kb: 7200, opcao: 'BR2_TOOLCHAIN_BUILDROOT_GLIBC' },
};

export const INIT: Record<Init, { nome: string; kb: number; opcao: string; puxa: string[] }> = {
  busybox: { nome: 'BusyBox init', kb: 0, opcao: 'BR2_INIT_BUSYBOX', puxa: [] },
  systemd: { nome: 'systemd', kb: 14500, opcao: 'BR2_INIT_SYSTEMD', puxa: ['dbus'] },
};

/** Pieces every image has. */
export const BASE = { busybox: 950, kernel: 9200, dtb: 40, uboot: 800, esqueleto: 300 };

export const FLASHES = [
  { id: 'nor32', nome: 'SPI NOR de 32 MB', kb: 32 * 1024 },
  { id: 'nand256', nome: 'SPI NAND de 256 MB', kb: 256 * 1024 },
  { id: 'emmc4g', nome: 'eMMC de 4 GB', kb: 4 * 1024 * 1024 },
] as const;

export interface Config {
  libc: Libc;
  init: Init;
  pacotes: string[];
  flash: (typeof FLASHES)[number]['id'];
}

export interface Imagem {
  /** All packages in the image, selected and pulled in. */
  incluidos: string[];
  bootKb: number;
  rootfsKb: number;
  totalKb: number;
  flashKb: number;
  cabe: boolean;
  /** Fits two root file systems (A/B update, lesson 47.9). */
  cabeAB: boolean;
  erros: string[];
  defconfig: string[];
}

/** Resolves the dependencies, adds the sizes and writes the defconfig. */
export function montar(c: Config): Imagem {
  const incluidos = new Set<string>();
  const add = (id: string) => {
    if (incluidos.has(id)) return;
    incluidos.add(id);
    for (const d of PACOTES.find((p) => p.id === id)?.puxa ?? []) add(d);
  };
  for (const id of c.pacotes) add(id);
  for (const id of INIT[c.init].puxa) add(id);

  const erros: string[] = [];
  if (c.init === 'systemd' && c.libc !== 'glibc')
    erros.push(
      'O systemd precisa de uma toolchain com glibc. Troque a biblioteca C ou use o init do BusyBox.',
    );

  const lista = PACOTES.filter((p) => incluidos.has(p.id));
  const bootKb = BASE.uboot + BASE.kernel + BASE.dtb;
  const rootfsKb =
    BASE.busybox +
    BASE.esqueleto +
    LIBC[c.libc].kb +
    INIT[c.init].kb +
    lista.reduce((s, p) => s + p.kb, 0);
  const totalKb = bootKb + rootfsKb;
  const flashKb = FLASHES.find((f) => f.id === c.flash)!.kb;

  const defconfig = [
    'BR2_aarch64=y',
    `${LIBC[c.libc].opcao}=y`,
    `${INIT[c.init].opcao}=y`,
    'BR2_LINUX_KERNEL=y',
    'BR2_LINUX_KERNEL_INTREE_DTS_NAME="placa"',
    'BR2_TARGET_UBOOT=y',
    'BR2_TARGET_ROOTFS_EXT2=y',
    'BR2_TARGET_ROOTFS_EXT2_4=y',
    ...PACOTES.filter((p) => c.pacotes.includes(p.id)).map((p) => `${p.opcao}=y`),
  ];

  return {
    incluidos: lista.map((p) => p.id),
    bootKb,
    rootfsKb,
    totalKb,
    flashKb,
    cabe: totalKb <= flashKb && erros.length === 0,
    cabeAB: bootKb + 2 * rootfsKb <= flashKb && erros.length === 0,
    erros,
    defconfig,
  };
}

/** KB → "12,3 MB" (Brazilian format). */
export function mb(kb: number): string {
  const v = kb / 1024;
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 })} MB`;
}
