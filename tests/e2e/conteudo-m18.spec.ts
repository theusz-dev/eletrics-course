import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm18-eletrodomesticos/';
const LESSONS = [
  '01-antes-de-abrir',
  '02-ferro-sanduicheira-e-cafeteira',
  '03-ventilador-de-mesa',
  '04-liquidificador-e-furadeira',
  '05-geladeira-e-ar-condicionado',
  '06-maquina-de-lavar-por-dentro',
  '07-maquina-de-lavar-com-defeito',
  '08-micro-ondas',
  '09-fontes-chaveadas-e-tv-led',
  '10-oficina-tres-aparelhos',
];

/** Hydrates the visible islands. */
async function hydrateAll(page: Page) {
  for (const island of await page.locator('astro-island:visible').all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  }
}

async function bench(page: Page, slug: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator('astro-island:has(section.aparelho)').first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.aparelho');
}

test.describe('módulo 18: conserto de eletrodomésticos', () => {
  test('the module page links the written lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of LESSONS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of LESSONS)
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

  test('the iron on the bench: the open thermal fuse is found with the ohmmeter', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const iron = await bench(page, LESSONS[1]!);
    await expect(iron.locator('[data-leitura]')).toHaveText('OL');
    await iron.getByLabel('Ponta vermelha').selectOption('P1');
    await iron.getByLabel('Ponta preta').selectOption('T1');
    await expect(iron.locator('[data-leitura]')).toHaveText('0,3 Ω');
    await iron.getByLabel('Ponta preta').selectOption('T2');
    await iron.getByLabel('Ponta vermelha').selectOption('R1');
    await expect(iron.locator('[data-leitura]')).toHaveText('OL');
    await iron.getByRole('button', { name: 'Anotar a medida' }).click();
    await expect(iron.locator('.aparelho__log li')).toHaveText('R1 e T2: OL');
    await iron.locator('label.lw__choice', { hasText: 'Fusível térmico aberto' }).click();
    await iron.getByRole('button', { name: 'Confirmar' }).click();
    await expect(iron.locator('.aparelho__resultado')).toHaveAttribute('data-ok', 'sim');
    await iron.getByRole('button', { name: 'Outro defeito' }).click();
    await expect(iron.locator('.aparelho__log')).toHaveCount(0);
    errors.expectClean();
  });

  test('the fan on the bench: a wrong guess names the real fault', async ({ page }) => {
    const errors = watchErrors(page);
    const fan = await bench(page, LESSONS[2]!);
    await fan.getByRole('button', { name: 'Girar o eixo com a mão' }).click();
    await fan.getByRole('button', { name: 'Medir o capacitor' }).click();
    await expect(fan.locator('.aparelho__log li')).toHaveCount(2);
    await fan.locator('label.lw__choice', { hasText: 'Capacitor fraco' }).click();
    await fan.getByRole('button', { name: 'Confirmar' }).click();
    await expect(fan.locator('.aparelho__resultado')).toHaveAttribute('data-ok', 'nao');
    await expect(fan.locator('.aparelho__resultado')).toContainText('Enrolamento principal aberto');
    errors.expectClean();
  });

  test('the washing machine stops filling when the valve coil is open', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    const washer = await bench(page, LESSONS[6]!);
    await washer.getByRole('button', { name: 'Iniciar o ciclo' }).click();
    await expect(washer.locator('.lavadora')).toHaveAttribute('data-fase', 'enchendo');
    // One second per minute of the machine; the board gives up after seven.
    await expect(washer.locator('.lavadora')).toHaveAttribute('data-fase', 'erro', {
      timeout: 40_000,
    });
    await washer.getByRole('button', { name: 'Medir a bobina da válvula' }).click();
    await expect(washer.locator('.aparelho__log li')).toHaveText('Bobina da válvula: OL');
    await washer.locator('label.lw__choice', { hasText: 'Bobina da válvula aberta' }).click();
    await washer.getByRole('button', { name: 'Confirmar' }).click();
    await expect(washer.locator('.aparelho__resultado')).toHaveAttribute('data-ok', 'sim');
    errors.expectClean();
  });

  test('two welded door switches blow the fuse of the microwave', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}${LESSONS[7]}/`);
    const island = page.locator('astro-island:has(section[data-porta])');
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
    const door = island.locator('section[data-porta]');
    await expect(door).toHaveAttribute('data-porta', 'ligado');
    await door.getByLabel('Abertura da porta').fill('10');
    await expect(door).toHaveAttribute('data-porta', 'desligado');
    await door.locator('label.lw__choice', { hasText: 'Primária e secundária' }).click();
    await door.getByLabel('Abertura da porta').fill('10');
    await expect(door).toHaveAttribute('data-porta', 'fusivel');
    errors.expectClean();
  });

  test('the workshop goes through the three appliances to the score', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}${LESSONS[9]}/`);
    const island = page.locator('astro-island[component-url*="Oficina"]');
    await island.scrollIntoViewIfNeeded();
    await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
    for (const [fault, decision] of [
      ['Escovas gastas', 'Consertar na bancada'],
      ['Protetor térmico aberto', 'Consertar na bancada'],
      ['MOSFET do primário em curto', 'Consertar na bancada'],
    ] as const) {
      await island.locator('label.lw__choice', { hasText: fault }).click();
      await island.getByRole('button', { name: 'Confirmar' }).click();
      await expect(island.locator('[data-ok]')).toHaveAttribute('data-ok', 'sim');
      await island.locator('label.lw__choice', { hasText: decision }).click();
      await island.getByRole('button', { name: 'Dar a recomendação' }).click();
      await island.getByRole('button', { name: 'Continuar' }).click();
    }
    // The TV should have gone to a technician.
    await expect(island.getByRole('status')).toContainText('3 de 3 defeitos e 2 de 3');
    errors.expectClean();
  });
});
