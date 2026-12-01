import { describe, expect, it } from 'vitest';

import { PERSONAS } from '../../testing/fixtures';
import { initialsOf, lookOf } from './persona-looks';

describe('aspecto de los personajes', () => {
  it('los cuatro de Penpot llevan sus iniciales, su color de palo y su frase', () => {
    const abuelo = PERSONAS.find((p) => p.id === 'abuelo');
    expect(abuelo && lookOf(abuelo)).toEqual({
      initials: 'EA',
      color: 'var(--suit-bastos)',
      style: 'Conservador',
      description: 'No se tira un farol ni a tiros. Si envida, tiene jugada.',
    });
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
      style: '',
      description: 'Recién llegado.',
    });
    expect(initialsOf('  Doña   Rosario  ')).toBe('DR');
  });
});
