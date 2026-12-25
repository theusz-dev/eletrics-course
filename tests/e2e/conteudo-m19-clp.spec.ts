import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm19-comandos-eletricos/';
const LESSONS = ['08-clp-por-dentro', '09-programar-em-ladder', '10-oficina-caixa-dagua-e-esteira'];

async function hydrate(page: Page) {
  for (const island of await page.locator('astro-island').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 20_000 });
  }
}

for (const lesson of LESSONS) {
  test(`lesson ${lesson} loads cleanly`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}${lesson}/`);
    await expect(page.locator('h1')).toBeVisible();
    await hydrate(page);
    await expectNoHorizontalOverflow(page);
    await expectAccessible(page);
    errors.expectClean();
  });
}

test('19.8: the program only sees a button at the next read', async ({ page }) => {
  await page.goto(`${MODULE}08-clp-por-dentro/`);
  await hydrate(page);
  const widget = page.locator('[data-widget="ciclo-de-varredura"]');
  const step = widget.getByRole('button', { name: 'Próximo passo' });
  await step.click();
  await widget.getByRole('button', { name: /Apertar B1/ }).click();
  for (let i = 0; i < 5; i++) await step.click();
  const terminals = widget.locator('.ciclo__col').nth(2);
  await expect(terminals.locator('li').first()).toContainText('Q0: 0');
  for (let i = 0; i < 6; i++) await step.click();
  await expect(terminals.locator('li').first()).toContainText('Q0: 1');
});

test('19.9: a seal-in built with the keyboard passes the challenge', async ({ page }) => {
  await page.goto(`${MODULE}09-programar-em-ladder/`);
  await hydrate(page);
  const lab = page.locator('[data-widget="ladder-lab"]');
  await lab.getByLabel('Desafio').selectOption('selo');
  const press = (name: string) => lab.getByRole('button', { name, exact: true }).press('Enter');
  const address = (tag: string) => lab.getByLabel('Endereço').selectOption(tag);

  await press('Adicionar contato');
  await press('+ Paralelo');
  await address('Q0');
  await press('Selecionar o bloco de fora');
  await press('+ Série depois');
  await address('I1');
  await press('+ Série depois');
  await address('I2');
  await press('+ Degrau');
  await press('Adicionar contato');
  await lab.getByLabel('Tipo').selectOption('nf');
  await address('I2');
  await lab.locator('.lad-item').nth(1).locator('.lad-cell--output').press('Enter');
  await address('Q1');

  await lab.locator('.lad-input[data-tag="I0"]').press('Space');
  await expect(lab.locator('.lad-device[data-icon="motor"]')).toHaveAttribute('data-on', 'true');
  await lab.getByRole('button', { name: 'Verificar o desafio' }).click();
  await expect(lab.locator('.lad-check [role="status"]')).toContainText('Desafio cumprido');
  await expectNoHorizontalOverflow(page);
});

test('19.10: the ready program passes and a hidden fault can be answered', async ({ page }) => {
  await page.goto(`${MODULE}10-oficina-caixa-dagua-e-esteira/`);
  await hydrate(page);
  const shop = page.locator('[data-widget="oficina-clp"]');
  await shop.getByRole('button', { name: 'Carregar o programa pronto' }).click();
  await shop.getByRole('button', { name: 'Verificar o programa' }).click();
  await expect(shop.getByText('O programa passou em todos os testes.')).toBeVisible();
  await shop.getByLabel('Defeito na máquina').selectOption('sorteado');
  await shop.getByLabel('Seu diagnóstico').selectOption('bobina');
  await shop.getByRole('button', { name: 'Conferir o diagnóstico' }).click();
  await expect(shop.getByText(/Isso mesmo|Não é esse/)).toBeVisible();
});
