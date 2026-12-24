import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

// Up to a minute for the 3D view on CI (software WebGL), then the checks.
test.describe.configure({ timeout: 90_000 });

test.describe('3D bench', () => {
  test('builds the circuit with real parts and shares its state with the schematic', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto('m00-comece-aqui/01-como-usar-este-curso/?qualidade=baixa');
    await page.locator('[data-sim-island="m00/lanterna"]').scrollIntoViewIfNeeded();
    const sim = page.locator('[data-simulation="m00/lanterna"][data-ready]');
    const views = sim.getByRole('group', { name: 'Ver o circuito como' });
    await views.getByRole('button', { name: 'Bancada 3D' }).click();
    const bench = sim.locator('.bench');
    await expect(bench).toHaveAttribute('data-status', 'ready', { timeout: 60_000 });
    await expect(bench.locator('canvas')).toHaveCount(1);

    const power = sim
      .getByRole('group', { name: 'Controles do circuito' })
      .getByRole('switch', { name: 'Chave liga/desliga' });
    const before = await power.getAttribute('aria-checked');
    await power.click();
    await expect(power).not.toHaveAttribute('aria-checked', before!);
    await expectAccessible(page);
    await expectNoHorizontalOverflow(page);

    await views.getByRole('button', { name: 'Esquema' }).click();
    await expect(bench).toHaveCount(0);
    await expect(power).not.toHaveAttribute('aria-checked', before!);
    errors.expectClean();
  });

  test('is the first view where the lesson asks for it', async ({ page }) => {
    await page.goto('m02-circuitos-cc/02-associacao-em-serie/?qualidade=baixa');
    await page.locator('[data-sim-island="m02/serie-lampadas"]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-bench="m02/serie-lampadas"]')).toHaveAttribute(
      'data-status',
      'ready',
      { timeout: 60_000 },
    );
  });
});

test('the student changes a part and gets back to the original', async ({ page }) => {
  await page.goto('m02-circuitos-cc/01-o-circuito-eletrico/?qualidade=baixa');
  const view = page.locator('[data-part="flashlight"]');
  await view.scrollIntoViewIfNeeded();
  await expect(view).toHaveAttribute('data-status', 'ready', { timeout: 60_000 });
  const panel = view.getByRole('group', { name: /^Ajustes/ });
  await panel.getByLabel('Pilhas').selectOption('uma-invertida');
  await expect(panel).toContainText('as duas tensões se cancelam');
  await panel.getByRole('button', { name: 'Voltar ao original' }).click();
  await expect(panel.getByLabel('Pilhas')).toHaveValue('certas');
  await view.getByRole('button', { name: 'Ajustar' }).click();
  await expect(panel).toHaveCount(0);
});
