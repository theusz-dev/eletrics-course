import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm29-automacao-industrial/';
const SLUGS = [
  '01-a-fabrica-automatizada',
  '02-sinais-analogicos',
  '03-pneumatica-e-eletrovalvulas',
  '04-encoder-e-contagem-rapida',
  '05-sequencias-com-grafcet',
  '06-controle-pid-de-processo',
  '07-inversor-comandado-pelo-clp',
  '08-redes-industriais',
  '09-ihm-alarmes-e-oee',
  '10-oficina-esteira-de-separacao',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 29: automação industrial com CLP', () => {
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

  test('a broken 4–20 mA wire reads as a fault, and a broken 0–10 V wire as empty', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Do nível da caixa');
    await expect(w.locator('[data-readout="contagens"]')).toContainText('19.660');
    await w.getByLabel('Romper o fio do transmissor').check();
    await expect(w.locator('[data-readout="nivel"]')).toContainText('FALHA');
    await w.getByText('0 a 10 V', { exact: true }).click();
    await expect(w.locator('[data-readout="nivel"]')).toContainText('0 m');
    errors.expectClean();
  });

  test('the double-solenoid valve keeps the cylinder out without power', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Cilindro de dupla ação');
    await w.getByText('Duplo solenoide', { exact: true }).click();
    await w.getByLabel('Bobina Y1 (avança)').check();
    await expect(w.locator('[data-io="I1"]')).toHaveAttribute('data-on', 'true');
    await w.getByLabel('24 V das saídas ligado').uncheck();
    await page.waitForTimeout(800);
    await expect(w.locator('[data-io="I1"]')).toHaveAttribute('data-on', 'true');
    await w.getByText('Simples solenoide (retorno por mola)').click();
    await expect(w.locator('[data-io="I0"]')).toHaveAttribute('data-on', 'true');
    errors.expectClean();
  });

  test('the program loses encoder pulses that the fast counter keeps', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'Quantos pulsos');
    await w.getByText('1.000', { exact: true }).click();
    await expect(w.locator('[data-readout="frequencia"]')).toContainText('500 Hz');
    await expect(w.locator('[data-readout="hsc"]')).toContainText('500');
    await expect(w.locator('div[role="status"]')).toContainText('perdeu');
    errors.expectClean();
  });

  test('the drilling station stops at step 2 with defect 1', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'A estação de furação');
    await w.getByText('Defeito 1', { exact: true }).click();
    await w.getByRole('button', { name: 'Colocar uma peça' }).click();
    await w.getByRole('button', { name: 'Partida (I0)' }).click();
    await expect(w.locator('[data-step="2"]')).toHaveAttribute('data-ativa', 'true', {
      timeout: 15_000,
    });
    await w.getByRole('combobox').selectOption('2');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso.');
    errors.expectClean();
  });

  test('a P controller leaves the oven about 18 °C short', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'A estufa a 150 °C');
    await w.getByText('P', { exact: true }).click();
    await expect(w.locator('[data-readout="erro"]')).toContainText('17,9 °C');
    errors.expectClean();
  });

  test('the second speed brings the stops within the robot tolerance', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'Parar a caixa');
    await expect(w.locator('[data-dentro]')).toHaveAttribute('data-dentro', 'nao');
    await w.getByLabel('Usar o sensor S1 e a segunda velocidade').check();
    await expect(w.locator('[data-dentro]')).toHaveAttribute('data-dentro', 'sim');
    errors.expectClean();
  });

  test('the inverter answers a Modbus read with 45,0 Hz', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'O CLP pergunta');
    await w.getByLabel('Endereço do escravo').selectOption('3');
    await w.getByLabel('Registrador inicial').selectOption('2');
    await w.getByRole('button', { name: 'Enviar' }).click();
    await expect(w.locator('[data-resposta]')).toHaveAttribute('data-resposta', 'ok');
    await expect(w.locator('[data-resposta]')).toContainText('45 Hz');
    errors.expectClean();
  });

  test('the alarm page and the OEE calculator', async ({ page }) => {
    const errors = watchErrors(page);
    const alarms = await widget(page, SLUGS[8]!, 'A linha parou');
    await alarms.getByText('Hora (com milissegundos)').click();
    await expect(alarms.locator('tbody tr').first()).toContainText('acúmulo');
    const oee = page.locator('section.lw:has-text("O OEE de um turno")');
    await expect(oee.locator('[data-readout="oee"]')).toContainText('68,9 %');
    errors.expectClean();
  });

  test('the sorting workshop accepts the right defect', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Esteira de separação');
    await w.getByText('Chamado 1', { exact: true }).click();
    await w.getByRole('button', { name: /LED do sensor indutivo/ }).click();
    await expect(w.locator('[data-teste="leds-indutivo"]')).toContainText('nunca acende');
    await w.getByRole('combobox').selectOption('indutivo-npn');
    await w.getByRole('button', { name: 'Conferir' }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso.');
    errors.expectClean();
  });
});
