import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm32-ia-em-microcontroladores/';
const SLUGS = [
  '01-ia-dentro-do-chip',
  '02-o-neuronio-artificial',
  '03-como-uma-rede-aprende',
  '04-do-sensor-ao-dado',
  '05-reconhecer-gestos',
  '06-reconhecer-palavras',
  '07-reconhecer-imagens',
  '08-caber-no-chip-e-na-bateria',
  '09-detectar-defeitos-em-motores',
  '10-oficina-luz-por-voz',
];

async function widget(page: Page, slug: string, title: string) {
  await page.goto(`${MODULE}${slug}/`);
  const island = page.locator(`astro-island:has(section.lw:has-text("${title}"))`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator('section.lw');
}

/** Sets a range input and fires the events React listens to. */
async function slide(w: ReturnType<Page['locator']>, label: string, value: number) {
  const input = w.locator('label', { hasText: label }).locator('input[type="range"]');
  await input.evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

test.describe('módulo 32: inteligência artificial em microcontroladores', () => {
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

  test('the person detector does not fit the 8-bit board', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[0]!, 'Cabe no microcontrolador');
    await expect(w.locator('[data-cabe]')).toHaveAttribute('data-cabe', 'cabe');
    await w.getByRole('combobox', { name: 'Placa' }).selectOption('avr');
    await expect(w.locator('[data-cabe]')).toHaveAttribute('data-cabe', 'flash');
    await w.getByRole('combobox', { name: 'Tarefa' }).selectOption('anomalia');
    await expect(w.locator('[data-cabe]')).toHaveAttribute('data-cabe', 'cabe');
    errors.expectClean();
  });

  test('the neuron separates every movement with the right weights', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[1]!, 'Separe as quedas');
    await expect(w.locator('[data-acertos]')).toHaveText('35 de 40');
    await slide(w, 'Peso do tempo parado', 0.2);
    await slide(w, 'Viés', -3.75);
    await expect(w.locator('[data-acertos]')).toHaveText('40 de 40');
    errors.expectClean();
  });

  test('the network learns when trained', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[2]!, 'Treine uma rede');
    await w.getByRole('button', { name: 'Treinar 2.000 épocas' }).click();
    await expect(w.locator('[data-epocas]')).toHaveText('2.000');
    await expect(w.locator('div[role="status"]')).toContainText('Aprendeu');
    errors.expectClean();
  });

  test('slow sampling makes the shake look slow', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[3]!, 'O que cabe numa janela');
    await expect(w.locator('[data-numeros]')).toHaveText('300');
    await w.getByRole('combobox', { name: 'Taxa de amostragem' }).selectOption('6');
    await expect(w.locator('div[role="status"]')).toContainText('Amostragem lenta demais');
    errors.expectClean();
  });

  test('the turned sensor breaks the gesture model', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[4]!, 'Faça um gesto');
    await expect(w.locator('[data-acerto]')).toHaveAttribute('data-acerto', '100');
    await w.getByLabel('Sensor montado girado 90°').check();
    await expect(w.locator('[data-acerto]')).toHaveAttribute('data-acerto', '25');
    errors.expectClean();
  });

  test('confirmation cuts the false activations', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[5]!, 'Acenda a luz só quando');
    await expect(w.locator('[data-falsas]')).toHaveText('70');
    await slide(w, 'Limiar de confiança', 0.6);
    await w.getByLabel('Exigir duas janelas seguidas').check();
    await expect(w.locator('[data-falsas]')).toHaveText('2');
    errors.expectClean();
  });

  test('the Wi-Fi drains the battery', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[7]!, 'Encolha o modelo');
    await expect(w.locator('[data-duracao]')).toHaveText('3,9 anos');
    await w.getByRole('combobox', { name: 'Wi-Fi' }).selectOption('tudo');
    await expect(w.locator('[data-duracao]')).toHaveText('27 dias');
    errors.expectClean();
  });

  test('a worn bearing raises the alarm', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[8]!, 'O motor da bomba');
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'normal');
    await w.getByRole('combobox', { name: 'Condição do motor' }).selectOption('rolamento');
    await expect(w.locator('[data-veredito]')).toHaveAttribute('data-veredito', 'alarme');
    errors.expectClean();
  });

  test('the voice light workshop accepts the right fault', async ({ page }) => {
    const errors = watchErrors(page);
    const w = await widget(page, SLUGS[9]!, 'Sete luzes por voz');
    await w.getByText('Projeto 2', { exact: true }).click();
    await w.getByRole('button', { name: /monitor serial/ }).click();
    await expect(w.locator('[data-verificacao="serial"]')).toContainText('brownout');
    await w.getByRole('combobox').selectOption('fonte-fraca');
    await w.getByRole('button', { name: 'Conferir', exact: true }).click();
    await expect(w.locator('div[role="status"]')).toContainText('Isso, com 1 verificação');
    errors.expectClean();
  });
});
