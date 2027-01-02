import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm49-zephyr-e-lorawan/';
const SLUGS = [
  '01-o-que-e-o-zephyr',
  '02-kconfig-e-devicetree',
  '03-threads-filas-e-tempo',
  '04-drivers-e-subsistemas',
  '05-lora-por-dentro',
  '06-lorawan',
  '07-anos-de-bateria',
  '08-bluetooth-e-rede-no-zephyr',
  '09-oficina-estacao-de-campo',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 49: Zephyr e LoRaWAN', () => {
  test('the module page lists its nine lessons', async ({ page }) => {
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

  test('the external LED blinks only with the right overlay', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Mude o pino do LED');
    const flash = w.getByRole('button', { name: 'west build e west flash' });
    await flash.click();
    await expect(w.locator('[data-led="13"]')).toHaveAttribute('data-pisca', 'sim');
    await w.getByRole('checkbox', { name: /app.overlay/ }).check();
    await flash.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'quase');
    await w.getByRole('combobox', { name: 'Polaridade' }).selectOption('GPIO_ACTIVE_HIGH');
    await flash.click();
    await expect(w.locator('[data-led="17"]')).toHaveAttribute('data-pisca', 'sim');
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'certo');
    errors.expectClean();
  });

  test('a filter with higher priority delays the sensor', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Linha do tempo das threads');
    await expect(w.locator('[data-atraso-sensor]')).toHaveText('4 ms');
    await w.getByRole('combobox', { name: 'Prioridade do filtro' }).selectOption('3');
    await expect(w.locator('[data-atraso-sensor]')).toHaveText('64 ms');
    errors.expectClean();
  });

  test('a setting saved in the shell survives a reboot', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Converse com o sensor');
    const input = w.getByRole('textbox', { name: 'Linha para enviar pela serial' });
    await input.fill('app intervalo 300');
    await input.press('Enter');
    await input.fill('kernel reboot');
    await input.press('Enter');
    await expect(w.locator('[data-intervalo]')).toHaveText('300 s');
    await input.fill('settings read app/intervalo');
    await input.press('Enter');
    await expect(w.locator('[data-terminal]')).toContainText('2c 01 00 00');
    errors.expectClean();
  });

  test('SF12 takes 1,3 s on air for 4 bytes', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Tempo no ar e alcance');
    await expect(w.locator('[data-toa]')).toHaveText('51,5 ms');
    await w.getByRole('combobox', { name: 'Fator de espalhamento' }).selectOption('12');
    await expect(w.locator('[data-toa]')).toHaveText('1.319 ms');
    errors.expectClean();
  });

  test('a wrong AppKey stops the join', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Entrar na rede');
    await w.getByRole('combobox', { name: 'Situação' }).selectOption('appkey');
    const next = w.getByRole('button', { name: 'Próximo passo' });
    for (let i = 0; i < 4; i++) await next.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'falha');
    await expect(next).toBeDisabled();
    errors.expectClean();
  });

  test('the field station is done only with every strategy', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Uma semana da estação');
    await expect(w.locator('[data-pronto]')).toHaveAttribute('data-pronto', 'nao');
    for (const name of [/Guardar as leituras/, /Recusar downlink/, /DevNonce/, /código de falha/])
      await w.getByRole('checkbox', { name }).check();
    await expect(w.locator('[data-pronto]')).toHaveAttribute('data-pronto', 'sim');
    await expect(w.locator('[data-entregues]')).toHaveText('672 de 672');
    errors.expectClean();
  });
});
