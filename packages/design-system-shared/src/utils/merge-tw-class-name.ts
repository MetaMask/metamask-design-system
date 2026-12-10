/**
 * Appends optional Tailwind classes to a component-owned base class string.
 *
 * When `extra` is absent or empty, returns `base` without trailing whitespace.
 *
 * @param base - Required component-owned classes (defaults, layout, state styling)
 * @param extra - Optional classes to append (slot props or variant styling)
 * @returns The merged class string
 *
 * @example
 * mergeTwClassName('bg-background-muted', 'rounded-lg')
 * Returns: 'bg-background-muted rounded-lg'
 *
 * @example
 * mergeTwClassName('px-2', undefined)
 * Returns: 'px-2'
 */
export const mergeTwClassName = (base: string, extra?: string): string =>
  extra ? `${base} ${extra}` : base;

/**
 * Joins component classes with any number of extra classes in a fixed order:
 * base first, then extras in the order given. Later classes win, so extras
 * override the base on conflicts. Pass consumer `className` last so it wins.
 *
 * @param base - Component-owned classes
 * @param extra - Optional classes to append; empty strings and `undefined` are skipped
 * @returns The merged class string
 *
 * @example
 * resolveClassName('px-2', 'mt-1', 'mt-4')
 * Returns: 'px-2 mt-1 mt-4'
 */
export function resolveClassName(
  base: string,
  ...extra: (string | undefined)[]
): string {
  return [base, ...extra].filter(Boolean).join(' ');
}
