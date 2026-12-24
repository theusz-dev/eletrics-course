import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

/** The real-life 3D scenes of modules 12 to 17 follow the activity around them. */
async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('cenas reais dos módulos 12 a 17', () => {
  test('a click on a test post of the 3D bench moves the red probe', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto('m15-diagnostico/01-metodo-de-diagnostico/');
    const caca = await widget(page, 'section.caca');
    await caca.locator('.m3d').scrollIntoViewIfNeeded();
    await expect(caca.locator('.m3d')).toHaveAttribute('data-status', 'ready', { timeout: 60_000 });
    // The scene tells the page with an event that bubbles from the canvas.
    await caca
      .locator('canvas')
      .evaluate((el) =>
        el.dispatchEvent(new CustomEvent('kit3d:toque', { detail: 'TP0', bubbles: true })),
      );
    await expect(caca.getByLabel('Ponta vermelha')).toHaveValue('TP0');
    errors.expectClean();
  });

  test('the switch in the staircase scene works the simulation', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto('m17-projetos/02-escada-interruptor-paralelo/');
    const sim = await widget(page, '[data-simulation="m17/escada-sensor"]');
    const scene = sim.locator('.m3d');
    await scene.scrollIntoViewIfNeeded();
    await expect(scene).toHaveAttribute('data-status', 'ready', { timeout: 60_000 });
    const control = sim
      .getByRole('group', { name: 'Controles do circuito' })
      .getByRole('switch', { name: /Interruptor de baixo/ });
    await expect(control).not.toBeChecked();
    await scene
      .locator('canvas')
      .evaluate((el) =>
        el.dispatchEvent(new CustomEvent('kit3d:toque', { detail: 'S1', bubbles: true })),
      );
    await expect(control).toBeChecked();
    errors.expectClean();
  });

  test('the signal stops arriving as the person walks away', async ({ page }) => {
    await page.goto('m13-sem-fio/02-antenas/');
    const antena = await widget(page, 'section.antena');
    const arrives = antena.locator('[data-chega]');
    await expect(arrives).toHaveAttribute('data-chega', 'sim');
    await antena.getByRole('slider', { name: /Distância/ }).fill('200');
    await expect(arrives).toHaveAttribute('data-chega', 'nao');
  });

  test('the TV obeys the infrared remote', async ({ page }) => {
    await page.goto('m13-sem-fio/04-infravermelho-bluetooth-e-wifi/');
    const ir = await widget(page, 'section.ir');
    await ir.locator('label.lw__choice', { hasText: 'Liga/desliga' }).click();
    await ir.getByRole('button', { name: 'Apertar', exact: true }).click();
    await expect(ir.getByRole('application', { name: /TV desligada/ })).toBeVisible();
  });
});
