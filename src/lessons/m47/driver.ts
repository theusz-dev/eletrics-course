/**
 * Lesson 47.8: a tiny kernel module that creates /dev/ola (a misc device).
 * Four builds: the right one and three classic mistakes. The scripted shell
 * answers make, modinfo, insmod, lsmod, dmesg, cat, rmmod and uname the way
 * a 6.6 kernel on an ARM 64-bit board would.
 */
import type { TermLine } from '../embarcados/SerialTerminal';
import { err, mainCommand, out, sys } from './shell';

export type Versao = 'certo' | 'sem-licenca' | 'outro-kernel' | 'sem-offset' | 'sem-saida';

export const VERSOES: { id: Versao; nome: string }[] = [
  { id: 'certo', nome: 'Versão certa' },
  { id: 'sem-licenca', nome: 'Colega 1: esqueceu uma linha no fim' },
  { id: 'outro-kernel', nome: 'Colega 2: compilou com outra árvore do kernel' },
  { id: 'sem-offset', nome: 'Colega 3: a leitura nunca termina' },
  { id: 'sem-saida', nome: 'Colega 4: a função de saída está incompleta' },
];

export const KERNEL = '6.6.52';
const VERMAGIC = `${KERNEL} SMP preempt mod_unload aarch64`;

export function codigo(v: Versao): string {
  const read =
    v === 'sem-offset'
      ? `static ssize_t ola_read(struct file *f, char __user *buf,
                        size_t len, loff_t *off)
{
    char msg[48];
    int n = scnprintf(msg, sizeof(msg), "Ola do kernel! Leitura %u\\n", ++leituras);

    if (copy_to_user(buf, msg, n))
        return -EFAULT;
    return n;
}`
      : `static ssize_t ola_read(struct file *f, char __user *buf,
                        size_t len, loff_t *off)
{
    char msg[48];
    int n = scnprintf(msg, sizeof(msg), "Ola do kernel! Leitura %u\\n", leituras + 1);

    if (*off == 0)
        leituras++;
    return simple_read_from_buffer(buf, len, off, msg, n);
}`;
  const exit =
    v === 'sem-saida'
      ? `static void __exit ola_exit(void)
{
    pr_info("ola: tchau\\n");
}`
      : `static void __exit ola_exit(void)
{
    misc_deregister(&ola_dev);
    pr_info("ola: tchau\\n");
}`;
  const licenca = v === 'sem-licenca' ? '' : '\nMODULE_LICENSE("GPL");';
  return `// ola.c: cria /dev/ola; cada leitura devolve uma linha
#include <linux/module.h>
#include <linux/miscdevice.h>
#include <linux/fs.h>
#include <linux/uaccess.h>

static unsigned int leituras;

${read}

static const struct file_operations ola_fops = {
    .owner = THIS_MODULE,
    .read  = ola_read,
};

static struct miscdevice ola_dev = {
    .minor = MISC_DYNAMIC_MINOR,
    .name  = "ola",
    .fops  = &ola_fops,
    .mode  = 0444,
};

static int __init ola_init(void)
{
    int ret = misc_register(&ola_dev);

    if (ret) {
        pr_err("ola: misc_register falhou (%d)\\n", ret);
        return ret;
    }
    pr_info("ola: pronto em /dev/ola\\n");
    return 0;
}

${exit}

module_init(ola_init);
module_exit(ola_exit);${licenca}
MODULE_AUTHOR("Voce");
MODULE_DESCRIPTION("Primeiro driver: /dev/ola");`;
}

export interface Estado {
  compilado: boolean;
  carregado: boolean;
  /** /dev/ola left behind by a module that did not clean up. */
  orfao: boolean;
  /** The kernel oopsed: the board must be rebooted. */
  travado: boolean;
  leituras: number;
  dmesg: string[];
  tempo: number;
}

export const INICIAL: Estado = {
  compilado: false,
  carregado: false,
  orfao: false,
  travado: false,
  leituras: 0,
  dmesg: [],
  tempo: 812.4,
};

const stamp = (t: number) => `[${t.toFixed(6).padStart(12, ' ')}]`;

function log(s: Estado, ...linhas: string[]): Estado {
  let t = s.tempo;
  const novas = linhas.map((l) => {
    t += 0.0131;
    return `${stamp(t)} ${l}`;
  });
  return { ...s, dmesg: [...s.dmesg, ...novas], tempo: t + 3.7 };
}

export function comando(
  line: string,
  v: Versao,
  s: Estado,
): { linhas: TermLine[]; estado: Estado } {
  const [cmd, ...a] = mainCommand(line);
  const r = (linhas: TermLine[], estado = s) => ({ linhas, estado });
  if (!cmd) return r([]);
  if (s.travado && cmd !== 'reboot' && cmd !== 'dmesg')
    return r(sys('(a placa não responde direito depois do oops: digite reboot)'));

  switch (cmd) {
    case 'make': {
      const base = [
        `make -C /lib/modules/${KERNEL}/build M=$PWD modules`,
        '  CC [M]  ola.o',
        '  MODPOST Module.symvers',
      ];
      if (v === 'sem-licenca')
        return r(
          err(
            ...base,
            'ERROR: modpost: missing MODULE_LICENSE() in ola.o',
            'make[2]: *** [scripts/Makefile.modpost:145: Module.symvers] Error 1',
          ),
          { ...s, compilado: false },
        );
      return r(out(...base, '  CC [M]  ola.mod.o', '  LD [M]  ola.ko'), { ...s, compilado: true });
    }
    case 'uname':
      return r(out(a.includes('-r') ? KERNEL : 'Linux'));
    case 'modinfo': {
      if (!s.compilado) return r(err('modinfo: ERROR: Module ola.ko not found.'));
      const vm = v === 'outro-kernel' ? '6.6.40 SMP preempt mod_unload aarch64' : VERMAGIC;
      return r(
        out(
          'filename:       /home/dev/ola/ola.ko',
          'description:    Primeiro driver: /dev/ola',
          'author:         Voce',
          'license:        GPL',
          'depends:        ',
          'name:           ola',
          `vermagic:       ${vm}`,
        ),
      );
    }
    case 'insmod':
    case 'modprobe': {
      if (!s.compilado)
        return r(err('insmod: ERROR: could not load module ola.ko: No such file or directory'));
      if (s.carregado) return r(err('insmod: ERROR: could not insert module ola.ko: File exists'));
      if (v === 'outro-kernel') {
        const e = log(
          s,
          `ola: version magic '6.6.40 SMP preempt mod_unload aarch64' should be '${VERMAGIC}'`,
        );
        return r(err('insmod: ERROR: could not insert module ola.ko: Invalid module format'), e);
      }
      if (s.orfao) {
        const e = log(
          s,
          "sysfs: cannot create duplicate filename '/devices/virtual/misc/ola'",
          'ola: misc_register falhou (-17)',
        );
        return r(err('insmod: ERROR: could not insert module ola.ko: File exists'), e);
      }
      return r([], { ...log(s, 'ola: pronto em /dev/ola'), carregado: true });
    }
    case 'lsmod':
      return r(
        out(
          'Module                  Size  Used by',
          ...(s.carregado ? ['ola                    12288  0'] : []),
        ),
      );
    case 'dmesg':
      return r(out(...(s.dmesg.length ? s.dmesg.slice(-8) : ['(nada novo desde o boot)'])));
    case 'ls':
      return r(
        s.carregado || s.orfao
          ? out('cr--r--r-- 1 root root 10, 123 Jan  1 12:00 /dev/ola')
          : err("ls: cannot access '/dev/ola': No such file or directory"),
      );
    case 'cat': {
      if (!s.carregado && !s.orfao) return r(err('cat: /dev/ola: No such file or directory'));
      if (s.orfao) {
        const e = log(
          s,
          'Unable to handle kernel paging request at virtual address ffff80007a2d1040',
          'Internal error: Oops: 0000000086000007 [#1] PREEMPT SMP',
          'pc : 0xffff80007a2d1040',
          'lr : misc_open+0x80/0x1a8',
        );
        return r(err('Killed'), { ...e, travado: true });
      }
      if (v === 'sem-offset') {
        const linhas = Array.from(
          { length: 6 },
          (_, i) => `Ola do kernel! Leitura ${s.leituras + i + 1}`,
        );
        return r([...out(...linhas), ...sys('(... e não para mais; Ctrl+C para interromper)')], {
          ...s,
          leituras: s.leituras + 6,
        });
      }
      return r(out(`Ola do kernel! Leitura ${s.leituras + 1}`), { ...s, leituras: s.leituras + 1 });
    }
    case 'rmmod': {
      if (!s.carregado) return r(err('rmmod: ERROR: Module ola is not currently loaded'));
      const e = log(s, 'ola: tchau');
      return r([], { ...e, carregado: false, orfao: v === 'sem-saida' });
    }
    case 'reboot':
      return r(sys('(placa reiniciada)'), { ...INICIAL, compilado: s.compilado });
    case 'help':
    case 'ajuda':
      return r(
        out(
          'Comandos: make, modinfo ola.ko, uname -r, sudo insmod ola.ko, lsmod, dmesg | tail,',
          'ls -l /dev/ola, cat /dev/ola, sudo rmmod ola, sudo reboot',
        ),
      );
    default:
      return r(err(`-bash: ${cmd}: command not found`));
  }
}
