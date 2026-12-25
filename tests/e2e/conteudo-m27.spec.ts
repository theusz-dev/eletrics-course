import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm27-conserto-de-celulares/';
const SLUGS = [
  '01-celular-por-dentro',
  '02-bancada-e-ferramentas',
  '03-esquema-e-mapa-da-placa',
  '04-linhas-de-alimentacao',
  '05-achar-um-curto',
  '06-bateria-e-usb-c',
  '07-tela-toque-e-cabos-flat',
  '08-microsolda',
  '09-placa-que-caiu-na-agua',
  '10-oficina-notebook-que-nao-liga',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 27: conserto de celulares e notebooks', () => {
  test('the module page lists its ten lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of SLUGS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of SLUGS) {
    test(`lesson ${slug} loads without errors and fits the screen`, async ({ page }) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island').all()) {
        if (!(await island.locator(':scope > *').first().isVisible())) continue;
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
      }
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the bench supply goes into current limit on the shorted phone', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Seis celulares');
    await w.getByText('Celular B', { exact: true }).click();
    await w.getByRole('button', { name: 'Ligar a fonte' }).click();
    await expect(w.locator('[data-cc]')).toBeVisible();
    await expect(w.locator('[data-corrente]')).toHaveText('2,000 A');
    await w.getByRole('combobox').selectOption('curto');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso.');
    errors.expectClean();
  });

  test('the board map lights a line and ticks its task', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Ache as peças');
    await w.getByRole('combobox').selectOption('VDD_MAIN');
    await expect(w.locator('[data-linha="VDD_MAIN"]')).toContainText('9 capacitores');
    await w.getByRole('button', { name: 'L2: Bobina da memória, 1 µH' }).click();
    await expect(w.getByText('Tarefas (2 de 4)')).toBeVisible();
    errors.expectClean();
  });

  test('the sequence shows the open filter on board 2', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Ache a primeira linha');
    await w.getByText('Placa 2', { exact: true }).click();
    await w.getByRole('button', { name: /Medir em FL1/ }).click();
    await expect(w.locator('[data-leitura="VBAT_CON"]')).toHaveText('3,85 V');
    await expect(w.locator('[data-leitura="VBAT"]')).toHaveText('0 V');
    errors.expectClean();
  });

  test('the short hunt finds C6 and clears the line', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Qual peça é?');
    await w.getByRole('button', { name: 'Ligar a fonte' }).click();
    await expect(w.locator('[data-cc]')).toBeVisible();
    await w.getByRole('button', { name: /^C6:/ }).click();
    await expect(w.locator('[data-mv]')).toHaveText('80 mV');
    await w.getByRole('button', { name: 'Retirar C6 com ar quente' }).click();
    await expect(w.locator('[data-resolvido]')).toBeVisible();
    await expect(w.locator('[data-resistencia]')).toContainText('OL');
    errors.expectClean();
  });

  test('the hot air station tears the pad when pulled too early', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Tire a peça');
    await w.getByRole('button', { name: 'Ligar o ar' }).click();
    await w.getByRole('button', { name: 'Puxar com a pinça' }).click();
    await expect(w.locator('[data-resultado="problema"]')).toContainText('ilha');
    errors.expectClean();
  });

  test('the laptop workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Seis notebooks');
    await w.getByText('Notebook 3', { exact: true }).click();
    await w.getByRole('button', { name: /outro carregador/ }).click();
    await expect(w.locator('[data-verificacao="outro"]')).toContainText('liga');
    await w.getByRole('combobox').selectOption('carregador');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
