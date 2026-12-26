import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm30-redes-e-fibra-optica/';
const SLUGS = [
  '01-como-a-internet-chega',
  '02-bits-no-par-trancado',
  '03-cabo-de-rede-e-crimpagem',
  '04-poe',
  '05-switch-roteador-e-enderecos',
  '06-wi-fi-na-pratica',
  '07-luz-dentro-do-vidro',
  '08-gpon-e-orcamento-de-potencia',
  '09-conectores-emendas-e-ferramentas',
  '10-oficina-internet-que-cai',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 30: redes e fibra óptica', () => {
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

  test('the path widget shows where electricity becomes light', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Siga uma mensagem');
    await w.getByRole('button', { name: /^4\. ONU/ }).click();
    await expect(w.locator('[data-trecho="onu"] [data-sinal-texto]')).toHaveText(
      'Pulsos de luz infravermelha',
    );
    errors.expectClean();
  });

  test('the crimping bench catches the split pair and fixes it in T568B', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Crimpe e teste o cabo');
    await w.getByRole('button', { name: 'Testar o cabo' }).click();
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'par-separado');
    for (const end of await w.getByRole('button', { name: 'T568B' }).all()) await end.click();
    await w.getByRole('button', { name: 'Testar o cabo' }).click();
    await expect(w.locator('[data-velocidade]')).toHaveText('1 Gb/s');
    await w.getByLabel('Defeito no meio do cabo').selectOption('marrom');
    await w.getByRole('button', { name: 'Testar o cabo' }).click();
    await expect(w.locator('[data-velocidade]')).toHaveText('100 Mb/s');
    errors.expectClean();
  });

  test('a standard PoE switch does not power a laptop', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Quem pergunta antes de ligar');
    await w.getByText('Notebook (sem PoE)').click();
    await w.getByRole('button', { name: 'Ligar o cabo' }).click();
    await expect(w.locator('[data-poe]')).toHaveAttribute('data-poe', 'so-dados');
    await w.getByText('Injetor passivo de 24 V').click();
    await w.getByRole('button', { name: 'Ligar o cabo' }).click();
    await expect(w.locator('[data-poe]')).toHaveAttribute('data-poe', 'queima');
    errors.expectClean();
  });

  test('the home network names the missing DHCP', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Seis aparelhos e um roteador');
    await w.getByText('Aparelho 2', { exact: true }).click();
    await w.getByRole('button', { name: 'Ver a configuração de rede do aparelho' }).click();
    await expect(w.locator('[data-verificacao="config"]')).toContainText('169.254');
    await w.getByRole('combobox').selectOption('apipa');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });

  test('the Wi-Fi map covers the house from the centre with a mesh node', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Leve o sinal a todos os cômodos');
    await expect(w.locator('[data-comodo="quarto2"]')).toHaveAttribute('data-dbm', '-90');
    await w.getByText('Corredor, no centro da casa').click();
    await w.getByLabel('Ponto mesh').selectOption('sala');
    await expect(w.locator('[data-cobertura="ok"]')).toBeVisible();
    errors.expectClean();
  });

  test('the fiber loses the ray outside the acceptance cone', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Faça a luz fazer a curva');
    await expect(w.locator('[data-raio]')).toHaveAttribute('data-raio', 'chegou');
    await w.getByLabel('Ângulo de entrada da luz, no ar').fill('18');
    await expect(w.locator('[data-raio]')).toHaveAttribute('data-raio', 'escapou');
    errors.expectClean();
  });

  test('the power budget turns on LOS with a bend and a dirty connector', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Quanta luz chega na ONU?');
    await expect(w.locator('[data-recebido]')).toHaveText('−21,6 dBm');
    await w.getByText('Drop dobrado no grampo da fachada (6 dB)').click();
    await w.getByText('Conector sujo na ONU (3 dB)').click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'los');
    errors.expectClean();
  });

  test('the loss hunt finds the bent drop', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Onde a luz está se perdendo?');
    await w.getByRole('button', { name: 'Medir no ponto 1' }).click();
    await w.getByRole('button', { name: 'Medir no ponto 2' }).click();
    await expect(w.locator('[data-leitura="1"]')).toHaveText('−26,3 dBm');
    await w.getByRole('combobox').selectOption('grampo');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 2 medidas');
    errors.expectClean();
  });

  test('the workshop accepts the broken pair', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Seis casas com a internet ruim');
    await w.getByRole('button', { name: 'Velocidade negociada da porta de rede' }).click();
    await expect(w.locator('[data-verificacao="link"]')).toContainText('100 Mb/s');
    await w.getByRole('combobox').selectOption('par');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
