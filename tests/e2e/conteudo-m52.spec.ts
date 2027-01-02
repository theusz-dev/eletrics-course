import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm52-engenharia-reversa/';
const SLUGS = [
  '01-para-que-serve-e-o-limite',
  '02-reconhecer-a-placa',
  '03-achar-as-portas-de-depuracao',
  '04-ler-a-flash',
  '05-ghidra',
  '06-recuperar-logica-e-protocolos',
  '07-comparar-versoes',
  '08-oficina-placa-sem-documentacao',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

async function send(w: ReturnType<Page['locator']>, line: string) {
  const input = w.getByRole('textbox', { name: 'Linha para enviar pela serial' });
  await input.fill(line);
  await input.press('Enter');
}

test.describe('módulo 52: engenharia reversa de firmware', () => {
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

  test('the neighbor router case is a no', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Pode ou não pode?');
    const caso = w.locator('[data-caso="roteador-vizinho"]');
    await caso.locator('label.lw__choice', { hasText: 'Não pode' }).click();
    await expect(caso.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'certo');
    errors.expectClean();
  });

  test('the flash chip is identified from its marking', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Mapeie a placa');
    await w.locator('[data-peca="U2"]').click();
    await expect(w.locator('[data-marcacao]')).toHaveText('25Q32JVSIQ');
    await w.locator('label.lw__choice', { hasText: 'Memória flash SPI' }).click();
    await expect(w.locator('[data-identificacao]')).toHaveAttribute('data-identificacao', 'certo');
    await expect(w.locator('[data-identificadas]')).toContainText('1 de 9');
    errors.expectClean();
  });

  test('the boot message decodes only at 115.200 bit/s', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Ache a serial nos pads J3');
    await w.getByRole('button', { name: /^J3\s*3$/ }).click();
    await w.getByRole('combobox', { name: 'Instrumento' }).selectOption('analisador');
    await expect(w.locator('[data-pulso]')).toHaveText('8,68 µs');
    await expect(w.locator('[data-decodificado]')).not.toContainText('CTRL-4');
    await w.getByRole('combobox', { name: 'Velocidade do terminal' }).selectOption('115200');
    await expect(w.locator('[data-decodificado]')).toContainText('CTRL-4 v1.3');
    await expect(w.locator('[data-erros]')).toHaveText('Erros de quadro: 0');
    errors.expectClean();
  });

  test('the update slot is found by its entropy and header', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'O que há dentro dos 4 MB');
    await w.getByRole('button', { name: /^Bloco 1,/ }).click();
    await expect(w.locator('[data-bloco]')).toHaveText('0x010000');
    await expect(w.getByLabel('Primeiros 64 bytes do bloco')).toContainText('CT4F');
    await w
      .getByRole('combobox', { name: 'Conteúdo do bloco 1', exact: true })
      .selectOption('firmware');
    await expect(w.locator('[data-classificados]')).toHaveAttribute('data-classificados', '1');
    errors.expectClean();
  });

  test('only the flash base makes the vectors land in the image', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Do binário cru às funções');
    await expect(w.locator('[data-carga]')).toHaveAttribute('data-carga', 'errada');
    await w.locator('label.lw__choice', { hasText: '0x08000000' }).click();
    await expect(w.locator('[data-carga]')).toHaveAttribute('data-carga', 'certa');
    await w
      .getByRole('combobox', { name: 'Registrador em 0x40011008' })
      .selectOption({ label: 'USART1->BRR' });
    await expect(w.getByText(/Certo\. USART1 começa/)).toBeVisible();
    errors.expectClean();
  });

  test('the board rejects PWM 101 and forgets AJUDA', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Reconstrua o protocolo da serial');
    await send(w, 'AJUDA');
    await send(w, 'PWM 1 101');
    await expect(w.locator('[data-terminal]')).toContainText('ERRO comando desconhecido');
    await expect(w.locator('[data-terminal]')).toContainText('ERRO valor invalido');
    await w.getByRole('textbox', { name: 'Qual o maior valor aceito pelo PWM?' }).fill('100');
    await expect(w.locator('[data-confirmados]')).toHaveAttribute('data-confirmados', '1');
    errors.expectClean();
  });

  test('the function diff finds the one real change', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O que mudou da 1.3 para a 1.4?');
    await expect(w.locator('[data-bytes-diferentes]')).toBeVisible();
    await w.locator('label.lw__choice', { hasText: 'Função a função' }).click();
    await expect(w.locator('[data-estado="mudou"]')).toHaveCount(1);
    await w.getByRole('button', { name: 'parser_receber_byte' }).click();
    await expect(w.locator('[data-aberta]')).toContainText('0x1f < DAT_20000044');
    errors.expectClean();
  });

  test('the logger talks at 57.600 bit/s and the report fills in', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Investigação: a placa LOGGER-T4');
    await w.getByRole('combobox', { name: 'Velocidade do terminal' }).selectOption('57600');
    await expect(w.locator('[data-boot]')).toContainText('LOGGER-T4 fw 0.9');
    await send(w, 'INTERVALO 3601');
    await expect(w.locator('[data-terminal]')).toContainText('ERRO faixa');
    await w.getByRole('textbox', { name: 'Baud rate' }).fill('57600');
    await expect(w.locator('[data-relatorio]')).toContainText('57.600 bit/s, 8N1');
    errors.expectClean();
  });
});
