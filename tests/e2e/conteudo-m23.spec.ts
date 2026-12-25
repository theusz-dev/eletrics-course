import { expect, test } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const SOUND = 'm23-audio/01-som-como-sinal/';
const POWER = 'm23-audio/07-amplificador-de-potencia/';

const OTHERS = [
  '02-amplificador-operacional',
  '03-ganho-na-pratica',
  '04-filtros-ativos-e-equalizador',
  '05-osciladores',
  '06-pre-amplificador-e-ruido',
  '08-alto-falantes-e-caixas',
  '09-amplificador-para-o-celular',
].map((slug) => `m23-audio/${slug}/`);

for (const path of [SOUND, POWER, ...OTHERS]) {
  test(`${path} loads clean and accessible`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectAccessible(page);
    errors.expectClean();
  });
}

test('the output stage can be heard, and class AB distorts much less than B', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(POWER);
  const sim = page.locator('[data-simulation="m23/estagio-de-saida"]');
  await sim.scrollIntoViewIfNeeded();
  await expect(sim).toHaveAttribute('data-ready', '', { timeout: 30_000 });
  const listen = sim.getByRole('region', { name: 'Ouvir o alto-falante' });
  await listen.getByRole('button', { name: 'Ouvir o alto-falante' }).click();
  const distortion = listen.getByText('Distorção harmônica').locator('xpath=following-sibling::dd');
  const percent = async () =>
    Number((await distortion.textContent())!.replace(/[^\d,]/g, '').replace(',', '.'));
  await expect(distortion).toBeVisible({ timeout: 30_000 });
  expect(await percent()).toBeGreaterThan(10);
  await sim
    .getByRole('group', { name: 'Controles do circuito' })
    .getByRole('switch', { name: 'Diodos em curto (classe B)' })
    .click();
  await expect.poll(percent, { timeout: 30_000 }).toBeLessThan(3);
  const sound = sim.getByRole('combobox', { name: 'Som' });
  await sound.selectOption({ label: 'Melodia' });
  await expect(distortion).toHaveCount(0, { timeout: 30_000 });
  await expectAccessible(page);
  await listen.getByRole('button', { name: 'Parar o som' }).click();
  errors.expectClean();
});

test('the heat calculator shows the worked example', async ({ page }) => {
  await page.goto(POWER);
  const calc = page.getByRole('region', { name: 'Para onde vai a potência' });
  await calc.scrollIntoViewIfNeeded();
  await expect(calc.getByText('59 %', { exact: true })).toBeVisible();
  await expect(calc.getByText('89 °C', { exact: true })).toBeVisible();
  // The widget is server rendered: wait for it to hydrate before using it.
  await expect(
    page.locator('astro-island[component-url*="CalorNoAmplificador"]'),
  ).not.toHaveAttribute('ssr');
  await calc.getByLabel('Dissipador').selectOption({ label: 'Sem dissipador' });
  await expect(calc.getByText(/o transistor queima/)).toBeVisible();
});

test('the decibel scale follows the slider', async ({ page }) => {
  await page.goto(SOUND);
  const scale = page.getByRole('region', { name: 'Volts e decibéis' });
  await scale.scrollIntoViewIfNeeded();
  await expect(scale.getByText('−10 dBV', { exact: true })).toBeVisible();
  await expect(scale.getByText('−8 dBu', { exact: true })).toBeVisible();
});

test('an oscillator shows the pitch it makes', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('m23-audio/05-osciladores/');
  const sim = page.locator('[data-simulation="m23/ponte-de-wien"]');
  await sim.scrollIntoViewIfNeeded();
  await expect(sim).toHaveAttribute('data-ready', '', { timeout: 30_000 });
  const listen = sim.getByRole('region', { name: 'Ouvir o alto-falante' });
  await listen.getByRole('button', { name: 'Ouvir o alto-falante' }).click();
  await expect(listen.getByText('Frequência', { exact: true })).toBeVisible({ timeout: 30_000 });
  await listen.getByRole('button', { name: 'Parar o som' }).click();
  errors.expectClean();
});
