import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm48-cpp-para-embarcados/';
const SLUGS = [
  '01-cpp-no-microcontrolador',
  '02-classes-e-raii',
  '03-templates-e-constexpr',
  '04-registradores-com-tipos',
  '05-sem-heap-e-sem-excecoes',
  '06-polimorfismo-estatico',
  '07-cpp-moderno-na-pratica',
  '08-oficina-driver-em-cpp',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 48: C++ moderno para embarcados', () => {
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

  test('a class costs the same as C, exceptions do not', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'O mesmo firmware em C e em C++');
    await expect(w.locator('[data-flash]')).toHaveAttribute('data-flash', '1056');
    await w.getByRole('button', { name: '+ exceções (throw)' }).click();
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'caro');
    await expect(w.locator('[data-flash]')).toHaveAttribute('data-flash', '13021');
    errors.expectClean();
  });

  test('the C critical section forgets the interrupts on the new return', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'A trava que não dá para esquecer');
    await w.getByRole('combobox', { name: 'Caminho' }).selectOption('invalido');
    await w.getByRole('button', { name: 'Executar fila_colocar()' }).click();
    await expect(w.locator('[data-irq]')).toHaveAttribute('data-irq', 'desligadas');
    await w.getByRole('combobox', { name: 'Versão' }).selectOption('raii');
    await w.getByRole('button', { name: 'Executar fila_colocar()' }).click();
    await expect(w.locator('[data-irq]')).toHaveAttribute('data-irq', 'ligadas');
    errors.expectClean();
  });

  test('a 64-point table at 64 kS/s gives 1 kHz', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Tabela de seno feita pelo compilador');
    await expect(w.locator('[data-frequencia]')).toHaveText('1.000 Hz');
    await w.getByRole('combobox', { name: 'Resolução do DAC' }).selectOption('8');
    await expect(w.locator('[data-bytes]')).toHaveAttribute('data-bytes', '64');
    errors.expectClean();
  });

  test('the typed layer refuses pin 16', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Erros pegos antes de gravar');
    await w.getByRole('button', { name: 'Compilar em C e gravar' }).click();
    await expect(w.locator('[data-compilou]')).toHaveAttribute('data-compilou', 'sim');
    await w.getByRole('button', { name: 'Compilar em C++' }).click();
    await expect(w.locator('[data-erro]')).toContainText('static assertion failed');
    errors.expectClean();
  });

  test('optional loses the reason of a NACK', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Comparador de estratégias de erro');
    await w.getByRole('button', { name: 'std::optional (C++17)' }).click();
    await expect(w.locator('[data-motivo]')).toHaveAttribute('data-motivo', 'nao');
    await w.getByRole('button', { name: 'std::expected (C++23)' }).click();
    await expect(w.locator('[data-motivo]')).toHaveAttribute('data-motivo', 'sim');
    errors.expectClean();
  });

  test('the negative-temperature test catches the uint16_t bug', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Driver trocado por um dublê de teste');
    const rodar = w.getByRole('button', { name: 'Rodar os testes no computador' });
    await rodar.click();
    await expect(w.locator('[data-testes]')).toHaveAttribute('data-testes', '3/3');
    await w.getByRole('checkbox', { name: /Plantar o defeito/ }).check();
    await rodar.click();
    await expect(w.locator('[data-testes]')).toHaveAttribute('data-testes', '2/3');
    await expect(w.locator('[data-testes]')).toContainText('246,00 °C');
    errors.expectClean();
  });

  test('span shows the wrong length mistake', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Trechos em C reescritos em C++ moderno');
    await w.getByRole('button', { name: 'Passar o tamanho errado' }).click();
    await expect(w.locator('[data-tentou]')).toHaveAttribute('data-tentou', 'span');
    errors.expectClean();
  });

  test('the workshop driver fits the C budget with the right choices', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Medição de tamanho do driver em C++');
    const v = w.locator('[data-veredito]');
    await expect(v).toHaveAttribute('data-veredito', 'acima');
    await w.getByRole('combobox', { name: 'Erros' }).selectOption('expected');
    await w.getByRole('combobox', { name: 'Histórico das leituras' }).selectOption('array');
    await expect(v).toHaveAttribute('data-veredito', 'acima');
    await w.getByRole('combobox', { name: 'Barramento' }).selectOption('template');
    await expect(v).toHaveAttribute('data-veredito', 'dentro');
    errors.expectClean();
  });
});
