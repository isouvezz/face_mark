import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../src/EventBus.js';
import type { CalibrationData, FaceMarkError } from '../src/types.js';

describe('EventBus', () => {
  it('on/emit: basic event emission', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('stateChange', handler);
    bus.emit('stateChange', 'running');
    expect(handler).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledWith('running');
  });

  it('on: multiple listeners on same event', () => {
    const bus = new EventBus();
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    bus.on('stateChange', handler1);
    bus.on('stateChange', handler2);
    bus.emit('stateChange', 'paused');
    expect(handler1).toHaveBeenCalledWith('paused');
    expect(handler2).toHaveBeenCalledWith('paused');
  });

  it('off: removes specific listener', () => {
    const bus = new EventBus();
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    bus.on('stateChange', handler1);
    bus.on('stateChange', handler2);

    bus.off('stateChange', handler1);
    bus.emit('stateChange', 'idle');

    expect(handler1).not.toHaveBeenCalled();
    expect(handler2).toHaveBeenCalledOnce();
  });

  it('emit: swallows listener errors without affecting other listeners', () => {
    const bus = new EventBus();
    const errorHandler = vi.fn(() => {
      throw new Error('boom');
    });
    const safeHandler = vi.fn();

    bus.on('stateChange', errorHandler);
    bus.on('stateChange', safeHandler);

    // Should not throw
    expect(() => bus.emit('stateChange', 'error')).not.toThrow();
    expect(safeHandler).toHaveBeenCalledOnce();
  });

  it('destroy: clears all listeners', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('stateChange', handler);
    bus.on('error', vi.fn());

    bus.destroy();
    bus.emit('stateChange', 'idle');

    expect(handler).not.toHaveBeenCalled();
  });

  it('emit after destroy: does nothing', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('stateChange', handler);
    bus.destroy();

    // Should not throw and handler should not be called
    expect(() => bus.emit('stateChange', 'running')).not.toThrow();
    expect(handler).not.toHaveBeenCalled();
  });
});
