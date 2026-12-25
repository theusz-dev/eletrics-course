import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm26-robotica/';
const PILOTS = ['04-sensores-de-linha-e-distancia', '06-robo-que-segue-linha'];

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 26: robótica', () => {
  test('the module page lists the two pilot lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of PILOTS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of PILOTS) {
    test(`lesson ${slug} loads without errors and fits the screen`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island').all()) {
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
      }
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the line follower runs, counts time and restarts', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}06-robo-que-segue-linha/`);
    const robot = await widget(page, 'section.robo');
    await expect(robot.getByText('Pronto para largar.')).toBeVisible();
    await robot.getByRole('button', { name: 'Largar' }).click();
    await expect(robot.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(
      robot
        .getByText('Seguindo a linha.')
        .or(robot.getByText(/zigue-zague/))
        .first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    await robot.getByRole('button', { name: 'Pausar' }).click();
    await expect(robot.getByRole('button', { name: 'Continuar' })).toBeVisible();
    await robot.getByRole('button', { name: 'Recomeçar' }).click();
    await expect(robot.getByRole('button', { name: 'Largar' })).toBeVisible();
    errors.expectClean();
  });
});
