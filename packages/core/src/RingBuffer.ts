import type { RingBufferReadonly } from './types.js';

/**
 * Fixed-size circular buffer. When full, new items overwrite the oldest.
 * Implements RingBufferReadonly<T> for read-only consumer access.
 */
export class RingBuffer<T> implements RingBufferReadonly<T> {
  private buffer: (T | undefined)[];
  private head = 0; // next write position
  private size = 0;
  private readonly cap: number;

  constructor(capacity: number) {
    if (capacity < 1) {
      throw new RangeError('RingBuffer capacity must be at least 1');
    }
    this.cap = capacity;
    this.buffer = new Array<T | undefined>(capacity);
  }

  /** Number of items currently stored */
  get length(): number {
    return this.size;
  }

  /** Maximum capacity */
  get capacity(): number {
    return this.cap;
  }

  /** Add an item, overwriting the oldest when full */
  push(item: T): void {
    this.buffer[this.head] = item;
    this.head = (this.head + 1) % this.cap;
    if (this.size < this.cap) {
      this.size++;
    }
  }

  /**
   * Get item at logical index (0 = oldest, length-1 = newest).
   * Returns undefined if index is out of bounds.
   */
  get(index: number): T | undefined {
    if (index < 0 || index >= this.size) {
      return undefined;
    }
    // The oldest item is at (head - size + cap) % cap
    const actualIndex = (this.head - this.size + index + this.cap) % this.cap;
    return this.buffer[actualIndex];
  }

  /** Return all items as array, oldest first */
  toArray(): T[] {
    const result: T[] = [];
    for (let i = 0; i < this.size; i++) {
      result.push(this.get(i) as T);
    }
    return result;
  }

  /**
   * Get items within the last windowMs milliseconds.
   * @param windowMs - window duration in milliseconds
   * @param getTs - function to extract timestamp from item
   */
  getInWindow(windowMs: number, getTs: (item: T) => number): T[] {
    if (this.size === 0) return [];

    const newest = this.get(this.size - 1)!;
    const cutoff = getTs(newest) - windowMs;
    const result: T[] = [];

    for (let i = 0; i < this.size; i++) {
      const item = this.get(i) as T;
      if (getTs(item) >= cutoff) {
        result.push(item);
      }
    }
    return result;
  }

  /** Reset buffer, removing all items */
  clear(): void {
    this.buffer = new Array<T | undefined>(this.cap);
    this.head = 0;
    this.size = 0;
  }

  /** Filter items matching a predicate */
  filter(predicate: (item: T) => boolean): T[] {
    const result: T[] = [];
    for (let i = 0; i < this.size; i++) {
      const item = this.get(i) as T;
      if (predicate(item)) {
        result.push(item);
      }
    }
    return result;
  }

  /** Reduce over all items (oldest to newest) */
  reduce<U>(fn: (acc: U, item: T) => U, initial: U): U {
    let acc = initial;
    for (let i = 0; i < this.size; i++) {
      acc = fn(acc, this.get(i) as T);
    }
    return acc;
  }

  /** Count items matching a predicate */
  count(predicate: (item: T) => boolean): number {
    let n = 0;
    for (let i = 0; i < this.size; i++) {
      if (predicate(this.get(i) as T)) {
        n++;
      }
    }
    return n;
  }
}
