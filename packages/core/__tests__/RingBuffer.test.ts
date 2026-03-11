import { describe, it, expect } from 'vitest';
import { RingBuffer } from '../src/RingBuffer.js';

describe('RingBuffer', () => {
  it('push/get: basic add and retrieve', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(10);
    buf.push(20);
    buf.push(30);

    expect(buf.get(0)).toBe(10);
    expect(buf.get(1)).toBe(20);
    expect(buf.get(2)).toBe(30);
  });

  it('push overflow: overwrites oldest when full', () => {
    const buf = new RingBuffer<number>(3);
    buf.push(1);
    buf.push(2);
    buf.push(3);
    buf.push(4); // overwrites 1
    buf.push(5); // overwrites 2

    expect(buf.length).toBe(3);
    expect(buf.get(0)).toBe(3); // oldest remaining
    expect(buf.get(1)).toBe(4);
    expect(buf.get(2)).toBe(5); // newest
  });

  it('length/capacity: correct values', () => {
    const buf = new RingBuffer<string>(10);
    expect(buf.capacity).toBe(10);
    expect(buf.length).toBe(0);

    buf.push('a');
    buf.push('b');
    expect(buf.length).toBe(2);
  });

  it('toArray: returns items oldest-first', () => {
    const buf = new RingBuffer<number>(4);
    buf.push(1);
    buf.push(2);
    buf.push(3);
    buf.push(4);
    buf.push(5); // overwrites 1

    expect(buf.toArray()).toEqual([2, 3, 4, 5]);
  });

  it('getInWindow: filters by time window correctly', () => {
    interface Timestamped { ts: number; value: string }
    const buf = new RingBuffer<Timestamped>(10);
    buf.push({ ts: 100, value: 'a' });
    buf.push({ ts: 200, value: 'b' });
    buf.push({ ts: 300, value: 'c' });
    buf.push({ ts: 400, value: 'd' });
    buf.push({ ts: 500, value: 'e' });

    // Window of 200ms from newest (500): cutoff = 300
    const result = buf.getInWindow(200, (item) => item.ts);
    expect(result).toEqual([
      { ts: 300, value: 'c' },
      { ts: 400, value: 'd' },
      { ts: 500, value: 'e' },
    ]);
  });

  it('getInWindow: returns empty for empty buffer', () => {
    const buf = new RingBuffer<{ ts: number }>(5);
    expect(buf.getInWindow(1000, (item) => item.ts)).toEqual([]);
  });

  it('clear: resets everything', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1);
    buf.push(2);
    buf.push(3);

    buf.clear();

    expect(buf.length).toBe(0);
    expect(buf.capacity).toBe(5);
    expect(buf.get(0)).toBeUndefined();
    expect(buf.toArray()).toEqual([]);
  });

  it('filter: returns matching items', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1);
    buf.push(2);
    buf.push(3);
    buf.push(4);

    expect(buf.filter((n) => n % 2 === 0)).toEqual([2, 4]);
  });

  it('count: counts matching items', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1);
    buf.push(2);
    buf.push(3);
    buf.push(4);

    expect(buf.count((n) => n > 2)).toBe(2);
  });

  it('reduce: accumulates over items oldest-to-newest', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1);
    buf.push(2);
    buf.push(3);

    const sum = buf.reduce((acc, n) => acc + n, 0);
    expect(sum).toBe(6);
  });

  it('edge case: capacity=1', () => {
    const buf = new RingBuffer<string>(1);
    buf.push('a');
    expect(buf.get(0)).toBe('a');
    expect(buf.length).toBe(1);

    buf.push('b');
    expect(buf.get(0)).toBe('b');
    expect(buf.length).toBe(1);
  });

  it('edge case: empty buffer', () => {
    const buf = new RingBuffer<number>(5);
    expect(buf.length).toBe(0);
    expect(buf.get(0)).toBeUndefined();
    expect(buf.toArray()).toEqual([]);
    expect(buf.filter(() => true)).toEqual([]);
    expect(buf.count(() => true)).toBe(0);
    expect(buf.reduce((acc, _n) => acc + 1, 0)).toBe(0);
  });

  it('edge case: get out of bounds', () => {
    const buf = new RingBuffer<number>(5);
    buf.push(1);
    buf.push(2);

    expect(buf.get(-1)).toBeUndefined();
    expect(buf.get(2)).toBeUndefined();
    expect(buf.get(100)).toBeUndefined();
  });

  it('constructor: throws on capacity < 1', () => {
    expect(() => new RingBuffer(0)).toThrow(RangeError);
    expect(() => new RingBuffer(-1)).toThrow(RangeError);
  });
});
