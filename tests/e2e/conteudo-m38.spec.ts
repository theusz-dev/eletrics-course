import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm38-firmware-cortex-m/';
const SLUGS = [
  '01-por-dentro-de-um-cortex-m',
  '02-datasheet-manual-e-errata',
  '03-do-reset-ao-main',
  '04-arvore-de-clock',
  '05-gpio-por-registradores',
  '06-interrupcoes-e-nvic',
  '07-timers-pwm-e-captura',
  '08-adc-e-dma',
  '09-baixo-consumo-e-watchdog',
  '10-oficina-controle-de-ventoinha',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 38: firmware em ARM Cortex-M', () => {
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

  test('an address past the end of RAM is a hole', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, '4 GB de endereços');
    await expect(w.locator('[data-bloco]')).toHaveAttribute('data-bloco', 'gpioa');
    await w.getByRole('button', { name: 'Depois do fim da RAM' }).click();
    await expect(w.locator('[data-falha]')).toHaveAttribute('data-falha', 'sim');
    errors.expectClean();
  });

  test('the BRR task accepts 0x8B', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Caça ao registrador');
    const input = w.getByRole('textbox', { name: 'Resposta da pergunta 3' });
    await input.fill('0x8B');
    await input.press('Enter');
    await expect(w.locator('[data-tarefa="brr"]')).toHaveAttribute('data-estado', 'certa');
    errors.expectClean();
  });

  test('reset without the Thumb bit faults before main', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Do reset ao main');
    await w.getByRole('combobox', { name: 'Startup' }).selectOption('sem-thumb');
    const next = w.getByRole('button', { name: /Apertar o reset|Próximo passo/ });
    for (let i = 0; i < 3; i++) await next.click();
    await expect(w.locator('[data-status]')).toHaveAttribute('data-status', 'falha');
    errors.expectClean();
  });

  test('the crystal preset reaches 168 MHz within limits', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'árvore de clock');
    await w.getByRole('button', { name: '168 MHz com cristal' }).click();
    await expect(w.locator('[data-sysclk]')).toHaveAttribute('data-sysclk', '168000000');
    await expect(w.locator('[data-ok]')).toHaveAttribute('data-ok', 'sim');
    await w.getByRole('combobox', { name: 'Divisor do APB1' }).selectOption('2');
    await expect(w.locator('[data-ok]')).toHaveAttribute('data-ok', 'nao');
    errors.expectClean();
  });

  test('push-pull on a shared line pulled low is a short', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'O pino PA5');
    await w.getByRole('combobox', { name: 'Ligado ao pino' }).selectOption('barramento');
    await w.getByRole('checkbox', { name: /Outro dispositivo/ }).check();
    await expect(w.locator('[data-perigo]')).toHaveAttribute('data-perigo', 'sim');
    await w.getByRole('combobox', { name: 'OTYPER5' }).selectOption('open-drain');
    await expect(w.locator('[data-perigo]')).toHaveAttribute('data-perigo', 'nao');
    errors.expectClean();
  });

  test('a slow timer ISR with higher priority loses a serial byte', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Quem interrompe quem');
    await expect(w.locator('[data-perdidos]')).toHaveAttribute('data-perdidos', '0');
    await w.getByRole('combobox', { name: 'Prioridade do timer' }).selectOption('1');
    await w.getByRole('combobox', { name: 'Prioridade da serial' }).selectOption('2');
    await w.getByRole('checkbox', { name: /printf/ }).check();
    await expect(w.locator('[data-perdidos]')).not.toHaveAttribute('data-perdidos', '0');
    await expect(w.locator('[data-final]')).toHaveAttribute('data-final', '11');
    await w.getByRole('checkbox', { name: /seção crítica/ }).check();
    await expect(w.locator('[data-final]')).toHaveAttribute('data-final', '12');
    errors.expectClean();
  });

  test('the fan board 3 doubles the rpm', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete firmwares de ventoinha');
    await w.getByRole('combobox', { name: 'Firmware gravado' }).selectOption({ label: 'Placa 3' });
    await w.getByRole('slider', { name: /Temperatura real/ }).fill('50');
    await expect(w.locator('[data-rpm-firmware]')).toHaveAttribute('data-rpm-firmware', '6000');
    await expect(w.locator('[data-rpm-real]')).toHaveAttribute('data-rpm-real', '3000');
    await w.locator('label.lw__choice', { hasText: 'não divide por 2' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
