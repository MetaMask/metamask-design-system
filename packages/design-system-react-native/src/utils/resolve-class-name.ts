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
