import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm47-linux-embarcado/';
const SLUGS = [
  '01-microcontrolador-ou-linux',
  '02-do-boot-ao-shell',
  '03-compilacao-cruzada',
  '04-buildroot',
  '05-yocto',
  '06-device-tree',
  '07-gpio-i2c-e-spi-no-linux',
  '08-driver-do-kernel',
  '09-servicos-e-atualizacao',
  '10-oficina-gateway',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

async function type(w: ReturnType<Page['locator']>, ...lines: string[]) {
  const input = w.getByRole('textbox', { name: 'Linha para enviar pela serial' });
  for (const l of lines) {
    await input.fill(l);
    await input.press('Enter');
  }
}

test.describe('módulo 47: Linux embarcado', () => {
  test('the module page lists its ten lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of SLUGS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of SLUGS) {
    test(`lesson ${slug} loads without errors and fits the screen`, async ({ page }) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island').all()) {
        if (!(await island.locator(':scope > *').first().isVisible())) continue;
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
      }
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the printer needs Linux and a microcontroller', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Escolha a plataforma');
    await w.getByRole('button', { name: /Impressora 3D/ }).click();
    await w.locator('label.lw__choice', { hasText: 'Linux e um microcontrolador juntos' }).click();
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'certo');
    errors.expectClean();
  });

  test('a wrong root= stops the boot in the kernel', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Boot em câmera lenta');
    await w.getByRole('combobox', { name: 'Defeito no cartão' }).selectOption({ index: 3 });
    const next = w.getByRole('button', { name: /Ligar a placa|Próxima etapa/ });
    for (let i = 0; i < 4; i++) await next.click();
    await expect(w.locator('[data-console]')).toContainText('Unable to mount root fs');
    await expect(w.locator('[data-parou]')).toHaveAttribute('data-parou', 'kernel');
    errors.expectClean();
  });

  test('a glibc binary is "not found" on the musl board', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'três compiladores');
    await w.getByRole('combobox', { name: 'Compilado com' }).selectOption('aarch64-linux-gnu-gcc');
    await w.getByRole('combobox', { name: 'Rodar em' }).selectOption('placa-buildroot');
    await type(w, './hello');
    await expect(w.locator('[data-terminal]')).toContainText('-sh: ./hello: not found');
    await w.getByRole('checkbox', { name: /-static/ }).check();
    await type(w, './hello');
    await expect(w.locator('[data-terminal]')).toContainText('Ola da placa!');
    errors.expectClean();
  });

  test('the gateway image fits twice with musl and not with glibc', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Monte a imagem do gateway');
    for (const name of [/i2c-tools/, /libgpiod/, /Mosquitto/])
      await w.getByRole('checkbox', { name }).check();
    await expect(w.locator('[data-ab]')).toHaveAttribute('data-ab', 'sim');
    await w.getByRole('combobox', { name: 'Biblioteca C' }).selectOption('glibc');
    await expect(w.locator('[data-ab]')).toHaveAttribute('data-ab', 'nao');
    errors.expectClean();
  });

  test('PREFERRED_VERSION beats layer priority', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Camadas empilhadas');
    await expect(w.locator('[data-vencedor]')).toHaveAttribute(
      'data-vencedor',
      'meta-fabricante:6.6',
    );
    await w.getByRole('combobox', { name: 'PREFERRED_VERSION_linux-placa' }).selectOption('6.12%');
    await expect(w.locator('[data-vencedor]')).toHaveAttribute(
      'data-vencedor',
      'meta-comunidade:6.12',
    );
    errors.expectClean();
  });

  test('the sensor appears only with the bus on and the right address', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Faça o sensor de temperatura aparecer');
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'sem-barramento');
    await w.getByRole('checkbox', { name: /Barramento i2c1/ }).check();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'funciona');
    await w.getByRole('combobox', { name: 'Endereço (reg)' }).selectOption('73');
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'nao-responde');
    errors.expectClean();
  });

  test('the sensor reads after joining the i2c group', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Acenda o LED e leia o sensor');
    await type(w, 'i2cget -y 1 0x48 0x00 w');
    await expect(w.locator('[data-terminal]')).toContainText('Permission denied');
    await type(
      w,
      'sudo usermod -aG i2c,gpio sensor',
      'su - sensor',
      'i2cget -y 1 0x48 0x00 w',
      'gpioset -c gpiochip0 17=1',
    );
    await expect(w.locator('[data-terminal]')).toContainText('0x1019');
    await expect(w.locator('[data-led]')).toHaveAttribute('data-led', 'aceso');
    errors.expectClean();
  });

  test('a module built for another kernel is refused', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Carregue o módulo');
    await type(w, 'make', 'sudo insmod ola.ko', 'cat /dev/ola');
    await expect(w.locator('[data-terminal]')).toContainText('Ola do kernel! Leitura 1');
    await w.getByRole('combobox', { name: 'Versão do ola.c' }).selectOption('outro-kernel');
    await type(w, 'make', 'sudo insmod ola.ko');
    await expect(w.locator('[data-terminal]')).toContainText('Invalid module format');
    errors.expectClean();
  });

  test('A/B survives a power cut and one partition does not', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Corte a energia');
    await w.locator('label.lw__choice', { hasText: '2. Gravar na partição B' }).click();
    await w.getByRole('button', { name: 'Atualizar e religar a placa' }).click();
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'v1');
    await w.locator('label.lw__choice', { hasText: 'Uma partição, gravar por cima' }).click();
    await w.locator('label.lw__choice', { hasText: '2. Gravar por cima do sistema' }).click();
    await w.getByRole('button', { name: 'Atualizar e religar a placa' }).click();
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'tijolo');
    errors.expectClean();
  });

  test('gateway board 1 has the console on the wrong UART', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Seis gateways com defeito');
    await type(w, 'printenv bootargs');
    await expect(w.locator('[data-terminal]')).toContainText('console=ttyS1');
    await w.locator('label.lw__choice', { hasText: 'console para a ttyS1' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
