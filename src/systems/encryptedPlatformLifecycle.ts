export const ENCRYPTED_PLATFORM_DURATION_MS = 4000;
export const ENCRYPTED_PLATFORM_RETRY_MS = 100;

export interface LifecycleScheduler {
  schedule(delayMs: number, callback: () => void): unknown;
  cancel(handle: unknown): void;
}

export interface LifecycleCallbacks {
  setCollision(enabled: boolean): void;
  isOccupied(): boolean;
  onExpired(): void;
}

/** Phaser-independent activation/expiration lifecycle for a temporary platform. */
export class EncryptedPlatformLifecycle {
  private expiry?: unknown;
  private active = false;
  private disposed = false;

  constructor(private scheduler: LifecycleScheduler, private callbacks: LifecycleCallbacks) {}

  get isActive(): boolean { return this.active; }

  activate(): void {
    if (this.disposed) return;
    this.cancelExpiry();
    this.active = true;
    this.callbacks.setCollision(true);
    this.expiry = this.scheduler.schedule(ENCRYPTED_PLATFORM_DURATION_MS, () => this.expire());
  }

  cleanup(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelExpiry();
    this.active = false;
  }

  private expire(): void {
    this.expiry = undefined;
    if (this.disposed || !this.active) return;
    if (this.callbacks.isOccupied()) {
      this.expiry = this.scheduler.schedule(ENCRYPTED_PLATFORM_RETRY_MS, () => this.expire());
      return;
    }
    this.active = false;
    this.callbacks.setCollision(false);
    this.callbacks.onExpired();
  }

  private cancelExpiry(): void {
    if (this.expiry === undefined) return;
    this.scheduler.cancel(this.expiry);
    this.expiry = undefined;
  }
}
