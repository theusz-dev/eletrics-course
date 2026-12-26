import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm33-energia-eolica-e-hidreletrica/';
const SLUGS = [
  '01-da-agua-e-do-vento-a-usina',
  '02-a-potencia-da-agua',
  '03-turbinas-hidraulicas',
  '04-gerador-sincrono',
  '05-sincronizar-com-a-rede',
  '06-o-controle-dos-60-hz',
  '07-a-potencia-do-vento',
  '08-aerogerador-por-dentro',
  '09-conversores-e-inercia',
  '10-oficina-microcentral',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

/** Sets a range input and fires the events React listens to. */
async function slide(page: Page, w: ReturnType<Page['locator']>, label: string, value: number) {
  const input = w.locator('label', { hasText: label }).locator('input[type="range"]');
  await input.evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

test.describe('módulo 33: energia eólica e hidrelétrica', () => {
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

  test('a wind farm in the Northeast supplies about 205 thousand homes', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Quanta energia uma usina');
    await expect(w.locator('[data-energia]')).toHaveText('438 GWh');
    await w.locator('label.lw__choice', { hasText: 'Eólica no Nordeste' }).click();
    await expect(w.locator('[data-energia]')).toHaveText('394 GWh');
    await expect(w.locator('[data-casas]')).toHaveText('205.000');
    errors.expectClean();
  });

  test('a narrow penstock eats the head', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Da queda e da vazão');
    await expect(w.locator('div[role="status"]')).toContainText('bem dimensionado');
    await slide(page, w, 'Diâmetro do conduto', 1.5);
    await expect(w.locator('div[role="status"]')).toContainText('Tubo estreito demais');
    errors.expectClean();
  });

  test('Itaipu gets a Francis turbine with 78 poles', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Cada rio pede uma turbina');
    await expect(w.locator('[data-turbina]')).toHaveAttribute('data-turbina', 'francis');
    await expect(w.locator('[data-polos]')).toHaveText('78');
    await w.getByRole('button', { name: 'Central na serra' }).click();
    await expect(w.locator('[data-turbina]')).toHaveAttribute('data-turbina', 'pelton');
    errors.expectClean();
  });

  test('the generator slips a pole when the turbine pushes too hard', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'A turbina empurra');
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'sobre');
    await slide(page, w, 'Corrente de campo', 1);
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'sub');
    await slide(page, w, 'Potência da turbina', 1.2);
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'instavel');
    errors.expectClean();
  });

  test('closing the breaker out of phase is a disaster', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Feche o disjuntor');
    await slide(page, w, 'Frequência do gerador', 60);
    await w.getByRole('button', { name: 'Fechar o disjuntor' }).click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'desastre');
    errors.expectClean();
  });

  test('a big loss triggers load shedding', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Uma usina desarma');
    await expect(w.locator('[data-nadir]')).toHaveText('59,55 Hz');
    await slide(page, w, 'Potência perdida', 8000);
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'corte');
    errors.expectClean();
  });

  test('the power curve reaches rated power at about 10 m/s', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'A curva de potência');
    await expect(w.locator('[data-nominal]')).toHaveText('10,1 m/s');
    await expect(w.locator('[data-fator]')).toHaveText('53 %');
    errors.expectClean();
  });

  test('strong wind turns the blades', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Do vento fraco à tempestade');
    await expect(w.locator('[data-regiao]')).toHaveAttribute('data-regiao', 'otimo');
    await slide(page, w, 'Velocidade do vento', 15);
    await expect(w.locator('[data-regiao]')).toHaveAttribute('data-regiao', 'passo');
    await expect(w.locator('[data-passo]')).toHaveText('24°');
    errors.expectClean();
  });

  test('synthetic inertia keeps the grid above load shedding', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'A inércia que falta');
    await slide(page, w, 'Geração por conversores', 0.8);
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'corte');
    await w.getByText('Resposta rápida de frequência', { exact: false }).click();
    await expect(w.locator('[data-estado]')).not.toHaveAttribute('data-estado', 'corte');
    errors.expectClean();
  });

  test('the micro hydro workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete microcentrais');
    await w.getByText('Sítio 3', { exact: true }).click();
    await w.getByRole('button', { name: /Resistência do lastro/ }).click();
    await expect(w.locator('[data-verificacao="lastro-ohm"]')).toContainText('OL');
    await w.getByRole('combobox').selectOption('lastro-aberto');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
