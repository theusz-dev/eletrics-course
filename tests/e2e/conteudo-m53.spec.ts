import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm53-sistemas-criticos/';
const SLUGS = [
  '01-quando-o-erro-machuca',
  '02-normas-de-seguranca-funcional',
  '03-misra-c',
  '04-analise-estatica-e-cobertura',
  '05-requisitos-e-rastreabilidade',
  '06-estado-seguro',
  '07-fmea-e-arvore-de-falhas',
  '08-oficina-aquecedor-critico',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 53: sistemas críticos', () => {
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

  test('closing one barrier stops the accident', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Seis barreiras furadas');
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'acidente');
    await w.locator('[data-barreira="hardware"] input').check();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'evitado');
    errors.expectClean();
  });

  test('S3, E4 and C3 give ASIL D', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Classifique o risco');
    await w.getByRole('combobox', { name: 'Severidade' }).selectOption('3');
    await w.getByRole('combobox', { name: 'Exposição' }).selectOption('4');
    await w.getByRole('combobox', { name: 'Controlabilidade' }).selectOption('3');
    await expect(w.locator('[data-asil]')).toHaveText('ASIL D');
    errors.expectClean();
  });

  test('marking the six MISRA lines finds them all', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Seis violações');
    for (const n of [4, 10, 12, 15, 17, 19]) await w.locator(`button[data-line="${n}"]`).click();
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('[data-achadas]')).toHaveAttribute('data-achadas', '6');
    errors.expectClean();
  });

  test('only the MC/DC set catches the missing !', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'não é 100 % testado');
    await expect(w.locator('[data-cobertura="instrucoes"]')).toHaveText('100 %');
    await expect(w.locator('[data-defeito]')).toHaveAttribute('data-defeito', 'escondido');
    await w.getByRole('button', { name: 'MC/DC mínimo' }).click();
    await expect(w.locator('[data-cobertura="mcdc"]')).toHaveText('100 %');
    await expect(w.locator('[data-defeito]')).toHaveAttribute('data-defeito', 'encontrado');
    errors.expectClean();
  });

  test('the traceability gaps can be diagnosed', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'tem lacunas');
    const answers: Record<string, string> = {
      'REQ-01': 'ok',
      'REQ-02': 'sem-teste',
      'REQ-03': 'vago',
      'REQ-04': 'sem-codigo',
      'REQ-05': 'ok',
      '(nenhum)': 'orfao',
    };
    for (const [id, v] of Object.entries(answers))
      await w.getByRole('combobox', { name: `Diagnóstico de ${id}` }).selectOption(v);
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('[data-acertos]')).toHaveAttribute('data-acertos', '6');
    errors.expectClean();
  });

  test('a second sensor turns overheating into the safe state', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O sensor mente');
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'superaquecido');
    await w.getByRole('combobox', { name: 'Sensores' }).selectOption('dois');
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'seguro');
    errors.expectClean();
  });

  test('a shared relay makes overheating a hundred times likelier', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'FMEA e árvore de falhas');
    await w.getByRole('button', { name: 'Árvore de falhas' }).click();
    await expect(w.locator('[data-topo]')).toHaveText('1 em 590.000 por ano');
    await w.getByRole('checkbox', { name: /mesmo relé/ }).check();
    await expect(w.locator('[data-topo]')).toHaveText('1 em 5.000 por ano');
    errors.expectClean();
  });

  test('every mechanism ends every fault in the safe state', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Oito falhas contra');
    for (const box of await w.getByRole('checkbox').all()) await box.check();
    await w.getByRole('combobox', { name: 'Watchdog' }).selectOption('janela');
    await w.getByRole('button', { name: 'Injetar as oito falhas' }).click();
    await expect(w.locator('[data-seguros]')).toHaveAttribute('data-seguros', '8');
    errors.expectClean();
  });
});
