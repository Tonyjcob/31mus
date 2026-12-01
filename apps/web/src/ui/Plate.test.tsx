import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { initialOf } from './Avatar';
import { Chip } from './Chip';
import { Plate, SidePlate, formatClock } from './Plate';

afterEach(cleanup);

describe('formatClock', () => {
  it('pinta minutos y segundos, redondeando hacia arriba y sin negativos', () => {
    expect(formatClock(19)).toBe('0:19');
    expect(formatClock(18.2)).toBe('0:19');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('initialOf', () => {
  it('toma la primera letra en mayúscula', () => {
    expect(initialOf('  lucía')).toBe('L');
    expect(initialOf('')).toBe('?');
  });
});

describe('Plate', () => {
  it('en turno dice «En turno» y lleva la cuenta atrás', () => {
    render(<Plate name="Carlos" side="nosotros" layout="desktop" state="turn" seconds={19} />);
    const plate = screen.getByRole('group', { name: 'Carlos' });
    expect(within(plate).getByText('En turno')).toBeDefined();
    const timer = within(plate).getByRole('timer', { name: 'Quedan 19 segundos' });
    expect(timer.textContent).toBe('0:19');
  });

  it('sin turno no lo anuncia y sin segundos no hay reloj', () => {
    render(<Plate name="Marta" side="ellos" layout="mobile" subtitle="1200" />);
    const plate = screen.getByRole('group', { name: 'Marta' });
    expect(within(plate).queryByText('En turno')).toBeNull();
    expect(within(plate).queryByRole('timer')).toBeNull();
    expect(within(plate).getByText('1200')).toBeDefined();
  });

  it('con un segundo lo dice en singular', () => {
    render(<Plate name="Lucía" side="ellos" layout="mobile" state="turn" seconds={1} />);
    expect(screen.getByRole('timer', { name: 'Queda 1 segundo' })).toBeDefined();
  });

  it('en estado Bot avisa de que juega un bot en su lugar', () => {
    render(<Plate name="Lucía" side="ellos" layout="desktop" state="bot" seconds={30} />);
    const plate = screen.getByRole('group', { name: 'Lucía' });
    expect(within(plate).getByText('Bot')).toBeDefined();
    expect(within(plate).getByText('Juega un bot en su lugar')).toBeDefined();
  });

  it('lleva la etiqueta de mano y las que se le pasen', () => {
    render(
      <Plate name="Antonio" side="nosotros" layout="desktop" mano tags={<Chip>Listo</Chip>} />,
    );
    const plate = screen.getByRole('group', { name: 'Antonio' });
    expect(within(plate).getByText('Mano')).toBeDefined();
    expect(within(plate).getByText('Listo')).toBeDefined();
  });
});

describe('SidePlate', () => {
  it('pone «Bot» en lugar del subtítulo', () => {
    render(<SidePlate name="Marta" side="ellos" state="bot" subtitle="1200" seconds={30} />);
    const plate = screen.getByRole('group', { name: 'Marta' });
    expect(within(plate).getByText('Bot')).toBeDefined();
    expect(within(plate).queryByText('1200')).toBeNull();
  });

  it('sin bot enseña el subtítulo', () => {
    render(<SidePlate name="Carlos" side="ellos" subtitle="1250" />);
    expect(within(screen.getByRole('group', { name: 'Carlos' })).getByText('1250')).toBeDefined();
  });
});
