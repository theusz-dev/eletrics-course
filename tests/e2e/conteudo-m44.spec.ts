import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm44-python-para-embarcados/';
const SLUGS = [
  '01-python-para-quem-faz-firmware',
  '02-serial',
  '03-bytes-e-protocolos',
  '04-pytest',
  '05-hardware-no-laco',
  '06-scripts-no-build',
  '07-ferramentas-de-producao',
  '08-oficina-bancada-de-teste',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 44: Python para testes e automação', () => {
  test('the module page lists its eight lessons', async ({ page }) => {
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

  test('a short timeout desynchronizes the script; the robust one fixes it', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O script que conversa com a placa');
    await w.getByRole('combobox', { name: 'timeout do Serial()' }).selectOption('100');
    await w.getByRole('combobox', { name: 'A placa' }).selectOption('lenta');
    await expect(w.locator('[data-resultado]')).toHaveAttribute(
      'data-resultado',
      'dessincronizado',
    );
    await w.getByRole('checkbox', { name: /versão robusta/ }).check();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'certo');
    errors.expectClean();
  });

  test('checking the CRC removes the corrupted point', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Quadros do sensor da câmara fria');
    await expect(w.locator('[data-grafico]')).toHaveAttribute('data-grafico', 'com-lixo');
    await w.getByRole('checkbox', { name: /Conferir o CRC/ }).check();
    await expect(w.locator('[data-grafico]')).toHaveAttribute('data-grafico', 'ok');
    await w.locator('label.lw__choice', { hasText: 'temperatura sem sinal' }).click();
    await expect(w.locator('[data-grafico]')).toHaveAttribute('data-grafico', 'absurdo');
    errors.expectClean();
  });

  test('pytest catches the regression in 1.3.0', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'A bateria que pega a regressão');
    await w.locator('label.lw__choice', { hasText: '1.3.0' }).click();
    await w.getByRole('button', { name: 'Rodar pytest -v' }).click();
    await expect(w.locator('[data-falhas]')).toHaveAttribute('data-falhas', '1');
    await expect(w.locator('[data-saida]').first()).toContainText('test_pwm_aceita[100] FAILED');
    await w.locator('label.lw__choice', { hasText: 'PWM_MAX' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });

  test('the bench aborts on a short and switches the supply off', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'A bancada que testa sozinha');
    await w.getByRole('button', { name: 'Placa 3' }).click();
    await w.getByRole('button', { name: /Rodar o teste da placa 3/ }).click();
    await expect(w.locator('[data-aprovada]')).toHaveAttribute('data-aprovada', 'nao');
    await expect(w.locator('[data-saida]').first()).toContainText('fonte << OUTP OFF');
    errors.expectClean();
  });

  test('the build refuses a firmware that does not fit', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O firmware que não cabe');
    await expect(w.locator('[data-codigo]')).toHaveAttribute('data-codigo', '0');
    await w.getByRole('checkbox', { name: /Tela/ }).check();
    await w.getByRole('checkbox', { name: /printf com float/ }).check();
    await expect(w.locator('[data-codigo]')).toHaveAttribute('data-codigo', '1');
    errors.expectClean();
  });

  test('two stations with local counters repeat serial numbers', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Gravar e testar um lote');
    await w.getByRole('combobox', { name: 'Estações de gravação' }).selectOption('2');
    await w.getByRole('button', { name: 'Produzir o lote inteiro' }).click();
    await expect(w.locator('[data-duplicados]')).toHaveText('6');
    await w.getByRole('combobox', { name: 'Contador do número de série' }).selectOption('central');
    await w.getByRole('button', { name: 'Produzir o lote inteiro' }).click();
    await expect(w.locator('[data-duplicados]')).toHaveText('0');
    errors.expectClean();
  });

  test('the first workshop board does not sleep', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Bancada do registrador de dados');
    await w.getByRole('button', { name: /Rodar pytest na placa 1/ }).click();
    await w.locator('label.lw__choice', { hasText: 'não entra em sono' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
