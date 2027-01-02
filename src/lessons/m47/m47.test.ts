import { describe, expect, it } from 'vitest';
import { acertos, PRODUTOS } from './plataforma';
import { boot, ETAPAS, FALHAS, TEMPO_ATE_LOGIN } from './boot';
import * as elf from './elf';
import { montar, mb } from './buildroot';
import { resolver } from './yocto';
import { dts, PADRAO, sondar, TEMP_MC } from './devicetree';
import * as per from './perifericos';
import * as drv from './driver';
import { BOOTLIMIT, PASSOS, simular } from './ab';
import { CASOS, comando as gw } from './gateway';

describe('47.1 platform', () => {
  it('has one right answer per product', () => {
    expect(PRODUTOS).toHaveLength(5);
    const todas = Object.fromEntries(PRODUTOS.map((p) => [p.id, p.certo]));
    expect(acertos(todas)).toBe(5);
    expect(acertos({})).toBe(0);
    expect(PRODUTOS.map((p) => p.certo)).toEqual(['mcu', 'mcu', 'linux', 'linux', 'ambos']);
  });
});

describe('47.2 boot', () => {
  it('reaches the login with no fault in about 7 s', () => {
    const r = boot('nenhuma');
    expect(r.parouEm).toBeNull();
    expect(r.etapas.map((e) => e.id)).toEqual(ETAPAS.map((e) => e.id));
    expect(TEMPO_ATE_LOGIN).toBeCloseTo(6.8);
  });

  it('stops each fault at the stage that needs the broken piece', () => {
    expect(boot('sem-dtb').parouEm).toBe('uboot');
    expect(boot('console-errado').parouEm).toBe('uboot');
    expect(boot('root-errado').parouEm).toBe('kernel');
    expect(boot('sem-init').parouEm).toBe('rootfs');
    expect(boot('root-errado').etapas.at(-1)!.console.at(-1)).toMatch(/Unable to mount root fs/);
    expect(boot('sem-init').etapas.at(-1)!.console.at(-1)).toMatch(/No working init found/);
    expect(boot('console-errado').etapas.at(-1)!.console.at(-1)).toBe('Starting kernel ...');
    expect(FALHAS).toHaveLength(5);
  });
});

describe('47.3 cross compilation', () => {
  it('describes each binary like file(1)', () => {
    expect(elf.file('gcc', false)).toMatch(/x86-64.*interpreter \/lib64\/ld-linux-x86-64\.so\.2/);
    expect(elf.file('aarch64-linux-gnu-gcc', false)).toMatch(
      /ARM aarch64.*ld-linux-aarch64\.so\.1/,
    );
    expect(elf.file('aarch64-buildroot-linux-musl-gcc', true)).toMatch(/statically linked/);
    expect(elf.maquinaElf('gcc')).toBe(62);
    expect(elf.maquinaElf('aarch64-linux-gnu-gcc')).toBe(0xb7);
  });

  it('runs only when the architecture and the C library match', () => {
    expect(elf.executar('gcc', false, 'pc')).toBe('roda');
    expect(elf.executar('gcc', false, 'placa-debian')).toBe('arquitetura');
    expect(elf.executar('aarch64-linux-gnu-gcc', false, 'placa-debian')).toBe('roda');
    expect(elf.executar('aarch64-linux-gnu-gcc', false, 'placa-buildroot')).toBe(
      'sem-interpretador',
    );
    expect(elf.executar('aarch64-linux-gnu-gcc', true, 'placa-buildroot')).toBe('roda');
    expect(elf.executar('aarch64-buildroot-linux-musl-gcc', false, 'placa-buildroot')).toBe('roda');
    expect(elf.saidaExecucao('aarch64-linux-gnu-gcc', false, 'placa-buildroot')[0]!.text).toBe(
      '-sh: ./hello: not found',
    );
    expect(elf.saidaExecucao('gcc', false, 'placa-debian')[0]!.text).toMatch(/Exec format error/);
  });
});

describe('47.4 Buildroot', () => {
  it('adds the sizes of the lesson', () => {
    const minimo = montar({ libc: 'musl', init: 'busybox', pacotes: [], flash: 'nor32' });
    expect(minimo.rootfsKb).toBe(950 + 300 + 750);
    expect(minimo.bootKb).toBe(800 + 9200 + 40);
    expect(minimo.cabe).toBe(true);
    expect(mb(minimo.rootfsKb)).toBe('2 MB');
    const gateway = montar({
      libc: 'musl',
      init: 'busybox',
      pacotes: ['dropbear', 'i2c-tools', 'libgpiod', 'mosquitto'],
      flash: 'nor32',
    });
    expect(gateway.incluidos).toContain('openssl');
    expect(gateway.rootfsKb).toBe(2000 + 350 + 110 + 160 + 650 + 4600);
    expect(gateway.cabeAB).toBe(true);
    const python = montar({ libc: 'musl', init: 'busybox', pacotes: ['python3'], flash: 'nor32' });
    expect(python.cabe).toBe(false);
  });

  it('refuses systemd without glibc', () => {
    const r = montar({ libc: 'musl', init: 'systemd', pacotes: [], flash: 'emmc4g' });
    expect(r.erros).toHaveLength(1);
    expect(r.cabe).toBe(false);
    const ok = montar({ libc: 'glibc', init: 'systemd', pacotes: ['bluez'], flash: 'emmc4g' });
    expect(ok.erros).toEqual([]);
    expect(ok.incluidos).toEqual(expect.arrayContaining(['dbus', 'glib2']));
    expect(ok.defconfig).toContain('BR2_INIT_SYSTEMD=y');
    expect(ok.defconfig).toContain('BR2_PACKAGE_BLUEZ5_UTILS=y');
    expect(ok.defconfig).not.toContain('BR2_PACKAGE_DBUS=y');
  });
});

describe('47.5 Yocto', () => {
  const base = {
    receita: 'linux-placa' as const,
    camadas: ['meta-comunidade', 'meta-fabricante', 'meta-empresa'],
    preferredVersion: '',
    pokyNovo: false,
  };

  it('picks the layer with the highest priority, regardless of version', () => {
    const r = resolver(base);
    expect(r.vencedor?.pv).toBe('6.6');
    expect(r.appends).toHaveLength(1);
    expect(r.erros).toEqual([]);
  });

  it('lets PREFERRED_VERSION override the priority', () => {
    expect(resolver({ ...base, preferredVersion: '6.12%' }).vencedor?.pv).toBe('6.12');
  });

  it('fails a .bbappend with no recipe', () => {
    const r = resolver({ ...base, receita: 'busybox', pokyNovo: true });
    expect(r.vencedor?.pv).toBe('1.37.0');
    expect(r.appends).toHaveLength(0);
    expect(r.erros[0]).toMatch(/busybox_1\.36\.1\.bbappend/);
    expect(resolver({ ...base, receita: 'busybox' }).appends).toHaveLength(1);
    expect(resolver({ ...base, camadas: ['meta-empresa'] }).erros.length).toBeGreaterThan(0);
  });
});

describe('47.6 device tree', () => {
  it('only works with every piece right', () => {
    expect(sondar(PADRAO).estado).toBe('sem-barramento');
    const ok = { ...PADRAO, barramentoOk: true };
    expect(sondar(ok).estado).toBe('funciona');
    expect(sondar({ ...ok, compatible: 'ti,tmp-102' }).estado).toBe('sem-driver');
    expect(sondar({ ...ok, driver: 'n' }).estado).toBe('sem-driver');
    expect(sondar({ ...ok, driver: 'm' }).estado).toBe('funciona');
    const e = sondar({ ...ok, endereco: 0x49 });
    expect(e.estado).toBe('nao-responde');
    expect(e.dmesg.at(-1)).toMatch(/error -121/);
    expect(dts(ok)).toContain('temperatura@48');
    expect(dts(ok)).toContain('status = "okay"');
    expect(TEMP_MC).toBe(Math.floor(per.tmp102Celsius(per.TEMP_REG) * 1000));
  });
});

describe('47.7 GPIO and I2C from Linux', () => {
  it('decodes the sensor and swaps the SMBus word', () => {
    expect(per.tmp102Celsius(0x1910)).toBe(25.0625);
    expect(per.tmp102Celsius(0xff00)).toBe(-1);
    expect(per.trocaBytes(0x1910)).toBe(0x1019);
  });

  it('asks for the group, then works after a new login', () => {
    let s = per.INICIAL;
    expect(per.comando('i2cdetect -y 1', s).linhas[0]!.text).toMatch(/Permission denied/);
    s = per.comando('sudo usermod -aG i2c,gpio sensor', s).estado;
    expect(per.comando('i2cdetect -y 1', s).linhas[0]!.kind).toBe('err');
    s = per.comando('su - sensor', s).estado;
    expect(per.comando('id', s).linhas[0]!.text).toContain('27(i2c)');
    expect(per.comando('i2cget -y 1 0x48 0x00 w', s).linhas[0]!.text).toBe('0x1019');
    expect(per.comando('i2cget -y 1 0x68 0x00', s).linhas[0]!.text).toMatch(/busy/);
    s = per.comando('gpioset -c gpiochip0 17=1', s).estado;
    expect(s.led).toBe(true);
    expect(per.comando('gpioget -c gpiochip0 27', { ...s, botao: true }).linhas[0]!.text).toBe(
      '"27"=active',
    );
  });
});

describe('47.8 kernel module', () => {
  const run = (v: drv.Versao, cmds: string[]) => {
    let s = drv.INICIAL;
    let last: ReturnType<typeof drv.comando>['linhas'] = [];
    for (const c of cmds) {
      const r = drv.comando(c, v, s);
      s = r.estado;
      last = r.linhas;
    }
    return { s, last };
  };

  it('loads, reads and unloads the right module', () => {
    const { s, last } = run('certo', ['make', 'sudo insmod ola.ko', 'cat /dev/ola']);
    expect(s.carregado).toBe(true);
    expect(last[0]!.text).toBe('Ola do kernel! Leitura 1');
    expect(s.dmesg.at(-1)).toMatch(/ola: pronto em \/dev\/ola/);
    expect(drv.codigo('certo')).toContain('MODULE_LICENSE("GPL")');
  });

  it('shows each classic mistake', () => {
    expect(
      run('sem-licenca', ['make']).last.some((l) => /missing MODULE_LICENSE/.test(l.text)),
    ).toBe(true);
    const vm = run('outro-kernel', ['make', 'sudo insmod ola.ko']);
    expect(vm.last[0]!.text).toMatch(/Invalid module format/);
    expect(vm.s.dmesg.at(-1)).toMatch(/version magic/);
    expect(
      run('sem-offset', ['make', 'sudo insmod ola.ko', 'cat /dev/ola']).last.length,
    ).toBeGreaterThan(3);
    const orfao = run('sem-saida', [
      'make',
      'sudo insmod ola.ko',
      'sudo rmmod ola',
      'cat /dev/ola',
    ]);
    expect(orfao.s.travado).toBe(true);
    const again = run('sem-saida', [
      'make',
      'sudo insmod ola.ko',
      'sudo rmmod ola',
      'sudo insmod ola.ko',
    ]);
    expect(again.last[0]!.text).toMatch(/File exists/);
  });
});

describe('47.9 A/B update', () => {
  it('never bricks with A/B, and can brick in place', () => {
    for (let i = -1; i < PASSOS.ab.length; i++)
      for (const q of [false, true]) expect(simular('ab', i, q).desfecho).not.toBe('tijolo');
    expect(simular('unica', 1, false).desfecho).toBe('tijolo');
    expect(simular('unica', -1, true).desfecho).toBe('tijolo');
    expect(simular('unica', -1, false).desfecho).toBe('v2');
  });

  it('rolls back a broken version after the boot limit', () => {
    const r = simular('ab', -1, true);
    expect(r.desfecho).toBe('rollback');
    expect(r.console.filter((l) => l.startsWith('slot=B'))).toHaveLength(BOOTLIMIT);
    expect(simular('ab', 3, false).slot).toBe('A');
    expect(simular('ab', 5, false).desfecho).toBe('v2');
  });
});

describe('47.10 gateway workshop', () => {
  it('has one right diagnosis per board and answers its commands', () => {
    expect(CASOS).toHaveLength(6);
    for (const c of CASOS) expect(c.opcoes.filter((o) => o.certo)).toHaveLength(1);
    expect(gw(CASOS[0]!, 'printenv bootargs')[0]!.text).toContain('console=ttyS1');
    expect(gw(CASOS[2]!, 'ls /dev/ttyS*')[0]!.text).toBe('/dev/ttyS0');
    expect(gw(CASOS[4]!, 'journalctl -u gateway')[0]!.text).toMatch(/name resolution/);
    expect(gw(CASOS[5]!, 'mount')[0]!.text).toMatch(/\(ro,/);
  });
});
