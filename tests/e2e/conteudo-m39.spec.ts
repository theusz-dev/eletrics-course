import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm39-hardware-para-firmware/';
const SLUGS = [
  '01-ler-o-esquema',
  '02-alimentacao-do-microcontrolador',
  '03-clock-reset-e-boot',
  '04-entradas-e-saidas-no-mundo-real',
  '05-osciloscopio-para-firmware',
  '06-medir-consumo',
  '07-bring-up-de-uma-placa-nova',
  '08-ruido-que-parece-bug',
  '09-oficina-bring-up',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 39: hardware para quem escreve firmware', () => {
  test('the module page lists its nine lessons', async ({ page }) => {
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

  test('the schematic answers where the LED is', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'O esquema e a placa');
    await w.getByRole('button', { name: 'Clock', exact: true }).click();
    await expect(w.locator('[data-missao]')).toHaveAttribute('data-missao', 'errado');
    await w.getByRole('button', { name: 'Periféricos', exact: true }).click();
    await expect(w.locator('[data-missao]')).toHaveAttribute('data-missao', 'certo');
    await expect(w.locator('[data-selecionado]')).toHaveAttribute(
      'data-selecionado',
      'perifericos',
    );
    errors.expectClean();
  });

  test('a bigger capacitor stops the brown-out', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O Wi-Fi transmite');
    await expect(w.locator('[data-reset]')).toHaveAttribute('data-reset', 'sim');
    await w.locator('label.lw__choice', { hasText: '100 µF' }).click();
    await expect(w.locator('[data-reset]')).toHaveAttribute('data-reset', 'nao');
    errors.expectClean();
  });

  test('GPIO12 pulled up breaks the ESP32 boot', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'A placa que não inicia');
    const en = w.getByRole('button', { name: 'Apertar EN (reset)' });
    await en.click();
    await expect(w.locator('[data-modo]')).toHaveAttribute('data-modo', 'erro-flash');
    await w.getByRole('combobox', { name: 'GPIO12' }).selectOption('solto');
    await en.click();
    await expect(w.locator('[data-modo]')).toHaveAttribute('data-modo', 'normal');
    await expect(w.locator('[data-log]')).toContainText('boot:0x13');
    errors.expectClean();
  });

  test('a relay needs a transistor', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Um pino no limite');
    await w.getByRole('combobox', { name: 'Carga' }).selectOption('rele');
    await expect(w.locator('[data-funciona]')).toHaveAttribute('data-funciona', 'nao');
    await w.getByRole('combobox', { name: 'Como ligar' }).selectOption('npn');
    await w.getByRole('checkbox', { name: /Diodo de roda livre/ }).check();
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'ok');
    errors.expectClean();
  });

  test('the interrupt latency at 16 MHz is 1,13 µs', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Medir uma interrupção com um pino');
    await expect(w.locator('[data-latencia]')).toHaveText('1,13 µs');
    await w.getByRole('combobox', { name: 'Clock do processador' }).selectOption('64');
    await expect(w.locator('[data-latencia]')).toHaveText('0,28 µs');
    errors.expectClean();
  });

  test('fixing the leaks makes the battery last years', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'A bateria que devia durar anos');
    await expect(w.locator('[data-duracao]')).toHaveText('6 dias');
    for (const name of [/LED/, /regulador/, /divisor/, /sensor dormir/])
      await w.getByRole('checkbox', { name }).check();
    await expect(w.locator('[data-duracao]')).toHaveText('4,2 anos');
    errors.expectClean();
  });

  test('the current limit saves board 2', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Bring-up de uma placa nova');
    await w.getByRole('combobox', { name: 'Placa do lote' }).selectOption('placa-2');
    await w.getByRole('button', { name: /Executar: Inspeção/ }).click();
    await w.getByRole('button', { name: /Executar: Resistência/ }).click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'falhou');
    await w.getByRole('button', { name: 'Seguir mesmo assim' }).click();
    await w.getByRole('button', { name: /Executar: Energizar/ }).click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'falhou');
    await w.getByRole('button', { name: 'Corrigir e repetir o passo' }).click();
    await w.getByRole('button', { name: /Executar: Energizar/ }).click();
    await expect(w.locator('[data-passo="energizar"]')).toHaveAttribute('data-estado', 'ok');
    errors.expectClean();
  });

  test('the floating button is diagnosed and fixed', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Três bugs que não estão no código');
    await w.locator('label.lw__choice', { hasText: 'Entrada flutuante' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    await w.getByRole('checkbox', { name: /Aplicar o conserto/ }).check();
    await expect(w.locator('[data-descricao]')).toContainText('Linha reta em 3,3 V');
    errors.expectClean();
  });

  test('board 2 of the workshop has VDDA open', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Seis placas na bancada');
    await w
      .getByRole('combobox', { name: 'Placa', exact: true })
      .selectOption({ label: 'Placa 2' });
    await w.getByRole('combobox', { name: 'Ponto de teste' }).selectOption('vdda');
    await expect(w.locator('[data-leitura]')).toContainText('Aberto');
    await w.locator('label.lw__choice', { hasText: 'VDDA sem ligação' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
