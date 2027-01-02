import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm45-carreira-em-embarcados/';
const SLUGS = [
  '01-o-mercado-de-embarcados',
  '02-depuracao-com-swd',
  '03-testes-unitarios',
  '04-git-revisao-e-ci',
  '05-do-prototipo-ao-produto',
  '06-portfolio',
  '07-entrevistas-tecnicas',
  '08-oficina-projeto-final',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 45: prática profissional e carreira', () => {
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

  test('the skills map counts what the student knows', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Mapa de habilidades');
    await expect(w.locator('[data-cobertura]')).toHaveText('0 de 7');
    await w.getByRole('checkbox', { name: /C para microcontroladores/ }).check();
    await expect(w.locator('[data-cobertura]')).toHaveText('1 de 7');
    errors.expectClean();
  });

  test('the watchpoint catches the strcpy that corrupts the pointer', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Caçar um HardFault');
    await w.getByRole('button', { name: 'continue' }).click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'hardfault');
    await w.getByRole('button', { name: 'registradores de falha' }).click();
    await expect(w.locator('[data-gdb]')).toContainText('BFARVALID');
    await w.getByRole('button', { name: 'monitor reset halt' }).click();
    await w.getByRole('button', { name: 'watch canal.saida' }).click();
    await w.getByRole('button', { name: 'continue' }).click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'watch');
    await expect(w.locator('[data-gdb]')).toContainText('New value = (uint8_t *) 0x414e5245');
    await w.locator('label.lw__choice', { hasText: 'não cabe em nome[8]' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });

  test('the happy-path suite misses the PWM bug until the edge test is added', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'A suíte que pega os sete defeitos');
    await expect(w.locator('[data-pegos]')).toHaveAttribute('data-pegos', '0');
    await w
      .getByRole('combobox', { name: 'Versão do parser' })
      .selectOption({ label: 'Placa 6 da oficina 37.11' });
    await w.getByRole('button', { name: 'make test' }).click();
    await expect(w.locator('[data-falhas]')).toHaveAttribute('data-falhas', '0');
    await w.getByRole('checkbox', { name: /test_pwm_300_recusado/ }).check();
    await w.getByRole('button', { name: 'make test' }).click();
    await expect(w.locator('[data-falhas]')).toHaveAttribute('data-falhas', '1');
    await expect(w.locator('[data-saida]')).toContainText("Was 'OK'");
    errors.expectClean();
  });

  test('the review finds the printf in the ISR', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Revise o pull request');
    await w.getByRole('button', { name: /printf\("adc/ }).click();
    await w.getByRole('button', { name: 'Enviar a revisão' }).click();
    await expect(w.locator('[data-achados]')).toHaveAttribute('data-achados', '1');
    errors.expectClean();
  });

  test('a programming jig cuts the production time', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Um sensor Wi-Fi a caminho da loja');
    await expect(w.locator('[data-horas]')).toHaveText('500 h');
    await w.getByRole('combobox', { name: 'Gravação na fábrica' }).selectOption('jiga');
    await expect(w.locator('[data-horas]')).toHaveText('56 h');
    errors.expectClean();
  });

  test('the rubric is ready only with every mandatory criterion at level 2', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Autoavaliação do projeto final');
    await expect(w.locator('[data-pronto]')).toHaveAttribute('data-pronto', 'nao');
    for (const label of await w.locator('label.lw__choice', { hasText: /^2\. / }).all())
      await label.click();
    await expect(w.locator('[data-pronto]')).toHaveAttribute('data-pronto', 'sim');
    errors.expectClean();
  });
});
