// Utilidades para componer textos en español.

export const n = (value: number) => String(value);

/** «a», «a y b», «a, b y c». */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items.at(-1) ?? ''}`;
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
