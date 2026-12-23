/**
 * Internal utilities shared across the library. Kept dependency-free on purpose.
 */

/**
 * Produces a concise, human-readable representation of a value for use in
 * activity descriptions and assertion messages.
 */
export function format(value: unknown): string {
  if (typeof value === 'string') {
    return `'${value}'`;
  }
  if (value === null) {
    return 'null';
  }
  if (value === undefined) {
    return 'undefined';
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/**
 * Returns true for plain objects (`{}` or `Object.create(null)`).
 */
function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Recursive structural equality check covering primitives, arrays, plain
 * objects, Dates, RegExps, Maps, Sets, class instances, and circular graphs.
 * Sufficient for assertions in this library.
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  return deepEqualInternal(a, b, new WeakMap<object, Set<object>>());
}

function deepEqualInternal(
  a: unknown,
  b: unknown,
  seen: WeakMap<object, Set<object>>,
): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false;
  }

  let visited = seen.get(a);
  if (visited?.has(b)) {
    return true;
  }
  if (!visited) {
    visited = new Set<object>();
    seen.set(a, visited);
  }
  visited.add(b);

  const equal = compareObjects(a, b, seen);
  if (!equal) {
    visited.delete(b);
  }
  return equal;
}

function compareObjects(
  a: object,
  b: object,
  seen: WeakMap<object, Set<object>>,
): boolean {
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && Object.is(a.getTime(), b.getTime());
  }
  if (a instanceof RegExp || b instanceof RegExp) {
    return a instanceof RegExp && b instanceof RegExp && a.source === b.source && a.flags === b.flags;
  }
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) {
      return false;
    }
    const bEntries = Array.from(b.entries());
    const matched = new Array<boolean>(bEntries.length).fill(false);
    for (const [aKey, aValue] of a.entries()) {
      let found = false;
      for (let i = 0; i < bEntries.length; i++) {
        if (matched[i]) {
          continue;
        }
        const [bKey, bValue] = bEntries[i];
        if (deepEqualInternal(aKey, bKey, seen) && deepEqualInternal(aValue, bValue, seen)) {
          matched[i] = true;
          found = true;
          break;
        }
      }
      if (!found) {
        return false;
      }
    }
    return true;
  }
  if (a instanceof Set || b instanceof Set) {
    if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) {
      return false;
    }
    const bValues = Array.from(b.values());
    const matched = new Array<boolean>(bValues.length).fill(false);
    for (const aValue of a.values()) {
      let found = false;
      for (let i = 0; i < bValues.length; i++) {
        if (matched[i]) {
          continue;
        }
        if (deepEqualInternal(aValue, bValues[i], seen)) {
          matched[i] = true;
          found = true;
          break;
        }
      }
      if (!found) {
        return false;
      }
    }
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    return a.every((item, index) => deepEqualInternal(item, b[index], seen));
  }
  if (Object.prototype.toString.call(a) !== Object.prototype.toString.call(b)) {
    return false;
  }
  if (!isPlainObject(a) || !isPlainObject(b)) {
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) {
      return false;
    }
  }

  const aRecord = a as Record<string, unknown>;
  const bRecord = b as Record<string, unknown>;
  const aKeys = Object.keys(aRecord);
  const bKeys = Object.keys(bRecord);
  if (aKeys.length !== bKeys.length) {
    return false;
  }
  return aKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(bRecord, key) &&
      deepEqualInternal(aRecord[key], bRecord[key], seen),
  );
}
