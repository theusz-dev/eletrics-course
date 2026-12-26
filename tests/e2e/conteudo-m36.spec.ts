import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm36-da-usina-a-tomada/';
const SLUGS = [
  '01-o-caminho-da-energia',
  '02-por-que-alta-tensao',
  '03-transformadores-da-rede',
  '04-trifasico-na-rede',
  '05-a-torre-por-dentro',
  '06-corrente-continua-em-longas-distancias',
  '07-a-subestacao',
  '08-o-poste-da-rua',
  '09-o-medidor-e-a-conta-de-luz',
  '10-oficina-apagao',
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

test.describe('módulo 36: da usina à tomada', () => {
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

  test('the path shows 500 kV on the transmission line', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Siga a energia');
    await w.getByText('3. Linha de transmissão', { exact: true }).click();
    await expect(w.locator('[data-tensao]')).toHaveText('500 kV');
    await expect(w.locator('[data-corrente]')).toHaveText('346 A');
    errors.expectClean();
  });

  test('raising the line voltage cuts the loss', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Leve a energia da usina');
    await expect(w.locator('[data-situacao]')).toHaveAttribute('data-situacao', 'sobrecarga');
    await w.getByRole('combobox', { name: 'Tensão da linha' }).selectOption('500');
    await expect(w.locator('[data-situacao]')).toHaveAttribute('data-situacao', 'boa');
    await expect(w.locator('[data-perda]')).toHaveText('2,52 %');
    await w.getByRole('combobox', { name: 'Tensão da linha' }).selectOption('13.8');
    await expect(w.locator('[data-situacao]')).toHaveAttribute('data-situacao', 'impossivel');
    errors.expectClean();
  });

  test('the tap changer holds the bus at the evening peak', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Segure os 13,8 kV');
    await expect(w.locator('[data-barra]')).toHaveAttribute('data-barra', 'baixa');
    await w.getByText('Regulador automático de tensão ligado').click();
    await expect(w.locator('[data-barra]')).toHaveAttribute('data-barra', 'adequada');
    errors.expectClean();
  });

  test('the hot cable sags into the tree', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'O cabo que esquenta');
    await expect(w.locator('[data-folga]')).toHaveAttribute('data-folga', 'folga');
    await slide(w, 'Temperatura do ar', 40);
    await slide(w, 'Corrente na linha', 950);
    await slide(w, 'Altura da árvore', 12);
    await expect(w.locator('[data-folga]')).toHaveAttribute('data-folga', 'arco');
    errors.expectClean();
  });

  test('only DC links two frequencies', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Quando vale a pena');
    await expect(w.locator('[data-escolha]')).toHaveAttribute('data-escolha', 'ca');
    await w.getByText('As duas pontas têm frequências diferentes').click();
    await expect(w.locator('[data-escolha]')).toHaveAttribute('data-escolha', 'cc');
    errors.expectClean();
  });

  test('the interlock refuses a disconnector under load; the safe order releases the line', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Libere a linha');
    await w.getByRole('button', { name: /Seccionadora de linha/ }).click();
    await expect(w.locator('ol')).toContainText('Recusado pelo intertravamento');
    await w.getByRole('button', { name: /Disjuntor \(DJ\)/ }).click();
    await w.getByRole('button', { name: /Seccionadora de linha/ }).click();
    await w.getByRole('button', { name: /Seccionadora de barra/ }).click();
    await w.getByRole('button', { name: /Pedir a abertura da outra ponta/ }).click();
    await w.getByRole('button', { name: /Chave de aterramento/ }).click();
    await expect(w.locator('[data-manobra]')).toHaveAttribute('data-manobra', 'liberada');
    errors.expectClean();
  });

  test('a permanent fault locks the feeder out', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O curto no alimentador');
    await w.getByText('Uma árvore cai e fica sobre os fios').click();
    await w.getByRole('button', { name: 'Provocar a falta' }).click();
    await expect(w.locator('[data-religamento]')).toHaveAttribute('data-religamento', 'apagado');
    errors.expectClean();
  });

  test('the last house falls below 117 V on a long winter street', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'A tensão na última casa');
    await expect(w.locator('[data-ultima]')).toHaveAttribute('data-ultima', 'adequada');
    await w.getByRole('combobox', { name: 'Estação' }).selectOption('inverno');
    await slide(w, 'Casas ligadas', 60);
    await slide(w, 'Comprimento da rua', 800);
    await expect(w.locator('[data-ultima]')).toHaveAttribute('data-ultima', 'baixa');
    errors.expectClean();
  });

  test('the bill of the worked example', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Do medidor até o valor');
    await expect(w.locator('[data-consumo]')).toHaveText('200 kWh');
    await expect(w.locator('[data-total]')).toHaveText('R$ 227,69');
    errors.expectClean();
  });

  test('the outage workshop accepts the blown fuse', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete chamados');
    await w.getByText('Chamado 1', { exact: true }).click();
    await w.getByRole('button', { name: /Olhar o poste do transformador/ }).click();
    await expect(w.locator('[data-verificacao="poste"]')).toContainText('pendurado');
    await w.getByRole('combobox').selectOption('elo-fusivel');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
