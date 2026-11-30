import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Card, cardName } from './Card';
import { CardBack } from './CardBack';

afterEach(cleanup);

describe('Card', () => {
  it('se lee con el nombre de la carta y muestra su número en las dos esquinas', () => {
    render(<Card card="oros-12" size="M" />);
    const card = screen.getByRole('img', { name: 'Rey de oros' });
    expect(within(card).getAllByText('12')).toHaveLength(2);
  });

  it('el tamaño S lleva un solo índice', () => {
    render(<Card card="bastos-5" size="S" />);
    const card = screen.getByRole('img', { name: 'Cinco de bastos' });
    expect(within(card).getAllByText('5')).toHaveLength(1);
  });

  it.each(['oros', 'copas', 'espadas', 'bastos'] as const)('pinta la pinta de %s', (suit) => {
    render(<Card card={`${suit}-7`} size="M" />);
    const card = screen.getByRole('img', { name: `Siete de ${suit}` });
    expect(card.querySelectorAll('svg')).toHaveLength(2);
  });

  it('nombra ases, figuras y el resto de cartas en español', () => {
    expect(cardName('copas-1')).toBe('As de copas');
    expect(cardName('espadas-10')).toBe('Sota de espadas');
    expect(cardName('bastos-11')).toBe('Caballo de bastos');
    expect(cardName('oros-3')).toBe('Tres de oros');
  });

  it('elegida sigue siendo la misma carta para el lector de pantalla', () => {
    render(<Card card="espadas-11" size="L" selected />);
    expect(screen.getByRole('img', { name: 'Caballo de espadas' })).toBeDefined();
  });
});

describe('CardBack', () => {
  it.each(['XS', 'S', 'M'] as const)('el reverso %s se lee como «Carta tapada»', (size) => {
    render(<CardBack size={size} />);
    expect(screen.getByRole('img', { name: 'Carta tapada' })).toBeDefined();
  });
});
