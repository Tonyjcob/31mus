import { describe, expect, it } from 'vitest';

import { buildCss, cssVar, cssVariables, kebab, penpot, type PenpotExport } from './index.js';

const vars = cssVariables(penpot);

function declared(css: string): string[] {
  return [...css.matchAll(/^\s+(--[a-z0-9-]+):/gm)].map((m) => m[1] ?? '');
}

function withFile(patch: Partial<PenpotExport>): PenpotExport {
  return { ...penpot, ...patch };
}

describe('tokens.css', () => {
  it('declara una variable por token, dos por estilo de texto y una por efecto, sin sobrar ninguna', () => {
    const names = declared(buildCss(penpot));
    const expected = [
      ...penpot.tokens.map((t) => `--${kebab(t.name)}`),
      ...penpot.typography.flatMap((s) => [
        `--type-${kebab(s.name)}`,
        `--type-${kebab(s.name)}-tracking`,
      ]),
      ...penpot.effects.map((e) => `--${kebab(e.name)}`),
    ];
    expect(names).toEqual(expected);
    expect(new Set(names).size).toBe(names.length);
  });

  it('conserva los valores de Penpot', () => {
    expect(vars.get('--bg-app')).toBe('#121614');
    expect(vars.get('--action-primary')).toBe('#F2B53A');
    expect(vars.get('--text-tertiary')).toBe('#8D978F');
    expect(vars.get('--space-16')).toBe('16px');
    expect(vars.get('--radius-pill')).toBe('999px');
    expect(vars.get('--font-display')).toBe(
      '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif',
    );
  });

  it('cada color es hexadecimal de 6 cifras', () => {
    for (const token of penpot.tokens.filter((t) => t.type === 'color')) {
      expect(vars.get(`--${kebab(token.name)}`)).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('los estilos de texto usan la variable de su familia', () => {
    expect(vars.get('--type-display-xl')).toBe('800 48px/1.083 var(--font-display)');
    expect(vars.get('--type-display-xl-tracking')).toBe('-0.48px');
    expect(vars.get('--type-ui-body-strong')).toBe('600 15px/1.467 var(--font-ui)');
    expect(vars.get('--type-ui-body-strong-tracking')).toBe('0');
  });

  it('las sombras resuelven las referencias de color', () => {
    expect(vars.get('--elevation-card')).toBe('0 3px 6px 0 rgb(0 0 0 / 0.35)');
    expect(vars.get('--felt-inner')).toBe('inset 0 0 40px 0 rgb(0 0 0 / 0.45)');
    expect(vars.get('--volume-primary-l')).toBe(
      '0 5px 0 0 var(--action-primary-shade), inset 0 1px 0 0 rgb(255 255 255 / 0.18)',
    );
  });

  it('empieza por la cabecera de origen y envuelve todo en :root', () => {
    const css = buildCss(penpot);
    expect(css.split('\n')[0]).toContain('31mus/Oscuro, exportado de Penpot el 2026-11-30');
    expect(css).toMatch(/:root \{\n[\s\S]+\n\}\n$/);
  });
});

describe('errores del JSON', () => {
  it('rechaza colores, medidas y tipos que no sabe convertir', () => {
    expect(() =>
      cssVariables(withFile({ tokens: [{ name: 'bg.app', type: 'color', value: 'rojo' }] })),
    ).toThrow('Color no válido');
    expect(() =>
      cssVariables(withFile({ tokens: [{ name: 'space.4', type: 'spacing', value: '4rem' }] })),
    ).toThrow('Medida no válida');
    expect(() =>
      cssVariables(withFile({ tokens: [{ name: 'o.x', type: 'opacity', value: '0.5' }] })),
    ).toThrow('sin conversión');
  });

  it('rechaza nombres repetidos, fuentes sin token y referencias rotas', () => {
    const token = { name: 'bg.app', type: 'color', value: '#121614' };
    expect(() => cssVariables(withFile({ tokens: [token, token] }))).toThrow('repetida');
    expect(() => cssVariables(withFile({ tokens: [token] }))).toThrow('fuente sin token');
    const broken = {
      name: 'volume.x',
      from: 'prueba',
      layers: [{ x: 0, y: 1, blur: 0, spread: 0, color: '{no.existe}', opacity: 1 }],
    };
    expect(() => cssVariables(withFile({ effects: [broken] }))).toThrow('no existe');
  });
});

describe('cssVar', () => {
  it('devuelve la variable de un token conocido y lanza con uno desconocido', () => {
    expect(cssVar('bg.app')).toBe('var(--bg-app)');
    expect(cssVar('UI/Body')).toBe('var(--type-ui-body)');
    expect(() => cssVar('bg.inventado')).toThrow('Token desconocido');
  });
});
