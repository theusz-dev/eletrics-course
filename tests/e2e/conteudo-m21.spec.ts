import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm21-casa-inteligente/';
const LESSONS = [
  '01-como-a-casa-conversa',
  '02-mqtt',
  '03-home-assistant-e-esphome',
  '04-interruptores-e-reles-inteligentes',
  '05-medir-o-consumo-da-casa',
  '06-cameras',
  '07-alarme-e-cerca-eletrica',
  '08-interfone-e-controle-de-acesso',
  '09-oficina-casa-completa',
];
const HYDRATION = { timeout: 30_000 };

async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
  }
  for (const sim of await page.locator('[data-simulation]').all()) {
    await expect(sim).toHaveAttribute('data-ready', '', HYDRATION);
  }
}

test.describe('módulo 21: casa inteligente e segurança', () => {
  for (const slug of LESSONS) {
    test(`lesson ${slug} loads its simulations without errors`, async ({ page }) => {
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

  test('presence turns the lamp on through the broker, and the sensor leaves a last will', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}02-mqtt/`);
    const island = page.locator('astro-island:has(section.mqtt)').first();
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
    const house = island.locator('section.mqtt');
    await expect(house).toHaveAttribute('data-lampada', 'apagada');
    await house.getByRole('button', { name: 'Passar na frente do sensor' }).click();
    await expect(house).toHaveAttribute('data-lampada', 'acesa');
    await house.getByRole('button', { name: 'Tirar da tomada: Sensor de presença' }).click();
    await expect(house.locator('.mqtt__phone')).toContainText('offline');
    errors.expectClean();
  });

  /** Opens a lesson and waits for its widget to be interactive. */
  async function widget(page: Page, slug: string) {
    await page.goto(`${MODULE}${slug}/`);
    const island = page.locator('astro-island:has(section.m21)').first();
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', HYDRATION);
    return island.locator('section.m21');
  }

  test('without internet the local functions stay', async ({ page }) => {
    const house = await widget(page, '01-como-a-casa-conversa');
    await expect(house).toHaveAttribute('data-funcoes', '7');
    await house.getByLabel('Internet funcionando').uncheck();
    await expect(house).toHaveAttribute('data-funcoes', '4');
  });

  test('a rule runs only when its condition holds', async ({ page }) => {
    const editor = await widget(page, '03-home-assistant-e-esphome');
    await editor.getByLabel('é noite').check();
    await editor.getByRole('button', { name: 'Alguém passa na sala' }).click();
    await expect(editor).toHaveAttribute('data-luz', 'apagada');
    await editor.getByLabel('Hora do dia').fill('20');
    await editor.getByRole('button', { name: 'Alguém passa na sala' }).click();
    await expect(editor).toHaveAttribute('data-luz', 'acesa');
  });

  test('wiring the output to neutral is a short circuit', async ({ page }) => {
    const box = await widget(page, '04-interruptores-e-reles-inteligentes');
    await box.getByLabel('Borne L').selectOption('fase');
    await box.getByLabel('Borne de saída').selectOption('neutro');
    await expect(box).toHaveAttribute('data-situacao', 'curto');
  });

  test('the transformer around both wires reads zero', async ({ page }) => {
    const meter = await widget(page, '05-medir-o-consumo-da-casa');
    await meter.getByLabel('Chuveiro, 5.500 W').check();
    await meter.getByLabel('Onde o transformador abraça').selectOption('fase-e-neutro');
    await expect(meter).toHaveAttribute('data-corrente', '0');
  });

  test('detail drops as the person walks away', async ({ page }) => {
    const yard = await widget(page, '06-cameras');
    await expect(yard).toHaveAttribute('data-ppm', '192');
    await yard.getByLabel('Distância da pessoa').fill('10');
    await expect(yard).toHaveAttribute('data-ppm', '96');
  });

  test('without power the magnetic lock releases and the strike holds', async ({ page }) => {
    const door = await widget(page, '08-interfone-e-controle-de-acesso');
    await door.getByLabel('Energia da rua').uncheck();
    await expect(door).toHaveAttribute('data-entra', 'sim');
    await door.getByLabel('Tipo de fechadura').selectOption('fecho');
    await expect(door).toHaveAttribute('data-entra', 'nao');
    await expect(door).toHaveAttribute('data-sai', 'sim');
  });

  test('the complete house passes its five tests', async ({ page }) => {
    const house = await widget(page, '09-oficina-casa-completa');
    await expect(house).toHaveAttribute('data-passou', '0');
    for (const box of await house.getByRole('checkbox').all()) await box.check();
    await expect(house).toHaveAttribute('data-passou', '5');
  });
});
