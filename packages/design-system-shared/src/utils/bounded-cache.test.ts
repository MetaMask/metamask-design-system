import { createBoundedCache } from './bounded-cache';

describe('createBoundedCache', () => {
  it('returns stored values', () => {
    const cache = createBoundedCache<string, string>(2);

    cache.set('a', 'first');

    expect(cache.get('a')).toBe('first');
    expect(cache.get('missing')).toBeUndefined();
  });

  it('evicts the oldest entry when the cache exceeds its limit', () => {
    const cache = createBoundedCache<string, string>(2);

    cache.set('a', 'first');
    cache.set('b', 'second');
    cache.set('c', 'third');

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('second');
    expect(cache.get('c')).toBe('third');
    expect(cache.size()).toBe(2);
  });

  it('does not refresh insertion order on reads', () => {
    const cache = createBoundedCache<string, string>(2);

    cache.set('a', 'first');
    cache.set('b', 'second');
    cache.get('a');
    cache.set('c', 'third');

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('second');
    expect(cache.get('c')).toBe('third');
  });

  it('keeps insertion order when updating an existing key', () => {
    const cache = createBoundedCache<string, string>(2);

    cache.set('a', 'first');
    cache.set('b', 'second');
    cache.set('a', 'updated');

    expect(cache.get('a')).toBe('updated');
    expect(cache.size()).toBe(2);

    cache.set('c', 'third');

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('second');
    expect(cache.get('c')).toBe('third');
  });

  it('clears all entries', () => {
    const cache = createBoundedCache<string, string>(2);

    cache.set('a', 'first');
    cache.clear();

    expect(cache.get('a')).toBeUndefined();
    expect(cache.size()).toBe(0);
  });

  it('retains at least one entry', () => {
    const cache = createBoundedCache<string, string>(0);

    cache.set('a', 'first');
    cache.set('b', 'second');

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('second');
    expect(cache.size()).toBe(1);
  });
});
