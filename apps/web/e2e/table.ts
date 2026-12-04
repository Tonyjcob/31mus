// Ayudas de las pruebas E2E: quién es cada navegador y cómo juega una mano sin pensar.
import { expect, type Page } from '@playwright/test';

import { es } from '../src/i18n/es';
import { IDENTITY_KEY } from '../src/net/identity';

/** Apodo de invitado de este navegador («Invitado 1234»), que la web guarda en `localStorage`. */
export async function nickname(page: Page): Promise<string> {
  const raw = await page.evaluate((key) => localStorage.getItem(key), IDENTITY_KEY);
  const { nickname: value } = JSON.parse(raw ?? '{}') as { nickname?: unknown };
  if (typeof value !== 'string') throw new Error('Este navegador aún no tiene identidad');
  return value;
}

export function felt(page: Page) {
  return page.getByRole('region', { name: es.table.felt });
}

/** Placa de un jugador (avatar, nombre y estado), junto al tapete. */
export function plate(page: Page, name: string) {
  return page.getByRole('group', { name, exact: true });
}

/**
 * Juega hasta el fin de la mano con lo más corto: corta el mus y pasa o no quiere en cada lance,
 * así nunca hace falta descartar. Solo pulsa botones que la web tiene activos (los legales).
 */
export async function playOneHand(page: Page): Promise<void> {
  const t = es.table.actions;
  const moves = [t.corto, t.paso, t.noQuiero, t.quiero];
  const actions = page.getByRole('group', { name: t.title });
  const nextHand = page.getByRole('timer', { name: /^Siguiente mano en/ });
  await expect(async () => {
    if (await nextHand.isVisible()) return;
    for (const name of moves) {
      const button = actions.getByRole('button', { name, exact: true, disabled: false });
      if ((await button.count()) > 0) {
        // Puede desaparecer entre contar y pulsar (el turno pasa): se reintenta en la vuelta siguiente.
        await button.click({ timeout: 1_000 }).catch(() => undefined);
        break;
      }
    }
    await expect(nextHand).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000, intervals: [100] });
}
