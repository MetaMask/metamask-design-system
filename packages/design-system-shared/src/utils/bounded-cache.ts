/**
 * A size-bounded cache with insertion-order eviction.
 *
 * Reads do not change eviction order, so hot entries still age out once the
 * cache reaches `maxEntries`. This keeps memory predictable for caches whose
 * values are large (for example generated image data URIs).
 */
export type BoundedCache<K, V> = {
  /**
   * Returns the cached value for `key`, or `undefined` when absent.
   *
   * @param key - The cache key.
   * @returns The cached value, if present.
   */
  get: (key: K) => V | undefined;
  /**
   * Stores `value` for `key`, evicting the oldest entry when full.
   *
   * @param key - The cache key.
   * @param value - The value to cache.
   */
  set: (key: K, value: V) => void;
  /**
   * Removes every entry from the cache.
   */
  clear: () => void;
  /**
   * Returns the number of cached entries.
   *
   * @returns The current entry count.
   */
  size: () => number;
};

/**
 * Creates a cache that retains at most `maxEntries` values.
 *
 * @param maxEntries - The maximum number of entries to retain.
 * @returns A bounded cache.
 */
export const createBoundedCache = <K, V>(
  maxEntries: number,
): BoundedCache<K, V> => {
  const capacity = Math.max(1, Math.floor(maxEntries));
  const entries = new Map<K, V>();

  return {
    get: (key) => entries.get(key),
    set: (key, value) => {
      entries.set(key, value);
      if (entries.size > capacity) {
        const oldestKey = entries.keys().next().value as K;
        entries.delete(oldestKey);
      }
    },
    clear: () => {
      entries.clear();
    },
    size: () => entries.size,
  };
};
