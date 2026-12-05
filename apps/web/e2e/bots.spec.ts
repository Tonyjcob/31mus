// Contra bots (H4 + H5): de Jugar a la mesa y una mano completa hasta el fin de mano.
import { expect, test } from '@playwright/test';

import { es } from '../src/i18n/es';
import { felt, nickname, playOneHand } from './table';

test('juega una mano completa contra bots y ve las cartas de los cuatro', async ({ page }) => {
  await page.goto('/jugar/bots');
  await page.getByRole('button', { name: es.play.start }).click();
  await expect(page).toHaveURL(/\/mesa\//);
  await expect(felt(page)).toBeVisible();
  await expect(page.getByText(await nickname(page)).first()).toBeVisible();

  await playOneHand(page);

  await expect(page.getByText(es.table.handOver).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: es.panel.recount })).toBeVisible();
  // Al acabar la mano se ven las cartas de todos, no solo las propias (D16).
  await expect(felt(page).getByLabel(/^Cartas de /)).toHaveCount(3);
});
