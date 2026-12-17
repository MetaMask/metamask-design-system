import { resolveClassName } from './resolve-class-name';

describe('resolveClassName', () => {
  it('joins base and extras in the order given', () => {
    expect(resolveClassName('px-2', 'mt-1', 'mt-4')).toBe('px-2 mt-1 mt-4');
  });

  it('joins base and a single extra', () => {
    expect(resolveClassName('px-2', 'mt-4')).toBe('px-2 mt-4');
  });

  it('skips empty parts', () => {
    expect(resolveClassName('', undefined, 'mt-4')).toBe('mt-4');
  });

  it('returns base when no extras are provided', () => {
    expect(resolveClassName('px-2')).toBe('px-2');
  });

  it('returns base when extra is undefined', () => {
    expect(resolveClassName('px-2', undefined)).toBe('px-2');
  });

  it('returns base when extra is empty string', () => {
    expect(resolveClassName('px-2', '')).toBe('px-2');
  });
});
