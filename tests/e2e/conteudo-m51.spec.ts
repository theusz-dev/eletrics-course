import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm51-seguranca-de-firmware/';
const SLUGS = [
  '01-modelo-de-ameacas',
  '02-criptografia-para-firmware',
  '03-boot-seguro',
  '04-guardar-chaves',
  '05-travar-depuracao-e-flash',
  '06-atualizacao-assinada',
  '07-falhas-de-memoria',
  '08-canais-laterais',
  '09-oficina-auditoria',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

test.describe('módulo 51: segurança de firmware', () => {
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

  test('mitigating the seven high risks fits the budget', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'A fechadura conectada');
    await expect(w.locator('[data-altos]')).toHaveText('7');
    for (const name of [
      /Desafio e resposta/,
      /Segredo único/,
      /duas etapas/,
      /TLS com certificado/,
      /Atualização assinada/,
      /Travar a depuração/,
      /Tirar o console/,
    ])
      await w.getByRole('checkbox', { name }).check();
    await expect(w.locator('[data-altos]')).toHaveText('0');
    await expect(w.locator('[data-pronto]')).toHaveAttribute('data-pronto', 'sim');
    errors.expectClean();
  });

  test('an attacker forges a CRC but not an HMAC', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'A mensagem com um bit trocado');
    await expect(w.locator('[data-veredito="crc"]')).toHaveAttribute('data-aceita', 'nao');
    await w.locator('label.lw__choice', { hasText: 'Atacante troca o bit' }).click();
    await expect(w.locator('[data-veredito="crc"]')).toHaveAttribute('data-aceita', 'sim');
    await expect(w.locator('[data-veredito="hmac"]')).toHaveAttribute('data-aceita', 'nao');
    errors.expectClean();
  });

  test('secure boot refuses a changed application', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'A cadeia de confiança no boot');
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'alterado');
    await w.getByRole('checkbox', { name: 'Boot seguro ligado' }).check();
    await expect(w.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'recusado');
    errors.expectClean();
  });

  test('level 1 blocks the flash and erases it on the way back', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'A placa diante de uma sonda');
    await w.getByRole('button', { name: 'Gravar o nível 1' }).click();
    await w.getByRole('button', { name: 'Ler a flash interna' }).click();
    await expect(w.locator('[data-efeito]')).toHaveAttribute('data-efeito', 'bloqueado');
    await w.getByRole('button', { name: 'Pedir a volta ao nível 0' }).click();
    await expect(w.locator('[data-efeito]')).toHaveAttribute('data-efeito', 'apagado');
    errors.expectClean();
  });

  test('anti-rollback blocks the old version', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'O portão da atualização');
    await w.getByRole('checkbox', { name: /anti-rollback/ }).check();
    await w.getByRole('button', { name: 'Enviar 1.3.2' }).click();
    await expect(w.locator('[data-decisao]')).toHaveAttribute('data-decisao', 'rollback');
    await w.getByRole('button', { name: 'Enviar 1.6.0' }).click();
    await expect(w.locator('[data-contador]')).toHaveText('4');
    errors.expectClean();
  });

  test('the canary stops the attacker line', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[6]!, 'O comando NOME e a pilha');
    await w.getByRole('button', { name: 'A linha do atacante' }).click();
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'executou');
    await w.getByRole('checkbox', { name: /canário/ }).check();
    await expect(w.locator('[data-desfecho]')).toHaveAttribute('data-desfecho', 'canario');
    errors.expectClean();
  });

  test('the timing attack finds the PIN until the compare is constant time', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'A senha que vaza pelo tempo');
    await w.getByRole('button', { name: 'Ataque automático pelo tempo' }).click();
    await expect(w.locator('[data-ataque]')).toHaveAttribute('data-ataque', 'acertou');
    await w.getByRole('checkbox', { name: 'Comparação em tempo constante' }).check();
    await w.getByRole('button', { name: 'Ataque automático pelo tempo' }).click();
    await expect(w.locator('[data-ataque]')).toHaveAttribute('data-ataque', 'errou');
    errors.expectClean();
  });

  test('marking the debug port as a problem counts as found', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'Auditoria da fechadura 1.4.0');
    const item = w.locator('[data-item="swd"]');
    await item.locator('label.lw__choice', { hasText: 'É um problema' }).click();
    await expect(item.locator('[data-resultado]')).toHaveAttribute('data-resultado', 'certo');
    await expect(w.locator('[data-achados]')).toHaveText('1 de 8');
    errors.expectClean();
  });
});
