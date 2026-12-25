import { expect, test, type Locator, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm25-mobilidade-eletrica/';
const LESSONS = [
  '01-celulas-de-litio-por-dentro',
  '02-celulas-em-serie-e-em-paralelo',
  '03-bms',
  '04-carga-e-vida-util',
  '05-motor-brushless-e-controlador',
  '06-freio-regenerativo',
  '07-recarga-do-carro-em-casa',
  '08-por-que-a-bateria-pega-fogo',
  '09-oficina-bicicleta-sem-autonomia',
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

async function hydrated(page: Page, inner: string): Promise<Locator> {
  const island = page.locator(`astro-island:has(${inner})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', HYDRATION);
  return island.locator(inner).first();
}

test.describe('módulo 25: baterias e mobilidade elétrica', () => {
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

  test('the weak group of lesson 25.3 trips the BMS on a hill', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}03-bms/`);
    const widget = await hydrated(page, '.mob');
    for (let k = 0; k < 4; k++) await widget.getByRole('button', { name: /Rodar/ }).click();
    await expect(widget.locator('.lw__status')).toContainText(/dentro dos limites/);
    await widget.getByLabel('Potência pedida ao motor').fill('1100');
    await expect(widget.locator('.lw__status')).toContainText(/BMS cortou/);
    errors.expectClean();
  });

  test('the bench of lesson 25.9 accepts the right diagnosis', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}09-oficina-bicicleta-sem-autonomia/`);
    const widget = await hydrated(page, '.mob');
    await widget.getByRole('button', { name: /cada grupo puxando 25 A/ }).click();
    await widget.getByRole('button', { name: /grupo de células perdeu capacidade/ }).click();
    await expect(widget.locator('.lw__status')).toContainText(/Certo/);
    errors.expectClean();
  });
});
