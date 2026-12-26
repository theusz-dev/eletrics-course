import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm31-eletronica-de-satelites/';
const SLUGS = [
  '01-o-satelite-por-dentro',
  '02-paineis-solares-no-espaco',
  '03-bateria-e-eclipse',
  '04-distribuicao-de-energia',
  '05-comunicacao-com-a-terra',
  '06-passagens-e-doppler',
  '07-tv-por-satelite',
  '08-gps',
  '09-radiacao',
  '10-oficina-estacao-meteorologica',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

/** Sets a range input and fires the events React listens to. */
async function slide(w: ReturnType<Page['locator']>, label: string, value: number) {
  const input = w.locator('label', { hasText: label }).locator('input[type="range"]');
  await input.evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

test.describe('módulo 31: eletrônica de satélites', () => {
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

  test('the orbit picker shows the geostationary satellite standing still', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Quanto mais alto');
    await expect(w.locator('[data-periodo]')).toHaveText('94,5 min');
    await w.getByText('Geoestacionário', { exact: true }).click();
    await expect(w.locator('[data-passagem]')).toHaveText('parado no céu');
    errors.expectClean();
  });

  test('the power budget fails with silicon cells', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O sol paga a conta');
    await expect(w.locator('[data-balanco]')).toHaveAttribute('data-balanco', 'ok');
    await w.getByRole('combobox', { name: 'Células' }).selectOption('silicio');
    await expect(w.locator('[data-balanco]')).toHaveAttribute('data-balanco', 'falta');
    errors.expectClean();
  });

  test('a smaller battery discharges deeper', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Seis voltas');
    await expect(w.locator('[data-dod]')).toHaveText('12 %');
    await w.getByText('10 Wh', { exact: true }).click();
    await expect(w.locator('[data-dod]')).toHaveText('24 %');
    errors.expectClean();
  });

  test('the downlink closes only high in the sky with a simple antenna', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Os dados chegam');
    await expect(w.locator('[data-enlace]')).toHaveAttribute('data-enlace', 'ok');
    await w.getByRole('combobox', { name: 'Estação terrena' }).selectOption('vertical');
    await expect(w.locator('[data-enlace]')).toHaveAttribute('data-enlace', 'falha');
    await slide(w, 'Elevação do satélite', 90);
    await expect(w.locator('[data-enlace]')).toHaveAttribute('data-enlace', 'ok');
    errors.expectClean();
  });

  test('the Doppler is zero at the top of the pass', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Siga o satélite');
    await expect(w.locator('[data-doppler-max]')).toHaveText('±10,2 kHz');
    await slide(w, 'Momento da passagem', 0);
    await expect(w.locator('[data-doppler]')).toHaveText('0 kHz');
    errors.expectClean();
  });

  test('the dish points north-west from São Paulo', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Para onde apontar');
    await expect(w.locator('[data-azimute]')).toHaveText('313°');
    await expect(w.locator('[data-direcao]')).toHaveText('noroeste');
    await w.getByRole('combobox', { name: 'Cidade' }).selectOption('manaus');
    await expect(w.locator('[data-elevacao]')).toHaveText('78°');
    errors.expectClean();
  });

  test('solving the clock makes the ranges meet', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Acerte o relógio');
    await expect(w.locator('[data-fixo]')).toHaveAttribute('data-fixo', 'nao');
    await w.getByRole('button', { name: 'Resolver como o receptor' }).click();
    await expect(w.locator('[data-fixo]')).toHaveAttribute('data-fixo', 'sim');
    errors.expectClean();
  });

  test('EDAC with scrubbing keeps the memory clean', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Um dia de memória');
    await expect(w.locator('[data-perdidas]')).toHaveText('118');
    await w.getByText('EDAC (código de Hamming)', { exact: true }).click();
    await w.getByText('A cada minuto', { exact: true }).click();
    await expect(w.locator('[data-memoria]')).toHaveAttribute('data-memoria', 'ok');
    errors.expectClean();
  });

  test('the station workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete estações que não recebem');
    await w.getByText('Estação 3', { exact: true }).click();
    await w.getByRole('button', { name: /ligar e desligar a antena/i }).click();
    await expect(w.locator('[data-verificacao="piso"]')).toContainText('não muda');
    await w.getByRole('combobox').selectOption('cabo-aberto');
    await w.getByRole('button', { name: 'Conferir', exact: true }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
