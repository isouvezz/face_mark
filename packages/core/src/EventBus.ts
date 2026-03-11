import type { FaceMarkEventMap, FaceMarkEventName } from './types.js';

type Handler<T> = (data: T) => void;

/**
 * Type-safe event emitter for FaceMarkEventMap.
 * Lightweight, zero-dependency, mitt-style implementation.
 */
export class EventBus {
  private listeners: {
    [K in FaceMarkEventName]?: Set<Handler<FaceMarkEventMap[K]>>;
  } = {};

  /** Register an event listener */
  on<K extends FaceMarkEventName>(
    event: K,
    callback: Handler<FaceMarkEventMap[K]>,
  ): void {
    if (!this.listeners[event]) {
      // Need to cast because TS can't narrow the indexed access here
      (this.listeners as Record<string, Set<unknown>>)[event] = new Set();
    }
    this.listeners[event]!.add(callback);
  }

  /** Remove an event listener */
  off<K extends FaceMarkEventName>(
    event: K,
    callback: Handler<FaceMarkEventMap[K]>,
  ): void {
    this.listeners[event]?.delete(callback);
  }

  /** Emit an event to all registered listeners */
  emit<K extends FaceMarkEventName>(
    event: K,
    data: FaceMarkEventMap[K],
  ): void {
    const handlers = this.listeners[event];
    if (!handlers) return;
    for (const handler of handlers) {
      try {
        handler(data);
      } catch {
        // Swallow listener errors to prevent cascading failures
      }
    }
  }

  /** Remove all listeners to prevent memory leaks */
  destroy(): void {
    for (const key of Object.keys(this.listeners) as FaceMarkEventName[]) {
      this.listeners[key]?.clear();
    }
    this.listeners = {};
  }
}
