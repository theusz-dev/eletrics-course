import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm50-redes-industriais-no-firmware/';
const SLUGS = [
  '01-a-fabrica-vista-pelo-dispositivo',
  '02-rs485-robusto',
  '03-modbus-rtu-escravo',
  '04-modbus-mestre-e-tcp',
  '05-canopen-e-j1939',
  '06-ethernet-industrial',
  '07-io-link-e-hart',
  '08-oficina-transmissor-modbus',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 50: redes industriais no firmware', () => {
  test('the module page lists its eight lessons', async ({ page }) => {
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

  test('the event-driven firmware never misses the deadline', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'A média engana');
    await expect(w.locator('[data-atrasados]')).toHaveText('17');
    await w.locator('label.lw__choice', { hasText: 'interrupção' }).click();
    await expect(w.locator('[data-atrasados]')).toHaveText('0');
    errors.expectClean();
  });

  test('termination and bias make the RS-485 bus robust', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Um barramento de oito aparelhos');
    await expect(w.locator('[data-barramento]')).toHaveAttribute('data-barramento', /reflexao/);
    await w.getByRole('combobox', { name: 'Terminação de 120 Ω' }).selectOption('duas');
    await w.getByRole('combobox', { name: 'Polarização (no mestre)' }).selectOption('certa');
    await expect(w.locator('[data-repouso]')).toHaveText('245 mV');
    await expect(w.locator('[data-barramento]')).toHaveAttribute('data-barramento', 'ok');
    errors.expectClean();
  });

  test('the Modbus server answers, calibrates and stays quiet on a bad CRC', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'O mestre pergunta');
    const send = w.getByRole('button', { name: 'Enviar pedido' });
    await send.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'ok');
    await w.getByRole('combobox', { name: 'Pedido do mestre' }).selectOption({ index: 3 });
    await send.click();
    await expect(w.locator('[data-temperatura]')).toHaveText('24,62 °C');
    await w.getByRole('combobox', { name: 'Pedido do mestre' }).selectOption({ index: 0 });
    await w.getByRole('combobox', { name: 'Falha' }).selectOption('bit');
    await send.click();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'sem-resposta');
    await expect(w.locator('[data-crc-errados]')).toHaveText('1');
    errors.expectClean();
  });

  test('skipping the dead server shortens the polling cycle', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'O gateway e os aparelhos');
    await expect(w.locator('[data-ciclo-medio]')).toHaveText('672 ms');
    await w.getByRole('checkbox', { name: /marcar sem comunicação/ }).check();
    await expect(w.locator('[data-ciclo-medio]')).toHaveText('114 ms');
    await w.getByRole('combobox', { name: 'O gateway responde' }).selectOption('cache');
    await w.getByRole('button', { name: 'Perguntar' }).click();
    await expect(w.locator('[data-tcp-resposta]')).toHaveText(/83 0B$/);
    errors.expectClean();
  });

  test('the CANopen node sends PDOs only when operational', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Um nó entrando em operação');
    await w.getByRole('button', { name: 'Ligar o nó' }).click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'pre-operacional');
    await w.getByRole('button', { name: /1800h:5 = 500/ }).click();
    await w.getByRole('button', { name: 'NMT: iniciar (01)' }).click();
    await w.getByRole('button', { name: 'Passar 1 segundo' }).click();
    await expect(w.locator('[data-estado]')).toHaveAttribute('data-estado', 'operacional');
    await expect(w.locator('[data-log]')).toContainText('TPDO1: temperatura = 23,5 °C');
    errors.expectClean();
  });

  test('a disconnected EtherCAT cable shows in the working counter', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Um quadro para todos');
    await w
      .getByRole('combobox', { name: 'Cabo desligado' })
      .selectOption({ label: 'Antes do nó 4' });
    const next = w.getByRole('button', { name: 'Avançar o quadro' });
    while (await next.isEnabled()) await next.click();
    await expect(w.locator('[data-wkc]')).toHaveText('9 de 18');
    errors.expectClean();
  });

  test('Data Storage restores the switch point into a new sensor', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O mestre configura o sensor');
    await w.getByRole('button', { name: 'Conectar o sensor' }).click();
    await expect(w.locator('[data-saida]')).toHaveAttribute('data-saida', 'desligada');
    await w.getByRole('button', { name: 'Escrever ponto de comutação = 150 mm' }).click();
    await w.getByRole('button', { name: 'Trocar por um novo igual, de fábrica' }).click();
    await expect(w.locator('[data-ponto]')).toHaveText('150 mm');
    await expect(w.locator('[data-saida]')).toHaveAttribute('data-saida', 'ligada');
    errors.expectClean();
  });

  test('transmitter 4 loses the last byte of every answer', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Sete transmissores com defeito');
    await w.getByRole('combobox', { name: 'Transmissor' }).selectOption({ label: 'Transmissor 4' });
    await w.getByRole('button', { name: /Ler a temperatura/ }).click();
    await expect(w.locator('[data-terminal]')).toContainText('6 bytes recebidos');
    await w.locator('label.lw__choice', { hasText: 'termina de sair' }).click();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'certo');
    errors.expectClean();
  });
});
