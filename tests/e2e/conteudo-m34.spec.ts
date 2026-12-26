import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm34-telas-e-displays/';
const SLUGS = [
  '01-do-pixel-a-imagem',
  '02-leds-sete-segmentos-e-multiplexacao',
  '03-cristal-liquido',
  '04-matriz-ativa',
  '05-luz-de-fundo-e-escurecimento-local',
  '06-oled',
  '07-papel-eletronico',
  '08-toque-resistivo-e-capacitivo',
  '09-sinais-de-video',
  '10-oficina-placar-com-display',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

/** Sets a range input and fires the events React listens to. */
async function slide(page: Page, w: ReturnType<Page['locator']>, label: string, value: number) {
  const input = w.locator('label', { hasText: label }).locator('input[type="range"]');
  await input.evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

test.describe('módulo 34: telas e displays', () => {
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

  test('the pixel magnifier gives the density of each screen', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Três luzes, uma cor');
    await expect(w.locator('[data-ppi]')).toHaveText('457 ppi');
    await w.getByRole('combobox', { name: 'Tela' }).selectOption('tv-fhd');
    await expect(w.locator('[data-distancia]')).toHaveText('2,2 m');
    errors.expectClean();
  });

  test('the multiplexed display flickers when scanned slowly', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Um dígito de cada vez');
    await expect(w.locator('[data-media]')).toHaveText('5 mA');
    await expect(w.locator('[data-cintilacao]')).toHaveAttribute('data-cintilacao', 'estavel');
    await slide(page, w, 'Varredura completa', 20);
    await expect(w.locator('[data-cintilacao]')).toHaveAttribute('data-cintilacao', 'pisca');
    errors.expectClean();
  });

  test('the passive matrix runs out of contrast', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Quantas linhas cabem');
    await expect(w.locator('[data-contraste]')).toHaveText('2,1:1');
    await w.getByText('240', { exact: true }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Sem contraste útil');
    await w.getByText('Ativa (TFT)', { exact: true }).click();
    await expect(w.locator('[data-contraste]')).toHaveText('1.000:1');
    errors.expectClean();
  });

  test('local dimming cuts the halo with mini-LED', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Apague a luz onde a imagem é preta');
    await expect(w.locator('[data-contraste]')).toHaveText('1.000:1');
    await w.getByRole('combobox', { name: 'Luz de fundo' }).selectOption('mini');
    await expect(w.locator('[data-halo]')).toHaveText('2 %');
    errors.expectClean();
  });

  test('dark mode saves power only on the OLED', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Quem gasta menos depende da imagem');
    await expect(w.locator('[data-oled]')).toHaveText('2,25 W');
    await w.getByText('Aplicativo no modo escuro', { exact: true }).click();
    await expect(w.locator('[data-oled]')).toHaveText('0,41 W');
    await expect(w.locator('[data-lcd]')).toHaveText('1,45 W');
    errors.expectClean();
  });

  test('the fast e-paper update leaves a ghost and the full one does not', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Pinte as três cápsulas da mesma cor');
    await w.getByRole('button', { name: 'Pintar de branco' }).click();
    await expect(w.locator('[data-fantasma]')).toHaveText('28 %');
    await w.getByRole('button', { name: 'Recomeçar' }).click();
    await w.getByText('Completa (pisca)', { exact: true }).click();
    await w.getByRole('button', { name: 'Pintar de branco' }).click();
    await expect(w.locator('[data-fantasma]')).toHaveText('0 %');
    errors.expectClean();
  });

  test('self capacitance reports ghosts with two fingers', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Onde estão os dedos?');
    await expect(w.locator('[data-fantasmas]')).toHaveText('2');
    await w.getByText('Capacitância mútua (cada cruzamento)', { exact: true }).click();
    await expect(w.locator('[data-fantasmas]')).toHaveText('0');
    errors.expectClean();
  });

  test('4K at 60 Hz needs HDMI 2.0', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Quantos bits por segundo a tela pede');
    await expect(w.locator('[data-interface="hdmi14"]')).toHaveAttribute('data-cabe', 'nao');
    await expect(w.locator('[data-interface="hdmi20"]')).toHaveAttribute('data-cabe', 'sim');
    errors.expectClean();
  });

  test('the scoreboard workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete placares com defeito');
    await w.getByText('Placar 2', { exact: true }).click();
    await w.getByRole('button', { name: /Programa que procura endereços/ }).click();
    await expect(w.locator('[data-verificacao="scanner"]')).toContainText('0x3F');
    await w.getByRole('combobox').selectOption('endereco');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
