import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BotCard, type PersonaLook } from './BotCard';
import { BotOption } from './BotOption';
import { SeatSlot } from './SeatSlot';

afterEach(cleanup);

const LOOK: PersonaLook = {
  initials: 'EA',
  color: 'var(--suit-bastos)',
  ink: 'light',
  style: 'Conservador',
  description: 'No se tira un farol ni a tiros.',
};
const BARS = { faroles: 1, envites: 2, ordagos: 1 };

/** Texto de los elementos que describen a `element` (`aria-describedby`). */
function description(element: HTMLElement): string {
  const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  return ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
}

describe('BotCard', () => {
  it('es un botón con el nombre del personaje, descrito por su texto y sus rasgos', () => {
    const onSelect = vi.fn();
    render(<BotCard name="El Abuelo" look={LOOK} bars={BARS} onSelect={onSelect} />);
    const card = screen.getByRole('button', { name: 'El Abuelo' });
    expect(card.getAttribute('aria-pressed')).toBe('false');
    expect(description(card)).toContain('No se tira un farol ni a tiros.');
    expect(description(card)).toContain('Faroles: 1 de 5.');
    expect(description(card)).toContain('Envites: 2 de 5.');
    fireEvent.click(card);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('elegida queda marcada', () => {
    render(<BotCard name="La Faraona" look={LOOK} bars={BARS} chosen />);
    expect(screen.getByRole('button', { name: 'La Faraona' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('sentada en la mesa dice su papel', () => {
    render(<BotCard name="El Pollo" look={LOOK} bars={BARS} seatedAs="Rival" />);
    expect(description(screen.getByRole('button', { name: 'El Pollo' }))).toContain('Rival');
  });
});

describe('BotOption', () => {
  it('es un botón marcable con su descripción', () => {
    const onSelect = vi.fn();
    render(
      <BotOption
        icon="azar"
        name="Al azar"
        description="Sale uno de los cuatro personajes."
        chosen
        onSelect={onSelect}
      />,
    );
    const option = screen.getByRole('button', { name: 'Al azar' });
    expect(option.getAttribute('aria-pressed')).toBe('true');
    expect(description(option)).toBe('Sale uno de los cuatro personajes.');
    fireEvent.click(option);
    expect(onSelect).toHaveBeenCalledOnce();
  });
});

describe('SeatSlot', () => {
  it('se nombra con el papel y el personaje, y ofrece cambiarlo', () => {
    const onSelect = vi.fn();
    render(
      <SeatSlot
        seatRole="Compañero"
        name="El Abuelo"
        portrait={{ initials: 'EA', color: 'var(--suit-bastos)', ink: 'light' }}
        onSelect={onSelect}
      />,
    );
    const slot = screen.getByRole('button', { name: 'Compañero: El Abuelo' });
    expect(slot.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText('Cambiar')).toBeDefined();
    fireEvent.click(slot);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('mientras se elige dice «Eligiendo…»', () => {
    render(<SeatSlot seatRole="Rival" name="Bot" portrait={{ icon: 'bot' }} choosing />);
    expect(screen.getByRole('button', { name: 'Rival: Bot' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByText('Eligiendo…')).toBeDefined();
  });

  it('en compacto enseña el papel encima', () => {
    render(<SeatSlot seatRole="Rival" name="Bot" portrait={{ icon: 'azar' }} compact />);
    expect(screen.getByRole('button', { name: 'Rival: Bot' })).toBeDefined();
    expect(screen.getByText('Rival')).toBeDefined();
    expect(screen.queryByText('Cambiar')).toBeNull();
  });
});
