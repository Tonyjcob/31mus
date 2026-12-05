// Espectador (H5): mira una partida desde Partidas en curso y ve la pausa cuando el jugador se va.
import { expect, test } from '@playwright/test';

import { es } from '../src/i18n/es';
import { felt, nickname, plate } from './table';

test('mira una partida desde el listado y ve la pausa cuando el jugador se va', async ({
  browser,
}) => {
  const player = await browser.newPage();
  await player.goto('/jugar/bots');
  await player.getByRole('button', { name: es.play.start }).click();
  await expect(felt(player)).toBeVisible();
  const playerName = await nickname(player);

  const watcher = await browser.newPage();
  await watcher.goto('/partidas');
  // La pareja del jugador es la del asiento 0: «Mirar Invitado 1234 y El Abuelo contra …».
  await watcher
    .getByRole('button', { name: new RegExp(`^${es.list.watch} ${playerName} y `) })
    .click();

  await expect(watcher.getByText(es.spectators.watching)).toBeVisible();
  await expect(watcher.getByRole('group', { name: es.table.actions.title })).toHaveCount(0);
  await expect(player.getByRole('tab', { name: es.panel.spectatorsTab(1) })).toBeVisible();

  await player.getByRole('button', { name: es.panel.leave }).click();
  await expect(player).toHaveURL(/\/$/);

  // Sin humanos conectados la mesa se para y se cierra al rato (D20).
  await expect(watcher.getByText(es.pause.title)).toBeVisible();
  await expect(watcher.getByRole('timer')).toBeVisible();
  await expect(plate(watcher, playerName)).toContainText(es.plate.disconnected);
});
