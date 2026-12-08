import { describe, expect, it, vi } from 'vitest';
import {
  ENCRYPTED_PLATFORM_DURATION_MS,
  ENCRYPTED_PLATFORM_RETRY_MS,
  EncryptedPlatformLifecycle,
  type LifecycleScheduler,
} from '@/systems/encryptedPlatformLifecycle';

function makeLifecycle() {
  let nextId = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  let now = 0;
  const scheduler: LifecycleScheduler = {
    schedule: (delay, callback) => {
      const id = ++nextId;
      timers.set(id, { at: now + delay, callback });
      return id;
    },
    cancel: (handle) => { timers.delete(handle as number); },
  };
  const collision = vi.fn();
  const expired = vi.fn();
  let occupied = false;
  const lifecycle = new EncryptedPlatformLifecycle(scheduler, {
    setCollision: collision,
    isOccupied: () => occupied,
    onExpired: expired,
  });
  const advance = (ms: number) => {
    now += ms;
    for (;;) {
      const due = [...timers.entries()].find(([, timer]) => timer.at <= now);
      if (!due) break;
      timers.delete(due[0]);
      due[1].callback();
    }
  };
  return { lifecycle, timers, collision, expired, advance, setOccupied: (value: boolean) => { occupied = value; } };
}

describe('EncryptedPlatform lifecycle', () => {
  it('activates collision and schedules expiry', () => {
    const { lifecycle, timers, collision, advance } = makeLifecycle();
    lifecycle.activate();
    expect(lifecycle.isActive).toBe(true);
    expect(collision).toHaveBeenCalledWith(true);
    expect([...timers.values()].map((timer) => timer.at)).toEqual([ENCRYPTED_PLATFORM_DURATION_MS]);
    advance(ENCRYPTED_PLATFORM_DURATION_MS);
    expect(collision).toHaveBeenLastCalledWith(false);
  });

  it('keeps collision while occupied and retries safely until the player leaves', () => {
    const { lifecycle, timers, collision, expired, advance, setOccupied } = makeLifecycle();
    setOccupied(true);
    lifecycle.activate();
    advance(ENCRYPTED_PLATFORM_DURATION_MS);
    expect(lifecycle.isActive).toBe(true);
    expect(collision).toHaveBeenCalledTimes(1);
    expect([...timers.values()].map((timer) => timer.at)).toEqual([
      ENCRYPTED_PLATFORM_DURATION_MS + ENCRYPTED_PLATFORM_RETRY_MS,
    ]);
    advance(ENCRYPTED_PLATFORM_RETRY_MS);
    expect(collision).toHaveBeenCalledTimes(1);
    setOccupied(false);
    advance(ENCRYPTED_PLATFORM_RETRY_MS);
    expect(lifecycle.isActive).toBe(false);
    expect(collision).toHaveBeenLastCalledWith(false);
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('cleanup cancels expiry and prevents callbacks', () => {
    const { lifecycle, timers, collision, expired, advance } = makeLifecycle();
    lifecycle.activate();
    lifecycle.cleanup();
    expect(timers.size).toBe(0);
    advance(ENCRYPTED_PLATFORM_DURATION_MS * 2);
    lifecycle.activate();
    expect(timers.size).toBe(0);
    expect(collision).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
  });

  it('repeated activation replaces the old expiry instead of stacking timers', () => {
    const { lifecycle, timers, collision, advance } = makeLifecycle();
    lifecycle.activate();
    advance(1000);
    lifecycle.activate();
    expect(timers.size).toBe(1);
    advance(ENCRYPTED_PLATFORM_DURATION_MS - 1);
    expect(lifecycle.isActive).toBe(true);
    advance(1);
    expect(lifecycle.isActive).toBe(false);
    expect(collision).toHaveBeenLastCalledWith(false);
  });
});
