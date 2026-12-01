/** Une clases de CSS Modules, saltándose las vacías (`styles.x` puede no existir). */
export function cx(...classes: readonly (string | false | null | undefined)[]): string {
  return classes.filter((c): c is string => typeof c === 'string' && c !== '').join(' ');
}
