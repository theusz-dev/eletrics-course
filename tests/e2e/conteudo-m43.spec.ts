import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm43-iot-profissional/';
const SLUGS = [
  '01-arquitetura-de-um-produto-iot',
  '02-wi-fi-no-firmware',
  '03-bluetooth-low-energy',
  '04-mqtt-em-producao',
  '05-http-coap-e-formatos',
  '06-tls-e-certificados',
  '07-atualizacao-ota',
  '08-bateria-e-sono-profundo',
  '09-rede-celular',
  '10-oficina-sensor-a-bateria',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 43: IoT profissional', () => {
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

  test('a local buffer turns lost history into delayed history', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Um termostato conectado, elo por elo');
    await w.getByRole('checkbox', { name: /roteador reinicia/ }).check();
    const hist = w.locator('[data-funcao="historico"]');
    await expect(hist).toHaveAttribute('data-saida', 'perde');
    await w.getByRole('checkbox', { name: /guarda as medidas na flash/ }).check();
    await expect(hist).toHaveAttribute('data-saida', 'atrasa');
    errors.expectClean();
  });

  test('backoff tries fewer times and spreads the fleet', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'O roteador some');
    await expect(w.locator('[data-tentativas]')).toHaveAttribute('data-tentativas', '181');
    await expect(w.locator('[data-pico]')).toHaveAttribute('data-pico', '500');
    await w.getByRole('button', { name: 'Espera crescente com sorteio' }).click();
    await expect(w.locator('[data-tentativas]')).toHaveAttribute('data-tentativas', '8');
    await expect(w.locator('[data-pico]')).toHaveAttribute('data-pico', '15');
    errors.expectClean();
  });

  test('reading the temperature shows little-endian bytes', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'O aplicativo conversa com o sensor');
    await w.getByRole('button', { name: 'Ler temperatura' }).click();
    await expect(w.locator('[data-bytes]')).toHaveAttribute('data-bytes', '29 09');
    await w.getByRole('checkbox', { name: /ordem errada/ }).check();
    await expect(w.locator('[data-valor]')).toHaveAttribute('data-valor', '105.05');
    errors.expectClean();
  });

  test('QoS 1 with queue and persistent session loses nothing', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Cem dispositivos, um broker');
    await expect(w.locator('[data-perdidas]')).toHaveAttribute('data-perdidas', '866');
    await w.getByRole('combobox', { name: 'QoS das publicações' }).selectOption('1');
    await w.getByRole('checkbox', { name: /guarda as mensagens/ }).check();
    await w.getByRole('checkbox', { name: /sessão persistente/ }).check();
    await expect(w.locator('[data-perdidas]')).toHaveAttribute('data-perdidas', '0');
    await w.getByRole('checkbox', { name: /última vontade/ }).check();
    await expect(w.locator('[data-deteccao]')).toHaveAttribute('data-deteccao', '90');
    errors.expectClean();
  });

  test('HTTP headers dwarf a binary payload', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'A mesma leitura em quatro formatos');
    await expect(w.locator('[data-formato="struct"]')).toHaveAttribute('data-bytes', '12');
    await w.getByRole('combobox', { name: 'Protocolo em volta' }).selectOption('coap');
    await expect(w.locator('[data-formato="protobuf"]')).toHaveAttribute('data-bytes', '39');
    errors.expectClean();
  });

  test('turning verification off connects to the fake server', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O aperto de mão, passo a passo');
    await w.getByRole('button', { name: 'Servidor falso' }).click();
    await expect(w.locator('[data-conectado]')).toHaveAttribute('data-conectado', 'nao');
    await w.getByRole('checkbox', { name: /verifica o certificado/ }).uncheck();
    await expect(w.locator('[data-comprometido]')).toHaveAttribute('data-comprometido', 'sim');
    errors.expectClean();
  });

  test('rollback saves a crashing update', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Uma atualização que pode dar errado');
    await w.getByRole('combobox', { name: 'O que acontece' }).selectOption('trava');
    await expect(w.locator('[data-final]')).toHaveAttribute('data-final', 'rollback');
    await w.getByRole('checkbox', { name: /Rollback/ }).uncheck();
    await expect(w.locator('[data-final]')).toHaveAttribute('data-final', 'tijolo');
    errors.expectClean();
  });

  test('an own board and batching make the battery last years', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Quanto dura a bateria do sensor');
    await expect(w.locator('[data-dias]')).toHaveAttribute('data-dias', '13');
    await w.getByRole('combobox', { name: 'Placa' }).selectOption('propria');
    await w.getByRole('combobox', { name: 'Medidas por envio' }).selectOption('12');
    await w.getByRole('checkbox', { name: /Conexão rápida/ }).check();
    await w.getByRole('checkbox', { name: /Retomada de sessão/ }).check();
    await expect(w.locator('[data-dias]')).toHaveAttribute('data-dias', '1302');
    errors.expectClean();
  });

  test('PSM outlasts the always-reachable mode', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'O modem em cada modo de energia');
    await expect(w.locator('[data-modo="conectado"]')).toHaveAttribute('data-anos', '1.8');
    await expect(w.locator('[data-modo="psm"]')).toHaveAttribute('data-anos', '18.2');
    errors.expectClean();
  });

  test('all defenses lose one reading in the bad day', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Um dia ruim do sensor a bateria');
    await expect(w.locator('[data-perdidas]')).toHaveAttribute('data-perdidas', '139');
    for (const name of [
      /Guardar as medidas/,
      /QoS 1/,
      /Desistir rápido/,
      /rollback/,
      /duas cópias/,
    ])
      await w.getByRole('checkbox', { name }).check();
    await expect(w.locator('[data-perdidas]')).toHaveAttribute('data-perdidas', '1');
    await expect(w.locator('[data-versao]')).toHaveAttribute('data-versao', 'v1.4.0');
    errors.expectClean();
  });
});
