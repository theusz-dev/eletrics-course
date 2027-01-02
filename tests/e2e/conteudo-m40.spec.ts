import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm40-protocolos-e-drivers/';
const SLUGS = [
  '01-como-dois-chips-conversam',
  '02-uart-e-rs485',
  '03-i2c-a-fundo',
  '04-spi-a-fundo',
  '05-can-no-firmware',
  '06-como-se-escreve-um-driver',
  '07-analisador-logico',
  '08-usb-1-wire-e-i2s',
  '09-oficina-sensor-e-memoria',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 40: protocolos e drivers', () => {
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

  test('I2C is the right pick for sensors on one board', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Qual protocolo para cada caso?');
    const s = w.locator('[data-situacao="sensores"]');
    await s.getByRole('button', { name: 'I2C', exact: true }).click();
    await expect(s.locator('[data-certo]')).toHaveAttribute('data-certo', 'sim');
    errors.expectClean();
  });

  test('a receiver clock 6 % off breaks the UART frame', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O quadro da UART');
    await expect(w.locator('[data-ok]')).toHaveAttribute('data-ok', 'sim');
    await w.getByRole('slider', { name: /Erro do relógio/ }).fill('6');
    await expect(w.locator('[data-ok]')).toHaveAttribute('data-ok', 'nao');
    errors.expectClean();
  });

  test('a 4,7 kΩ pull-up is too weak at 400 kHz and 200 pF', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Uma transação I2C');
    await expect(w.locator('[data-pullup]')).toHaveAttribute('data-pullup', 'fraco');
    await w.getByRole('combobox', { name: 'Pull-up' }).selectOption('1000');
    await expect(w.locator('[data-pullup]')).toHaveAttribute('data-pullup', 'ok');
    await w.getByRole('button', { name: 'Endereço sem dispositivo' }).click();
    await expect(w.locator('[data-transacao]')).toHaveAttribute(
      'data-transacao',
      'endereco-errado',
    );
    errors.expectClean();
  });

  test('SPI mode 0 reads the flash ID and programming needs WREN', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Modos SPI');
    await w.getByRole('combobox', { name: /Modo do controlador/ }).selectOption('0');
    await expect(w.locator('[data-id-lido]')).toHaveAttribute('data-id-lido', '0xA7 0x40 0x17');
    await w.getByRole('button', { name: 'Apagar o setor' }).click();
    await expect(w.locator('[data-byte="0"]')).toContainText('12');
    await w.getByRole('button', { name: 'WREN' }).click();
    await w.getByRole('button', { name: 'Apagar o setor' }).click();
    await expect(w.locator('[data-byte="0"]')).toContainText('FF');
    errors.expectClean();
  });

  test('32 bad frames take a CAN node to bus-off', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Bit timing');
    await expect(w.locator('[data-compativel]')).toHaveAttribute('data-compativel', 'nao');
    await w.getByRole('combobox', { name: 'Prescaler de nó B' }).selectOption('6');
    await expect(w.locator('[data-compativel]')).toHaveAttribute('data-compativel', 'sim');
    const bad = w.getByRole('button', { name: /1 quadro com erro/ });
    for (let i = 0; i < 16; i++) await bad.click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'passivo');
    for (let i = 0; i < 16; i++) await bad.click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'bus-off');
    errors.expectClean();
  });

  test('the naive driver is fooled by a missing sensor', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Dois drivers');
    await w.getByRole('combobox', { name: 'Falha' }).selectOption('ausente');
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'enganou');
    await expect(w.locator('[data-status]')).toHaveAttribute('data-status', 'ERRO_NACK');
    errors.expectClean();
  });

  test('the first capture is diagnosed as half the baud rate', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Cinco capturas');
    await w.locator('label.lw__choice', { hasText: 'metade da taxa' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });

  test('USB enumeration assigns address 7', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'porta serial no computador');
    await expect(w.locator('[data-endereco]')).toHaveAttribute('data-endereco', '0');
    const next = w.getByRole('button', { name: 'Próximo passo' });
    for (let i = 0; i < 5; i++) await next.click();
    await expect(w.locator('[data-endereco]')).toHaveAttribute('data-endereco', '7');
    errors.expectClean();
  });

  test('logger board 5 is the page wrap', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Sete registradores');
    await w.getByRole('combobox', { name: 'Placa' }).selectOption({ label: 'Placa 5' });
    await w.locator('label.lw__choice', { hasText: 'volta ao começo' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
