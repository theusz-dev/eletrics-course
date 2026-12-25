import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm35-fabricacao-de-chips/';
const SLUGS = [
  '01-do-transistor-ao-chip',
  '02-o-transistor-do-chip',
  '03-da-areia-ao-wafer',
  '04-fotolitografia',
  '05-dopar-depositar-e-gravar',
  '06-passo-a-passo-de-um-cmos',
  '07-os-fios-do-chip',
  '08-finfet-e-lei-de-moore',
  '09-teste-rendimento-e-encapsulamento',
  '10-oficina-portas-cmos',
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

test.describe('módulo 35: como se faz um chip', () => {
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

  test('the purity slider reaches electronic grade at nine nines', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Quantos noves o silício precisa');
    await expect(w.locator('div[role="status"]')).toHaveAttribute('data-veredito', 'solar');
    await slide(w, 'Pureza', 9);
    await expect(w.locator('div[role="status"]')).toHaveAttribute('data-veredito', 'ok');
    errors.expectClean();
  });

  test('lithography needs EUV for 20 nm lines', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Até onde a luz consegue desenhar');
    await expect(w.locator('[data-litografia]')).toHaveAttribute('data-litografia', 'limite');
    await slide(w, 'Meia distância entre linhas', Math.log10(20));
    await expect(w.locator('[data-litografia]')).toHaveAttribute('data-litografia', 'impossivel');
    await w.getByRole('combobox', { name: 'Luz' }).selectOption('euv');
    await expect(w.locator('[data-litografia]')).toHaveAttribute('data-litografia', 'ok');
    errors.expectClean();
  });

  test('the CMOS flow ends with seven masks', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Construa um inversor');
    const next = w.getByRole('button', { name: 'Próxima etapa' });
    for (let i = 0; i < 9; i++) await next.click();
    await expect(w.locator('[data-mascaras]')).toHaveText('7');
    await expect(next).toBeDisabled();
    errors.expectClean();
  });

  test('the wafer map loses chips as the die grows', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Quantos chips bons saem');
    await expect(w.locator('[data-total]')).toHaveText('616');
    await slide(w, 'Lado do chip', 24);
    await expect(w.locator('[data-total]')).toHaveText('96');
    errors.expectClean();
  });

  test('the gate builder accepts a NAND', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Monte a porta com quatro transistores');
    await w.getByText('Em paralelo', { exact: true }).first().click();
    await expect(w.locator('div[role="status"]')).toHaveAttribute('data-porta', 'NAND');
    await expect(w.locator('div[role="status"]')).toContainText('porta NAND');
    errors.expectClean();
  });
});
