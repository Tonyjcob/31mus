// Sala privada (DoD de H5): uno la crea, el otro entra con el código y se sienta, la partida empieza
// sola, juegan una mano y un tercero entra a mirar con el mismo código.
import { expect, test } from '@playwright/test';

import { es } from '../src/i18n/es';
import { felt, nickname, plate, playOneHand } from './table';

test('sala privada: unirse con el código, llenarla, jugar y entrar a mirar', async ({
  browser,
}) => {
  // Cada página nueva va en su propio contexto: otro `localStorage`, otra identidad.
  const host = await browser.newPage();
  await host.goto('/jugar/casual');
  await host.getByText(es.create.modes.duo_vs_bots.name, { exact: true }).click();
  await host.getByText(es.create.private, { exact: true }).click();
  await host.getByRole('button', { name: es.create.submit }).click();

  await expect(host.getByRole('heading', { level: 1, name: es.waiting.title })).toBeVisible();
  await expect(host.getByText(es.waiting.missing(1))).toBeVisible();
  const codeCard = host.getByRole('region', { name: es.waiting.code });
  const code = (await codeCard.getByText(/^[A-Z0-9]{6}$/).textContent()) ?? '';
  const hostName = await nickname(host);

  const friend = await browser.newPage();
  await friend.goto('/jugar/casual');
  await friend.getByLabel(es.join.title).fill(code);
  await friend.getByRole('button', { name: es.join.submit }).click();
  await expect(friend.getByRole('heading', { level: 1, name: es.waiting.title })).toBeVisible();
  await friend.getByRole('button', { name: es.waiting.sitAt(es.waiting.pairOf(hostName)) }).click();

  // Con los dos sentados empieza sola (CLAUDE.md §7): los dos ven la mesa y al otro en ella.
  const friendName = await nickname(friend);
  await expect(felt(host)).toBeVisible();
  await expect(felt(friend)).toBeVisible();
  await expect(plate(host, friendName)).toBeVisible();
  await expect(plate(friend, hostName)).toBeVisible();

  // Con la partida en marcha, el mismo código deja entrar a mirar (CLAUDE.md §7).
  const watcher = await browser.newPage();
  await watcher.goto('/jugar/casual');
  await watcher.getByLabel(es.join.title).fill(code);
  await watcher.getByRole('button', { name: es.join.submit }).click();
  await expect(watcher.getByText(es.spectators.watching)).toBeVisible();
  await expect(plate(watcher, hostName)).toBeVisible();

  // Los dos juegan la mano a la vez; el espectador ve llegar el fin de mano.
  await Promise.all([playOneHand(host), playOneHand(friend)]);
  await expect(watcher.getByText(es.table.handOver).first()).toBeVisible();
});
