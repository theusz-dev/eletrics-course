import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm28-radio-e-telecomunicacoes/';
const SLUGS = [
  '01-do-som-a-onda-de-radio',
  '02-modulacao-am',
  '03-modulacao-fm',
  '04-circuito-sintonizado',
  '05-radio-de-galena',
  '06-receptor-super-heterodino',
  '07-antenas-e-cabos-coaxiais',
  '08-propagacao-e-alcance',
  '09-radio-digital-tv-e-celular',
  '10-oficina-receptor-am',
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

test.describe('módulo 28: rádio e telecomunicações', () => {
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

  test('the band ruler counts the FM channels', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Quem usa cada faixa');
    await expect(w.locator('[data-canais]')).toHaveText('100');
    await w.getByText('Rádio AM (ondas médias)', { exact: true }).click();
    await expect(w.locator('[data-canais]')).toHaveText('117');
    errors.expectClean();
  });

  test('the AM transmitter warns about overmodulation', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Module a portadora');
    await expect(w.locator('[data-laterais]')).toHaveText('11 %');
    await slide(page, w, 'Índice de modulação', 1.3);
    await expect(w.locator('div[role="status"]')).toContainText('Sobremodulação');
    errors.expectClean();
  });

  test('the superheterodyne lets the image in without a preselector', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Sintonize sem deixar');
    await slide(page, w, 'Dial', 700e3);
    await expect(w.locator('[data-recepcao]')).toHaveAttribute('data-recepcao', 'imagem');
    await slide(page, w, 'Q do pré-seletor', 100);
    await expect(w.locator('[data-recepcao]')).toHaveAttribute('data-recepcao', 'limpo');
    errors.expectClean();
  });

  test('the TV antenna budget improves with a roof yagi', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Leve o sinal do telhado');
    await expect(w.locator('[data-situacao]')).toHaveAttribute('data-situacao', 'instavel');
    await w.getByRole('combobox', { name: 'Antena' }).selectOption('yagi');
    await expect(w.locator('[data-situacao]')).toHaveAttribute('data-situacao', 'bom');
    errors.expectClean();
  });

  test('the link fails beyond the radio horizon', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'O sinal chega do outro lado');
    await expect(w.locator('[data-enlace]')).toHaveAttribute('data-enlace', 'ok');
    await slide(page, w, 'Distância', 12);
    await expect(w.locator('[data-enlace]')).toHaveAttribute('data-enlace', 'falha');
    await expect(w.locator('div[role="status"]')).toContainText('Além do horizonte');
    errors.expectClean();
  });

  test('the receiver workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete rádios com defeito');
    await w.getByText('Rádio 3', { exact: true }).click();
    await w.getByRole('button', { name: /Osciloscópio na saída do detector/ }).click();
    await expect(w.locator('[data-verificacao="detector"]')).toContainText('Zero');
    await w.getByRole('combobox').selectOption('diodo-aberto');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
