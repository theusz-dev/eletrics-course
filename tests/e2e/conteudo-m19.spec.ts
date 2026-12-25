import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm19-comandos-eletricos/';
const LESSONS = [
  '01-componentes-do-painel',
  '02-partida-direta',
  '03-reversao-de-sentido',
  '04-partida-estrela-triangulo',
  '05-soft-starter-e-inversor',
  '06-sensores-e-comando-em-24-v',
  '07-seguranca-de-maquinas',
  '08-clp-por-dentro',
  '09-programar-em-ladder',
  '10-oficina-caixa-dagua-e-esteira',
];

async function simulation(page: Page, id: string) {
  const sim = page.locator(`[data-simulation="${id}"]`);
  await sim.scrollIntoViewIfNeeded();
  await expect(sim).toHaveAttribute('data-ready', '', { timeout: 20_000 });
  return sim;
}

for (const lesson of LESSONS) {
  test(`lesson ${lesson} loads cleanly`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}${lesson}/`);
    await expect(page.locator('h1')).toBeVisible();
    for (const island of await page.locator('astro-island').all()) {
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute('ssr', { timeout: 20_000 });
    }
    await expectNoHorizontalOverflow(page);
    await expectAccessible(page);
    errors.expectClean();
  });
}

test('19.1: the coil moves the contacts', async ({ page }) => {
  await page.goto(`${MODULE}01-componentes-do-painel/`);
  const sim = await simulation(page, 'm19/contator');
  await sim.locator('.sim-controls').getByRole('switch', { name: /S1/ }).click();
  await expect(sim.locator('.sim-controls').getByRole('switch', { name: /S1/ })).toBeChecked();
});
