import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm24-projeto-de-placas/';
const SLUGS = [
  '01-da-protoboard-ao-projeto',
  '02-esquema-no-kicad',
  '03-encapsulamentos-e-footprints',
  '04-posicionamento-e-trilhas',
  '05-conferir-e-fabricar',
  '06-solda-smd',
  '07-primeira-energizacao',
  '08-oficina-modulo-de-rele',
];

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 24: projeto de placas', () => {
  test('the module page lists its eight lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of SLUGS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of SLUGS) {
    test(`lesson ${slug} loads without errors and fits the screen`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island').all()) {
        // Workshop steps that are not open yet hold hidden islands.
        if (!(await island.locator(':scope > *').first().isVisible())) continue;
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

  test('the schematic review finds the four errors', async ({ page }) => {
    await page.goto(`${MODULE}02-esquema-no-kicad/`);
    const review = await widget(page, 'section:has(.esquema__grade)');
    for (const ref of ['C1', 'R1', 'Q1', 'D1'])
      await review.getByRole('checkbox', { name: new RegExp(`^${ref} `) }).check();
    await review.getByRole('button', { name: 'Conferir' }).click();
    await expect(review).toContainText('Todos os erros encontrados');
  });

  test('the footprint game and the reflow profile answer', async ({ page }) => {
    await page.goto(`${MODULE}03-encapsulamentos-e-footprints/`);
    const game = await widget(page, 'section:has(.encaixes__grade)');
    await game.getByRole('combobox', { name: /DIP-8/ }).selectOption('D');
    await expect(game).toContainText('1 de 5 encaixes certos');

    await page.goto(`${MODULE}06-solda-smd/`);
    const oven = await widget(page, 'section:has(.refluxo__grafico)');
    await oven.getByRole('slider', { name: /Rampa/ }).fill('1.5');
    await oven.getByRole('slider', { name: /patamar/ }).fill('90');
    await oven.getByRole('slider', { name: /pico/ }).fill('245');
    await oven.getByRole('slider', { name: /acima da fusão/ }).fill('60');
    await expect(oven).toContainText('Perfil dentro dos limites típicos');
  });

  test('the power-up bench diagnoses a board', async ({ page }) => {
    await page.goto(`${MODULE}07-primeira-energizacao/`);
    const bench = await widget(page, 'section:has(.energia__passos)');
    await bench.getByRole('button', { name: /Inspeção visual/ }).click();
    await bench.getByRole('button', { name: /Resistência entre/ }).click();
    await expect(bench).toContainText('70 Ω');
    await bench.getByRole('radio', { name: /Q1 em curto/ }).check();
    await expect(bench).toContainText('Isso.');
  });

  test('the KiCad files of the workshop are served', async ({ page }) => {
    await page.goto(`${MODULE}08-oficina-modulo-de-rele/`);
    for (const ext of ['kicad_pro', 'kicad_sch', 'kicad_pcb']) {
      const href = await page.locator(`a[href$="modulo-rele.${ext}"]`).first().getAttribute('href');
      expect((await page.request.get(href!)).ok(), ext).toBe(true);
    }
  });
});
