import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm17-projetos/';

const LESSONS = [
  '01-ventilador-de-teto',
  '02-escada-interruptor-paralelo',
  '03-fita-de-led',
  '04-fechadura-e-porteiro',
  '05-sistema-eletrico-do-carro',
  '06-backup-de-energia',
  '07-lampada-com-esp32',
];

/** Hydrates the visible islands (the 3D models inside workshop steps stay closed). */
async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island:visible').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  }
}

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 17: projetos da vida real', () => {
  test('the module page lists the seven lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of LESSONS) {
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    }
    errors.expectClean();
  });

  for (const slug of LESSONS) {
    test(`lesson ${slug} loads its widgets without errors`, async ({ page }) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await hydrateAll(page);
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the gate cable of lesson 17.4 opens with two pairs', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}04-fechadura-e-porteiro/`);
    const portao = await widget(page, 'section.portao');
    await expect(portao.locator('.lw__status--warn')).toBeVisible();
    await portao.locator('label.lw__choice', { hasText: '2' }).click();
    await expect(portao.locator('.lw__status--warn')).toHaveCount(0);
    errors.expectClean();
  });

  test('the fuse box of lesson 17.5 scores a right fuse', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}05-sistema-eletrico-do-carro/`);
    const caixa = await widget(page, 'section.fusiveis');
    await caixa.locator('.fusiveis__slot').first().locator('label', { hasText: '15 A' }).click();
    await expect(caixa.locator('.fusiveis__slot').first()).toHaveAttribute('data-verdict', 'certo');
    await expect(caixa.locator('.fusiveis__rodape')).toContainText('1 de 5 certos');
    errors.expectClean();
  });

  test('the backup planner of lesson 17.6 asks for a sine inverter with the fridge', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}06-backup-de-energia/`);
    const backup = await widget(page, 'section.backup');
    await expect(backup.locator('.lw__status--warn')).toHaveCount(0);
    await backup.getByLabel(/Geladeira/).check();
    await expect(backup.locator('.lw__status--warn')).toContainText('senoidal pura');
    errors.expectClean();
  });

  test('the smart lamp of lesson 17.7 works with the right wiring', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}07-lampada-com-esp32/`);
    const lampada = await widget(page, 'section.esp-lampada');
    await lampada.getByRole('button', { name: 'Mostrar a ligação certa' }).click();
    await lampada.getByRole('button', { name: 'Ligar o disjuntor' }).click();
    await lampada.getByRole('button', { name: 'Tocar no aplicativo' }).click();
    await expect(lampada.locator('svg[data-lit="true"]')).toBeVisible();
    errors.expectClean();
  });
});
