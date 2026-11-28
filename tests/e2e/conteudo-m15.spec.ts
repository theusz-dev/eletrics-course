import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm15-diagnostico/';

const LESSONS = [
  '01-metodo-de-diagnostico',
  '02-testando-componentes',
  '03-defeitos-comuns',
  '04-aparelho-que-nao-liga',
];

async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  }
}

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 15: diagnóstico e manutenção', () => {
  test('the module page lists the four lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of LESSONS) {
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    }
    errors.expectClean();
  });

  for (const slug of LESSONS) {
    test(`lesson ${slug} loads its widgets without errors`, async ({ page }) => {
      test.setTimeout(120_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await hydrateAll(page);
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the fault hunt of lesson 15.1 reads the full supply across an open part', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}01-metodo-de-diagnostico/`);
    const caca = await widget(page, 'section.caca');
    await caca.getByLabel('Ponta vermelha').selectOption('TP0');
    await caca.getByLabel('Ponta preta').selectOption('TP5');
    await expect(caca.locator('.caca__leitura').first()).toContainText('12,00 V');
    errors.expectClean();
  });

  test('the parts bench of lesson 15.2 gives a verdict for a part', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}02-testando-componentes/`);
    const bancada = await widget(page, 'section.bancada');
    await bancada.locator('label.lw__choice').first().click();
    await bancada.locator('label.lw__choice', { hasText: 'Está boa' }).click();
    await bancada.getByRole('button', { name: 'Confirmar' }).click();
    await expect(bancada.locator('.bancada__veredito')).toBeVisible();
    errors.expectClean();
  });

  test('the board inspection of lesson 15.3 plays five boards', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}03-defeitos-comuns/`);
    const inspecao = await widget(page, 'section.inspecao');
    for (let round = 1; round <= 5; round++) {
      await expect(inspecao.locator('legend')).toContainText(`Placa ${round} de 5`);
      await inspecao.locator('label.lw__choice').first().click();
      await expect(inspecao.locator('.inspecao__ficha')).toBeVisible();
      await inspecao
        .getByRole('button', { name: round < 5 ? 'Próxima placa' : 'Ver o resultado' })
        .click();
    }
    await expect(inspecao.locator('.lw__value.inspecao__placar')).toContainText('de 5');
    errors.expectClean();
  });

  test('the guided case of lesson 15.4 reaches the repair on the clean path', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}04-aparelho-que-nao-liga/`);
    const roteiro = await widget(page, 'section.roteiro');
    const path = [
      /borne J1/,
      /saída do F1/,
      /Tirar o F1/,
      /positivo do C1/,
      /Dessoldar uma perna do C1/,
      /C1 novo de 470/,
    ];
    for (const [i, name] of path.entries()) {
      await roteiro.getByRole('button', { name }).click();
      await expect(roteiro.locator('.roteiro__retorno')).toContainText('Bom passo');
      await roteiro
        .getByRole('button', {
          name: i < path.length - 1 ? 'Próxima etapa' : 'Fechar o atendimento',
        })
        .click();
    }
    await expect(roteiro.locator('.roteiro__resumo')).toContainText('6 ações');
    await expect(roteiro).toContainText('Diagnóstico limpo');
    errors.expectClean();
  });
});
