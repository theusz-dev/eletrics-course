import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm46-assembly-arm/';
const SLUGS = [
  '01-como-um-processador-executa',
  '02-instrucoes-thumb-2',
  '03-ler-o-assembly-do-compilador',
  '04-chamadas-e-a-pilha',
  '05-interrupcoes-no-processador',
  '06-memoria-cache-e-barreiras',
  '07-contar-ciclos-e-otimizar',
  '08-assembly-a-mao',
  '09-oficina-filtro-digital',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 46: Assembly ARM e arquitetura', () => {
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

  test('two taken branches flush four instructions', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Uma instrução de cada vez, três ao mesmo tempo');
    await expect(w.locator('[data-ciclos]')).toHaveAttribute('data-ciclos', '18');
    await expect(w.locator('[data-descartadas]')).toHaveAttribute('data-descartadas', '4');
    errors.expectClean();
  });

  test('the live CPU runs the examples to the right results', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Um processador para experimentar');
    await w.getByRole('button', { name: 'Executar até o fim' }).click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'fim');
    await expect(w.locator('[data-reg="r2"]')).toHaveAttribute('data-valor', '300');
    await w.getByRole('combobox', { name: 'Exemplo' }).selectOption('2');
    await w.getByRole('button', { name: 'Executar até o fim' }).click();
    await expect(w.locator('[data-reg="r2"]')).toHaveAttribute('data-valor', '14');
    errors.expectClean();
  });

  test('-O2 turns the loop body into two instructions', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'O C e o assembly lado a lado');
    await w.getByRole('combobox', { name: 'Linha do C' }).selectOption('4');
    await expect(w.locator('[data-da-linha]')).toHaveAttribute('data-da-linha', '8');
    await w.getByRole('button', { name: '-O2' }).click();
    await expect(w.locator('[data-da-linha]')).toHaveAttribute('data-da-linha', '2');
    await expect(w.locator('[data-total]')).toHaveAttribute('data-total', '11');
    errors.expectClean();
  });

  test('the stack unwinds back to empty with r0 = 26', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'A pilha crescendo a cada chamada');
    const next = w.getByRole('button', { name: 'Executar uma instrução' });
    for (let i = 0; i < 5; i++) await next.click();
    await expect(w.locator('[data-profundidade]')).toHaveAttribute('data-profundidade', '6');
    while (await next.isEnabled()) await next.click();
    await expect(w.locator('[data-r0]')).toHaveAttribute('data-r0', '26');
    await expect(w.locator('[data-profundidade]')).toHaveAttribute('data-profundidade', '0');
    errors.expectClean();
  });

  test('tail-chaining and the PSP change the exception', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Uma interrupção em câmera lenta');
    await expect(w.locator('[data-custo]')).toHaveAttribute('data-custo', '22');
    await w.getByRole('button', { name: 'Dentro de uma tarefa do RTOS' }).click();
    await expect(w.locator('[data-exc-return]')).toHaveAttribute('data-exc-return', '0xFFFFFFFD');
    await expect(w.locator('[data-pilha]')).toHaveAttribute('data-pilha', 'PSP');
    await w.getByRole('button', { name: 'Duas em seguida' }).click();
    await expect(w.locator('[data-custo]')).toHaveAttribute('data-custo', '28');
    errors.expectClean();
  });

  test('cleaning fixes sending, invalidating fixes receiving', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O DMA lendo um dado velho');
    const ok = w.locator('[data-correto]');
    await expect(ok).toHaveAttribute('data-correto', 'nao');
    await w.getByRole('checkbox', { name: /Limpar a cache/ }).check();
    await expect(ok).toHaveAttribute('data-correto', 'sim');
    await w.getByRole('button', { name: 'Receber pela UART com DMA' }).click();
    await expect(ok).toHaveAttribute('data-correto', 'nao');
    await w.getByRole('checkbox', { name: /Invalidar a cache/ }).check();
    await expect(ok).toHaveAttribute('data-correto', 'sim');
    errors.expectClean();
  });

  test('SIMD filters 32 taps in 76 cycles', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O mesmo filtro em quatro versões');
    await expect(w.locator('[data-versao="o0"]')).toHaveAttribute('data-ciclos', '478');
    await expect(w.locator('[data-versao="simd"]')).toHaveAttribute('data-ciclos', '76');
    errors.expectClean();
  });

  test('the reset code reaches main with .data copied and .bss zeroed', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Do reset ao main, em assembly');
    await w.getByRole('button', { name: 'Executar até o main' }).click();
    await expect(w.locator('[data-no-main]')).toHaveAttribute('data-no-main', 'sim');
    await expect(w.locator('[data-endereco="0x20000000"]')).toHaveAttribute('data-valor', '100');
    await expect(w.locator('[data-endereco="0x20000010"]')).toHaveAttribute('data-valor', '0');
    errors.expectClean();
  });

  test('a 32-bit accumulator breaks only the gain-4 filter', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Bancada de ciclos e equivalência');
    const eq = w.locator('[data-equivalente]');
    await expect(eq).toHaveAttribute('data-equivalente', 'sim');
    await w.getByRole('checkbox', { name: /Acumular em 32 bits/ }).check();
    await expect(eq).toHaveAttribute('data-equivalente', 'sim');
    await w.getByRole('combobox', { name: 'Filtro' }).selectOption('reforco');
    await expect(eq).toHaveAttribute('data-equivalente', 'nao');
    errors.expectClean();
  });
});
