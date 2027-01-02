import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm41-arquitetura-de-firmware/';
const SLUGS = [
  '01-por-que-arquitetura-importa',
  '02-camadas',
  '03-maquinas-de-estado-hierarquicas',
  '04-firmware-orientado-a-eventos',
  '05-interfaces-em-c',
  '06-configuracao-e-portabilidade',
  '07-erros-e-logs',
  '08-documentar-o-firmware',
  '09-oficina-refatorar',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 41: arquitetura de firmware', () => {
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

  test('changing the LED pin touches one place in the layered firmware', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'O mesmo pedido em dois firmwares');
    await w.getByRole('button', { name: 'Mudar o LED de pino' }).click();
    await expect(w.locator('[data-firmware="camadas"] [data-lugares]')).toHaveAttribute(
      'data-lugares',
      '1',
    );
    await expect(w.locator('[data-firmware="espaguete"] [data-testavel]')).toHaveAttribute(
      'data-testavel',
      'nao',
    );
    errors.expectClean();
  });

  test('the sensor driver belongs to the drivers layer', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Cada arquivo na sua camada');
    await w.getByRole('combobox', { name: 'Camada de sht.c' }).selectOption('drivers');
    await expect(w.locator('[data-peca="sht"] [data-certo]')).toHaveAttribute('data-certo', 'sim');
    const call = w.locator('[data-chamada="c3"]');
    await call.getByRole('button', { name: 'Viola as camadas' }).click();
    await expect(call.locator('[data-certo]')).toHaveAttribute('data-certo', 'sim');
    errors.expectClean();
  });

  test('running out of water while grinding goes to the error state', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Uma máquina de café');
    for (const name of ['Ligar', 'Água quente', 'Botão de café', 'Sem água'])
      await w.getByRole('button', { name, exact: true }).click();
    await expect(w.locator('[data-folha]')).toHaveAttribute('data-folha', 'erro');
    await expect(w.locator('[data-log]')).toContainText('sai de Moendo: desliga o moedor');
    await w.getByRole('button', { name: 'Desligar', exact: true }).click();
    await expect(w.locator('[data-folha]')).toHaveAttribute('data-folha', 'desligada');
    errors.expectClean();
  });

  test('a slow display handler delays the button past the limit', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Um laço de eventos');
    await expect(w.locator('[data-espera]')).toHaveAttribute('data-espera', '1');
    await w.getByRole('checkbox', { name: /redesenha a tela inteira/ }).check();
    await expect(w.locator('[data-espera]')).toHaveAttribute('data-espera', '42');
    errors.expectClean();
  });

  test('a failing sensor sends the thermostat to the safe state', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Trocar o sensor');
    await w.getByRole('combobox', { name: 'Implementação do sensor' }).selectOption('falhando');
    await expect(w.locator('[data-passo="2"]')).toHaveAttribute('data-aquecedor', 'ligado');
    await expect(w.locator('[data-passo="3"]')).toHaveAttribute('data-aquecedor', 'desligado');
    errors.expectClean();
  });

  test('ifdefs grow with each board while a BSP stays at one file', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O mesmo firmware em mais placas');
    await w.getByRole('slider', { name: 'Placas' }).fill('5');
    await expect(w.locator('[data-ifdefs]')).toHaveAttribute('data-ifdefs', '56');
    await w.getByRole('button', { name: /Arquivo de placa/ }).click();
    await expect(w.locator('[data-arquivos]')).toHaveAttribute('data-arquivos', '1');
    errors.expectClean();
  });

  test('a .noinit log and the reset cause explain the watchdog reset', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O equipamento voltou do cliente');
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'nao');
    await w.getByRole('combobox', { name: 'Onde fica o log' }).selectOption('noinit');
    await w.getByRole('checkbox', { name: /causa do reset/ }).check();
    await expect(w.locator('[data-diagnostico]')).toHaveAttribute('data-diagnostico', 'sim');
    errors.expectClean();
  });

  test('the ADR answers why the I2C runs at 100 kHz', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'A primeira semana');
    const q = w.locator('[data-pergunta="por-que"]');
    await q.getByRole('combobox').selectOption('adr');
    await expect(q.locator('[data-certo]')).toHaveAttribute('data-certo', 'sim');
    errors.expectClean();
  });

  test('refactoring with tests first ends without a regression', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Do main.c gigante');
    for (const id of [
      'testes',
      'hal-gpio',
      'driver-sensor',
      'interface-sensor',
      'maquina-de-estados',
      'config-placa',
    ])
      await w.locator(`[data-passo="${id}"]`).getByRole('button').click();
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'sucesso');
    await expect(w.locator('[data-linhas]').first()).toHaveAttribute('data-linhas', '870');
    errors.expectClean();
  });
});
