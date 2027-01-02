import { expect, test } from '@playwright/test';
import { CURRICULUM } from '../../src/course/curriculum';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

/** The course experience pages (home, catalog, tracks, glossary, search, progress, offline). */
const PAGES = [
  '',
  'modulos/',
  'trilhas/',
  'trilhas/portao-eletronico/',
  'glossario/',
  'glossario/tensao/',
  'busca/',
  'progresso/',
  'offline/',
];

test('home shows the tracks, the modules and the reference case', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('eletricidade');

  const tracks = page.locator('#trilhas');
  for (const name of [
    'Portão eletrônico',
    'Eletricista residencial',
    'Eletrônica maker',
    'Curso completo',
    'Conserto de eletrodomésticos',
  ]) {
    await expect(tracks.getByRole('heading', { name, exact: true })).toBeVisible();
  }

  const modules = page.locator('#modulos');
  await expect(modules.getByRole('heading', { level: 2, name: 'Módulos' })).toBeVisible();
  // The whole curriculum is shown, published or not.
  await expect(modules.getByRole('heading', { level: 4 })).toHaveCount(CURRICULUM.length);

  // Nothing studied yet: no "continuar".
  await expect(page.locator('[data-resume]')).toBeHidden();
  errors.expectClean();
});

test('the switch on the home page opens and closes the circuit', async ({ page }) => {
  await page.goto('');
  await page.getByRole('button', { name: 'Abrir a chave' }).click();
  await expect(page.getByText('a corrente é zero')).toBeVisible();
  await page.getByRole('button', { name: 'Fechar a chave' }).click();
  await expect(page.getByText('passa 0,42 A')).toBeVisible();
});

test('module catalog lists every planned lesson', async ({ page }) => {
  await page.goto('modulos/');
  const modules = page.locator('details');
  await expect(modules).toHaveCount(CURRICULUM.length);
  // Every module of parts 1 to 4 is published: the rows start open and none is "em breve".
  const last = page.locator('details#m17-projetos');
  await expect(last).toHaveAttribute('open', '');
  await expect(last.getByRole('link', { name: /Lâmpada inteligente|ESP32/ }).first()).toBeVisible();
  for (const part of [1, 2, 3, 4]) {
    await expect(page.locator(`#parte-${part}`).getByText('Em breve')).toHaveCount(0);
  }
  // The specializations open little by little.
  await expect(page.locator('#parte-5 details')).toHaveCount(
    CURRICULUM.filter((m) => m.parte === 5).length,
  );

  // A link to a module opens its row.
  await page.goto('modulos/#m08-motores');
  await expect(page.locator('details#m08-motores')).toHaveAttribute('open', '');
});

test('track page shows who it is for and the steps of the track', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('trilhas/');
  await expect(page.getByRole('heading', { level: 2, name: 'Para aprofundar' })).toBeVisible();
  await page
    .getByRole('link', { name: /Portão eletrônico/ })
    .first()
    .click();
  await expect(page).toHaveURL(/trilhas\/portao-eletronico\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Portão eletrônico/);
  await expect(page.getByText('Para quem:')).toBeVisible();
  for (const name of ['Comece aqui', 'Projeto real: automatizador de portão']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  errors.expectClean();
});

for (const theme of ['light', 'dark'] as const) {
  test(`course pages have no serious accessibility violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of PAGES) {
      await test.step(path || 'início', async () => {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectAccessible(page);
      });
    }
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of PAGES) {
    test(`fits 360 px without sideways scrolling: /${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoHorizontalOverflow(page);
    });
  }

  test('the menu opens with the site links and closes with Escape', async ({ page }) => {
    await page.goto('');
    const button = page.getByRole('button', { name: 'Menu', exact: true });
    await button.click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    for (const name of ['Início', 'Módulos', 'Trilhas', 'Glossário', 'Busca', 'Meu progresso']) {
      await expect(menu.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(menu.getByRole('link', { name: 'Início' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});
