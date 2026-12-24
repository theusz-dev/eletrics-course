import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm21-casa-inteligente/';
const LESSONS = ['02-mqtt', '07-alarme-e-cerca-eletrica'];
const HYDRATION = { timeout: 30_000 };

async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
  }
  for (const sim of await page.locator('[data-simulation]').all()) {
    await expect(sim).toHaveAttribute('data-ready', '', HYDRATION);
  }
}

test.describe('módulo 21: casa inteligente e segurança', () => {
  for (const slug of LESSONS) {
    test(`lesson ${slug} loads its simulations without errors`, async ({ page }) => {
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

  test('presence turns the lamp on through the broker, and the sensor leaves a last will', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}02-mqtt/`);
    const island = page.locator('astro-island:has(section.mqtt)').first();
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
    const house = island.locator('section.mqtt');
    await expect(house).toHaveAttribute('data-lampada', 'apagada');
    await house.getByRole('button', { name: 'Passar na frente do sensor' }).click();
    await expect(house).toHaveAttribute('data-lampada', 'acesa');
    await house.getByRole('button', { name: 'Tirar da tomada: Sensor de presença' }).click();
    await expect(house.locator('.mqtt__phone')).toContainText('offline');
    errors.expectClean();
  });
});
