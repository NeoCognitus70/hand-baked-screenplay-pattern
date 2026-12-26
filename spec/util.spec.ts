import { describe, expect, it } from 'vitest';
import { AssertionError, Cast, Ensure, Stage, equals } from '../src/index.js';
import { deepEqual } from '../src/util.js';

describe('deepEqual', () => {
  it('distinguishes Dates from plain objects and compares timestamps symmetrically', () => {
    expect(deepEqual(new Date(0), {})).toBe(false);
    expect(deepEqual({}, new Date(0))).toBe(false);
    expect(deepEqual(new Date(0), new Date(0))).toBe(true);
    expect(deepEqual(new Date(0), new Date(1))).toBe(false);
    expect(deepEqual(new Date(Number.NaN), new Date(Number.NaN))).toBe(true);
    expect(deepEqual(new Date(Number.NaN), new Date(0))).toBe(false);
  });

  it('rejects Ensure.that(new Date(0), equals({})) with AssertionError', async () => {
    const actor = new Stage(Cast.whereEveryoneCan()).actor('Tester');
    await expect(
      actor.attemptsTo(Ensure.that(new Date(0), equals({} as unknown as Date))),
    ).rejects.toThrow(AssertionError);
  });

  it('compares RegExp source and flags and distinguishes RegExp from plain objects', () => {
    expect(deepEqual(/foo/i, /foo/g)).toBe(false);
    expect(deepEqual(/foo/, /bar/)).toBe(false);
    expect(deepEqual(/foo/gi, /foo/ig)).toBe(true);
    expect(deepEqual(/foo/, {})).toBe(false);
    expect(deepEqual({}, /foo/)).toBe(false);
  });

  it('compares Map instances by structural contents and distinguishes them from plain objects', () => {
    expect(deepEqual(new Map([['a', 1]]), new Map([['b', 2]]))).toBe(false);
    expect(deepEqual(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
    expect(deepEqual(new Map([['a', 1]]), new Map([['a', 1], ['b', 2]]))).toBe(false);
    expect(deepEqual(new Map([[{ k: 1 }, 'v']]), new Map([[{ k: 1 }, 'v']]))).toBe(true);
    expect(deepEqual(new Map([[{ k: 1 }, 'v']]), new Map([[{ k: 2 }, 'v']]))).toBe(false);
    expect(deepEqual(new Map(), {})).toBe(false);
    expect(deepEqual({}, new Map())).toBe(false);
  });

  it('compares Set instances by structural contents and distinguishes them from plain objects', () => {
    expect(deepEqual(new Set([1]), new Set([2]))).toBe(false);
    expect(deepEqual(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }]))).toBe(true);
    expect(deepEqual(new Set([{ a: 1 }]), new Set([{ a: 2 }]))).toBe(false);
    expect(deepEqual(new Set(), {})).toBe(false);
    expect(deepEqual({}, new Set())).toBe(false);
  });

  it('handles equal and unequal circular object graphs without stack overflow', () => {
    const a: Record<string, unknown> = { name: 'node' };
    a.self = a;

    const b: Record<string, unknown> = { name: 'node' };
    b.self = b;

    const c: Record<string, unknown> = { name: 'node', extra: 1 };
    c.self = c;

    expect(deepEqual(a, b)).toBe(true);
    expect(deepEqual(a, c)).toBe(false);
  });

  it('rejects mismatched non-plain prototypes while accepting null-prototype plain objects', () => {
    class Box {
      constructor(public readonly value: number) {}
    }
    class Crate {
      constructor(public readonly value: number) {}
    }

    expect(deepEqual(new Box(1), { value: 1 })).toBe(false);
    expect(deepEqual(new Box(1), new Crate(1))).toBe(false);
    expect(deepEqual(new Box(1), new Box(1))).toBe(true);

    const nullProtoA = Object.assign(Object.create(null) as Record<string, unknown>, { a: 1 });
    const nullProtoB = Object.assign(Object.create(null) as Record<string, unknown>, { a: 1 });
    expect(deepEqual(nullProtoA, nullProtoB)).toBe(true);
    expect(deepEqual(nullProtoA, { a: 1 })).toBe(true);
  });
});
