import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm24-projeto-de-placas/';

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 24: projeto de placas', () => {
  test('the module page lists the two pilot lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of ['04-posicionamento-e-trilhas', '05-conferir-e-fabricar'])
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of ['04-posicionamento-e-trilhas', '05-conferir-e-fabricar']) {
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

  test('the trace editor routes the board and shows it in 3D', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}04-posicionamento-e-trilhas/`);
    const editor = await widget(page, 'section.editor-trilhas');
    const summary = editor.locator('[data-resumo]');
    await expect(summary).toContainText('Faltam');
    await editor.getByRole('button', { name: 'Rotear o que falta' }).click();
    await expect(summary).toContainText('pode ir para a fabricação', { timeout: 30_000 });
    await editor.getByRole('slider', { name: 'Corrente da carga' }).fill('10');
    await expect(summary).toContainText('problema');
    await editor.getByRole('button', { name: 'Apagar tudo' }).click();
    await expect(editor.locator('path[data-track]')).toHaveCount(0);
    await editor.getByRole('button', { name: 'Ver a minha placa em 3D' }).click();
    await expect(editor.locator('.m3d')).toHaveAttribute('data-status', 'ready', {
      timeout: 60_000,
    });
    errors.expectClean();
  });

  test('the Gerber viewer checks the answers and downloads the package', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}05-conferir-e-fabricar/`);
    const viewer = await widget(page, 'section.camadas');
    await viewer.locator('label.lw__choice', { hasText: 'Nada: pode mandar' }).click();
    await expect(viewer.locator('[data-feedback]')).toContainText('Não é isso');
    await viewer.locator('label.lw__choice', { hasText: 'máscara de cima' }).click();
    await expect(viewer.locator('[data-feedback]')).toContainText('Certo');
    await viewer.getByRole('checkbox', { name: /Furação/ }).check();
    await expect(viewer.locator('g[data-layer="Drill"] circle').first()).toBeAttached();
    const download = page.waitForEvent('download');
    await viewer.getByRole('button', { name: /Baixar o pacote certo/ }).click();
    expect((await download).suggestedFilename()).toBe('modulo-rele-gerber.zip');
    errors.expectClean();
  });
});
