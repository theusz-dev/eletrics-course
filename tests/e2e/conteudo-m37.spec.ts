import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm37-c-para-embarcados/';
const SLUGS = [
  '01-do-codigo-ao-chip',
  '02-tipos-de-tamanho-fixo',
  '03-bits-e-mascaras',
  '04-ponteiros',
  '05-onde-cada-variavel-mora',
  '06-volatile-const-e-static',
  '07-structs-unions-e-alinhamento',
  '08-arrays-strings-e-buffer-circular',
  '09-ponteiros-para-funcao',
  '10-comportamento-indefinido',
  '11-oficina-parser-de-comandos',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 37: linguagem C para embarcados', () => {
  test('the module page lists its eleven lessons', async ({ page }) => {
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

  test('200 + 100 overflows a uint8_t to 44', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Calculadora de bits');
    await expect(w.locator('[data-guardado]')).toHaveText('44');
    await expect(w.locator('[data-estouro]')).toHaveAttribute('data-estouro', 'sim');
    await w.getByRole('combobox', { name: 'Tipo da variável' }).selectOption('uint16_t');
    await expect(w.locator('[data-guardado]')).toHaveText('300');
    errors.expectClean();
  });

  test('the LED lights only after the pin is an output', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Mexa num registrador');
    await w.getByRole('button', { name: 'Executar a linha de C' }).click();
    await expect(w.locator('[data-codigo]')).toHaveText('GPIOA->ODR |= (1u << 5);');
    await expect(w.locator('[data-led]')).toHaveAttribute('data-led', 'apagado');
    await w.getByRole('button', { name: 'MODER: modo dos pinos' }).click();
    await w.getByRole('button', { name: 'Executar a linha de C' }).click();
    await expect(w.locator('[data-led]')).toHaveAttribute('data-led', 'aceso');
    errors.expectClean();
  });

  test('a pointer past the end corrupts itself', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Um ponteiro andando');
    const next = w.getByRole('button', { name: 'p++;' });
    for (let i = 0; i < 4; i++) await next.click();
    await expect(w.locator('[data-onde]')).toHaveAttribute('data-onde', 'fora-do-vetor');
    await w.getByRole('button', { name: '(*p)++;' }).click();
    await expect(w.locator('[data-p]')).toHaveText('0x20000109');
    errors.expectClean();
  });

  test('the loop hangs at -O2 without volatile', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O laço que nunca vê');
    const fire = w.getByRole('button', { name: /Chega um byte/ });
    await fire.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'travado');
    await w.getByRole('checkbox', { name: /volatile/ }).check();
    await fire.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'saiu');
    errors.expectClean();
  });

  test('the parser board 6 accepts PWM 300 as 44 %', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[10]!, 'Sete parsers com defeito');
    await w.getByRole('combobox', { name: 'Placa' }).selectOption({ label: 'Placa 6' });
    const input = w.getByRole('textbox', { name: 'Linha para enviar pela serial' });
    await input.fill('PWM 1 300');
    await input.press('Enter');
    await input.fill('STATUS');
    await input.press('Enter');
    await expect(w.locator('[data-terminal]')).toContainText('C1=DES:44%');
    await w.locator('label.lw__choice', { hasText: 'uint8_t antes de conferir' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
