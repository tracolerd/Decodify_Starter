export const DECODE_PULSE_RADIUS = 140;
export const DECODE_PULSE_COOLDOWN_MS = 1200;

export interface PulseTarget {
  x: number;
  y: number;
  active: boolean;
}

export function inPulseRange(origin: { x: number; y: number }, target: PulseTarget, radius = DECODE_PULSE_RADIUS): boolean {
  return !target.active && Math.hypot(target.x - origin.x, target.y - origin.y) <= radius;
}

export class PulseCooldown {
  private nextAt = 0;

  tryActivate(now: number): boolean {
    if (now < this.nextAt) return false;
    this.nextAt = now + DECODE_PULSE_COOLDOWN_MS;
    return true;
  }

  reset(): void {
    this.nextAt = 0;
  }
}
