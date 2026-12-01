import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { HandScore, Scoreboard, amarracosOf } from './Scoreboard';

afterEach(cleanup);

describe('amarracosOf', () => {
  it('cuenta amarracos de 5 y piedras de 1', () => {
    expect(amarracosOf(27)).toEqual({ amarracos: 5, piedras: 2 });
    expect(amarracosOf(40)).toEqual({ amarracos: 8, piedras: 0 });
    expect(amarracosOf(3)).toEqual({ amarracos: 0, piedras: 3 });
    expect(amarracosOf(0)).toEqual({ amarracos: 0, piedras: 0 });
  });
});

describe('Scoreboard', () => {
  it('se lee como «Nosotros 27, ellos 35» con los juegos ganados', () => {
    render(<Scoreboard scores={[27, 35]} gamesWon={[1, 0]} gameNumber={2} mode="Contra bots" />);
    const board = screen.getByRole('region', { name: 'Marcador' });
    expect(
      within(board).getByText('Nosotros 27, ellos 35. Juegos ganados: nosotros 1, ellos 0.'),
    ).toBeDefined();
    expect(within(board).getByText('Contra bots')).toBeDefined();
    expect(within(board).getByText('Juego 2 de 3, a 40')).toBeDefined();
  });

  it('en compacto también da los tantos y el juego', () => {
    render(
      <Scoreboard scores={[3, 0]} gamesWon={[0, 0]} gameNumber={1} mode="Contra bots" compact />,
    );
    const board = screen.getByRole('region', { name: 'Marcador' });
    expect(within(board).getByText('Nosotros 3, ellos 0')).toBeDefined();
    expect(within(board).getByText('Juego 1 de 3 · a 40')).toBeDefined();
  });
});

describe('HandScore', () => {
  it('dice cuánto tenía cada pareja y cuánto tiene', () => {
    render(<HandScore before={[27, 35]} after={[35, 37]} />);
    const board = screen.getByRole('region', { name: 'Tantos de la mano' });
    expect(within(board).getByText('Nosotros: de 27 a 35')).toBeDefined();
    expect(within(board).getByText('Ellos: de 35 a 37')).toBeDefined();
  });
});
