import { describe, expect, it } from 'vitest';
import { DECODE_PULSE_COOLDOWN_MS, inPulseRange, PulseCooldown } from '@/systems/decodePulse';

describe('Decode Pulse', () => {
  it('enforces its cooldown deterministically', () => {
    const pulse = new PulseCooldown();
    expect(pulse.tryActivate(0)).toBe(true);
    expect(pulse.tryActivate(DECODE_PULSE_COOLDOWN_MS - 1)).toBe(false);
    expect(pulse.tryActivate(DECODE_PULSE_COOLDOWN_MS)).toBe(true);
  });

  it('accepts only inactive targets within radius', () => {
    expect(inPulseRange({ x: 0, y: 0 }, { x: 140, y: 0, active: false })).toBe(true);
    expect(inPulseRange({ x: 0, y: 0 }, { x: 141, y: 0, active: false })).toBe(false);
    expect(inPulseRange({ x: 0, y: 0 }, { x: 1, y: 0, active: true })).toBe(false);
  });
});
