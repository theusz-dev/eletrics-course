import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm22-automotiva/';
const LESSONS = [
  '01-esquema-eletrico-do-carro',
  '02-bateria-e-partida',
  '03-alternador',
  '04-iluminacao-e-acessorios',
  '05-sensores-do-motor',
  '06-ignicao-e-injecao',
  '07-rede-can',
  '08-scanner-obd',
  '09-oficina-carro-sem-bateria',
];

test.describe('módulo 22: elétrica automotiva', () => {
  for (const slug of LESSONS) {
    test(`lesson ${slug} runs its simulations without errors`, async ({ page }) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island:visible').all()) {
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
      }
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }
});
