import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm20-energia-solar/';
const LESSONS = [
  '01-consumo-e-sol',
  '02-paineis-em-serie-e-em-paralelo',
  '03-mppt-e-inversor',
  '04-sistema-ligado-a-rede',
  '05-sistema-isolado-e-hibrido',
  '06-bancos-de-litio-e-bms',
  '07-protecao-do-lado-cc',
  '08-carregador-de-carro-eletrico',
  '09-dimensionar-uma-casa',
];

/** Lessons with 3D and simulations take several seconds on a loaded runner. */
const HYDRATION = { timeout: 20_000 };

async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
  }
  for (const sim of await page.locator('[data-simulation]').all()) {
    await expect(sim).toHaveAttribute('data-ready', '');
  }
}

/** The hydrated island that contains `inner`. */
async function hydrated(page: Page, inner: string): Promise<Locator> {
  const island = page.locator(`astro-island:has(${inner})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', HYDRATION);
  return island.locator(inner).first();
}

test.describe('módulo 20: energia solar e baterias', () => {
  for (const slug of LESSONS) {
    test(`lesson ${slug} loads its simulations and widgets without errors`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await hydrateAll(page);
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the sun widget of lesson 20.1 generates less with the roof facing south', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}01-consumo-e-sol/`);
    const widget = await hydrated(page, '.solar');
    const year = widget.locator('[data-output="year"]');
    await expect(year).toContainText(/3\.6\d\d/);
    await widget.getByLabel('Telhado voltado para').selectOption({ label: 'Sul' });
    await expect(year).toContainText(/3\.0\d\d/);
    errors.expectClean();
  });

  test('the string widget of lesson 20.2 warns when the cold voltage passes 600 V', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}02-paineis-em-serie-e-em-paralelo/`);
    const widget = await hydrated(page, '.solar');
    await expect(widget.locator('.lw__status')).toContainText(/cabe/i);
    await widget.getByLabel('Painéis em série').fill('16');
    await expect(widget.locator('.lw__status')).toContainText(/600\sV/);
    errors.expectClean();
  });

  test('the tracker of lesson 20.3 gets stuck on the small peak with shade', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}03-mppt-e-inversor/`);
    const widget = await hydrated(page, '.solar');
    await widget.getByLabel('Painéis na sombra').selectOption('4');
    await widget.getByRole('button', { name: 'Rastrear' }).click();
    await expect(widget.locator('.lw__status')).toContainText('pico menor');
    await widget.getByRole('button', { name: 'Varrer a curva toda' }).click();
    await expect(widget.locator('.lw__status')).toContainText('máxima potência');
    errors.expectClean();
  });

  test('the grid widget of lesson 20.4 goes dark in a power cut', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}04-sistema-ligado-a-rede/`);
    const widget = await hydrated(page, '.solar');
    await widget.getByLabel('Faltou energia na rua').check();
    await expect(widget.locator('.lw__status')).toContainText('anti-ilhamento');
    errors.expectClean();
  });

  test('the BMS of lesson 20.6 cuts before the pack does', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}06-bancos-de-litio-e-bms/`);
    const widget = await hydrated(page, '.solar');
    await widget.getByRole('button', { name: 'Carregar', exact: true }).click();
    await expect(widget.locator('.lw__status')).toContainText('O BMS cortou');
    await widget.getByRole('checkbox', { name: 'Com BMS' }).uncheck();
    await widget.getByRole('button', { name: 'Carregar', exact: true }).click();
    await expect(widget.locator('.lw__status')).toContainText('passou de 3,65');
    errors.expectClean();
  });

  test('the charger of lesson 20.8 trips the breaker without load management', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}08-carregador-de-carro-eletrico/`);
    const widget = await hydrated(page, '.solar');
    await expect(widget.locator('.lw__status')).toContainText('desarmar');
    await widget.getByLabel('Gerenciamento de carga').check();
    await expect(widget.locator('.lw__status')).toContainText('reduziu');
    errors.expectClean();
  });
});
