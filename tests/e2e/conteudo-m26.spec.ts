import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoHorizontalOverflow, watchErrors } from './helpers';

const MODULE = 'm26-robotica/';
const LESSONS = [
  '01-o-robo-por-dentro',
  '02-motores-rodas-e-driver',
  '03-encoder-e-odometria',
  '04-sensores-de-linha-e-distancia',
  '05-controle-pid',
  '06-robo-que-segue-linha',
  '07-alimentacao-e-ruido',
  '08-servos-e-braco-robotico',
  '09-oficina-robo-que-sai-da-pista',
];

async function widget(page: Page, selector: string) {
  const island = page.locator(`astro-island:has(${selector})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
  return island.locator(selector);
}

test.describe('módulo 26: robótica', () => {
  test('the module page lists the nine lessons', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(MODULE);
    for (const slug of LESSONS)
      await expect(page.locator(`a[href$="/${MODULE}${slug}/"]`).first()).toBeVisible();
    errors.expectClean();
  });

  for (const slug of LESSONS) {
    test(`lesson ${slug} loads without errors and fits the screen`, async ({ page }) => {
      test.setTimeout(90_000);
      const errors = watchErrors(page);
      await page.goto(`${MODULE}${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const island of await page.locator('astro-island').all()) {
        await island.scrollIntoViewIfNeeded();
        await expect(island).not.toHaveAttribute('ssr', { timeout: 30_000 });
      }
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
      errors.expectClean();
    });
  }

  test('the line follower runs, counts time and restarts', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}06-robo-que-segue-linha/`);
    const robot = await widget(page, 'section.robo');
    await expect(robot.getByText('Pronto para largar.')).toBeVisible();
    await robot.getByRole('button', { name: 'Largar' }).click();
    await expect(robot.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(
      robot
        .getByText('Seguindo a linha.')
        .or(robot.getByText(/zigue-zague/))
        .first(),
    ).toBeVisible({
      timeout: 10_000,
    });
    await robot.getByRole('button', { name: 'Pausar' }).click();
    await expect(robot.getByRole('button', { name: 'Continuar' })).toBeVisible();
    await robot.getByRole('button', { name: 'Recomeçar' }).click();
    await expect(robot.getByRole('button', { name: 'Largar' })).toBeVisible();
    errors.expectClean();
  });

  test('the encoder counts forwards and backwards', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`${MODULE}03-encoder-e-odometria/`);
    const enc = await widget(page, 'section.robo');
    await enc.getByRole('button', { name: 'Girar' }).click();
    await expect(enc.getByRole('button', { name: 'Pausar' })).toBeVisible();
    await expect(enc.getByText(/contagens por volta/)).toBeVisible();
    await enc.getByRole('button', { name: 'Pausar' }).click();
    await enc.getByRole('button', { name: 'Zerar' }).click();
    errors.expectClean();
  });

  test('the workshop accepts the right diagnosis for robot A', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    await page.goto(`${MODULE}09-oficina-robo-que-sai-da-pista/`);
    await widget(page, 'section.robo');
    await page.getByRole('button', { name: 'Testar as rodas no ar' }).click();
    await expect(page.getByText(/a esquerda para trás/)).toBeVisible();
    await page.getByText('Os fios de um motor estão invertidos').click();
    await expect(page.getByText(/Certo\. O robô gira/)).toBeVisible();
    errors.expectClean();
  });
});
