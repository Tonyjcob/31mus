import { describe, expect, it } from 'vitest';

import { PERSONAS } from '../../testing/fixtures';
import { initialsOf, lookOf } from './persona-looks';

describe('aspecto de los personajes', () => {
  it('los cuatro de Penpot llevan sus iniciales, su color de palo y su frase', () => {
    const abuelo = PERSONAS.find((p) => p.id === 'abuelo');
    expect(abuelo && lookOf(abuelo)).toEqual({
      initials: 'EA',
      color: 'var(--suit-bastos)',
      ink: 'light',
      style: 'Conservador',
      description: 'No se tira un farol ni a tiros. Si envida, tiene jugada.',
    });
  });

  it('sobre el oro de El Pollo las iniciales van en tinta oscura', () => {
    const pollo = PERSONAS.find((p) => p.id === 'pollo');
    expect(pollo && lookOf(pollo).ink).toBe('dark');
  });

  it('uno desconocido se pinta con sus iniciales, color neutro y la descripción del servidor', () => {
    const look = lookOf({
      id: 'nuevo',
      name: 'tío Paco',
      description: 'Recién llegado.',
      neutral: false,
      bars: { faroles: 1, envites: 1, ordagos: 1 },
    });
    expect(look).toEqual({
      initials: 'TP',
      color: 'var(--action-secondary)',
      ink: 'light',
      style: '',
      description: 'Recién llegado.',
    });
    expect(initialsOf('  Doña   Rosario  ')).toBe('DR');
  });
});
