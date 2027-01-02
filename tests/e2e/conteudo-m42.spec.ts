import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm42-rtos/';
const SLUGS = [
  '01-superloop-ou-rtos',
  '02-tarefas-e-escalonador',
  '03-tempo-real-de-verdade',
  '04-filas',
  '05-semaforos-e-mutex',
  '06-interrupcoes-no-rtos',
  '07-memoria-e-pilhas',
  '08-deadlock-e-corridas',
  '09-oficina-registrador-de-dados',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 42: sistemas operacionais de tempo real', () => {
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

  test('the superloop makes the button wait a whole loop', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Quanto o botão espera');
    await expect(w.locator('[data-espera]')).toHaveAttribute('data-espera', '66');
    await w.getByRole('button', { name: 'Tarefas de um RTOS' }).click();
    await expect(w.locator('[data-espera]')).toHaveAttribute('data-espera', '1');
    errors.expectClean();
  });

  test('swapping priorities makes the control task miss deadlines', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O escalonador ao vivo');
    await expect(w.locator('[data-perdidos]')).toHaveAttribute('data-perdidos', '0');
    await w.getByRole('combobox', { name: 'Prioridade de Controle' }).selectOption('1');
    await w.getByRole('combobox', { name: 'Prioridade de Display' }).selectOption('3');
    await expect(w.locator('[data-perdidos]')).toHaveAttribute('data-perdidos', '2');
    errors.expectClean();
  });

  test('rate monotonic keeps the deadlines at 75 % utilization', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Prazos, utilização e taxa monotônica');
    await expect(w.locator('[data-utilizacao]')).toHaveAttribute('data-utilizacao', '75');
    await expect(w.locator('[data-perdidos]').first()).toHaveAttribute('data-perdidos', '0');
    await w.getByRole('checkbox', { name: /taxa monotônica/ }).uncheck();
    await expect(w.locator('[data-perdidos]').first()).toHaveAttribute('data-perdidos', '3');
    errors.expectClean();
  });

  test('a bigger queue stops the drops', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Uma fila entre o sensor e a gravação');
    await expect(w.locator('[data-descartes]')).toHaveAttribute('data-descartes', '2');
    await w.getByRole('combobox', { name: 'Tamanho da fila' }).selectOption('4');
    await expect(w.locator('[data-descartes]')).toHaveAttribute('data-descartes', '0');
    errors.expectClean();
  });

  test('priority inheritance cuts the response from 16 to 4 ms', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Inversão de prioridade');
    await expect(w.locator('[data-resposta]')).toHaveAttribute('data-resposta', '16');
    await w.getByRole('checkbox').check();
    await expect(w.locator('[data-resposta]')).toHaveAttribute('data-resposta', '4');
    errors.expectClean();
  });

  test('a low-priority handler delays the interrupt work', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'A interrupção acorda a tarefa certa');
    await expect(w.locator('[data-atraso]')).toHaveAttribute('data-atraso', '0');
    await w.getByRole('combobox', { name: 'Prioridade do tratador' }).selectOption('1');
    await expect(w.locator('[data-atraso]')).toHaveAttribute('data-atraso', '7');
    errors.expectClean();
  });

  test('printf overflows the stacks of two tasks', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Quanto de pilha cada tarefa precisa');
    await expect(w.locator('[data-estouros]')).toHaveAttribute('data-estouros', '0');
    await w.getByRole('checkbox', { name: /printf/ }).check();
    await expect(w.locator('[data-estouros]')).toHaveAttribute('data-estouros', '2');
    await expect(w.locator('[data-tarefa="tela"]')).toHaveAttribute('data-estouro', 'nao');
    errors.expectClean();
  });

  test('a fixed lock order ends the deadlock and a mutex fixes the counter', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Três firmwares com defeito');
    await expect(w.locator('[data-travadas]')).toHaveAttribute('data-travadas', '2');
    await w.getByRole('checkbox', { name: /Correção/ }).check();
    await expect(w.locator('[data-travadas]')).toHaveAttribute('data-travadas', '0');
    await w.getByRole('button', { name: /Firmware 3/ }).click();
    await w.getByRole('checkbox', { name: /Correção/ }).uncheck();
    await expect(w.locator('[data-contador]')).toHaveAttribute('data-contador', '13');
    await w.getByRole('checkbox', { name: /Correção/ }).check();
    await expect(w.locator('[data-contador]')).toHaveAttribute('data-contador', '26');
    errors.expectClean();
  });

  test('diagnosing the deadlocked board counts as solved', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Um registrador de dados em cinco tarefas');
    await expect(w.locator('[data-gravadas]')).toHaveAttribute('data-gravadas', '12');
    await w.getByRole('combobox', { name: 'Placa' }).selectOption({ label: 'Placa 5' });
    await expect(w.locator('[data-gravadas]')).toHaveAttribute('data-gravadas', '4');
    await w.locator('label.lw__choice', { hasText: 'Um deadlock' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    await expect(w.locator('[data-resolvidas]')).toHaveAttribute('data-resolvidas', '1');
    errors.expectClean();
  });
});
