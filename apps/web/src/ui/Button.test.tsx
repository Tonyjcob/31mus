import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AmountPicker } from './AmountPicker';
import { Button } from './Button';
import { Canto } from './Canto';
import { Chip, ManoTag } from './Chip';

afterEach(cleanup);

describe('Button', () => {
  it('es un botón nativo que no envía formularios salvo que se le pida', () => {
    const onClick = vi.fn();
    render(
      <Button variant="ordago" size="L" icon="jugar" onClick={onClick}>
        ¡Órdago!
      </Button>,
    );
    const button = screen.getByRole('button', { name: '¡Órdago!' });
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('desactivado no responde', () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Mus
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mus' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('puede enviar un formulario', () => {
    render(
      <Button variant="secondary" type="submit">
        Enviar
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Enviar' }).getAttribute('type')).toBe('submit');
  });
});

describe('AmountPicker', () => {
  function renderPicker(value: number, onChange = vi.fn()) {
    render(<AmountPicker label="Cantidad" value={value} min={2} max={5} onChange={onChange} />);
    return {
      less: screen.getByRole('button', { name: 'Bajar' }),
      more: screen.getByRole('button', { name: 'Subir' }),
      onChange,
    };
  }

  it('sube y baja de uno en uno', () => {
    const { less, more, onChange } = renderPicker(3);
    expect(screen.getByRole('group', { name: 'Cantidad' }).textContent).toContain('3');
    fireEvent.click(more);
    fireEvent.click(less);
    expect(onChange.mock.calls).toEqual([[4], [2]]);
  });

  it('no baja del mínimo', () => {
    const { less, more } = renderPicker(2);
    expect(less).toHaveProperty('disabled', true);
    expect(more).toHaveProperty('disabled', false);
  });

  it('no pasa del máximo', () => {
    const { less, more } = renderPicker(5);
    expect(more).toHaveProperty('disabled', true);
    expect(less).toHaveProperty('disabled', false);
  });

  it('desactivado no deja cambiar nada', () => {
    render(<AmountPicker label="Cantidad" value={3} min={2} max={5} onChange={vi.fn()} disabled />);
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveProperty('disabled', true);
    }
  });
});

describe('etiquetas y canto', () => {
  it('pintan su texto', () => {
    render(
      <>
        <ManoTag />
        <Chip>Listo</Chip>
        <Chip size="L">Rival</Chip>
        <Canto side="ellos" text="Envido 5" />
      </>,
    );
    expect(screen.getByText('Mano')).toBeDefined();
    expect(screen.getByText('Listo')).toBeDefined();
    expect(screen.getByText('Rival')).toBeDefined();
    expect(screen.getByText('Envido 5')).toBeDefined();
  });
});
