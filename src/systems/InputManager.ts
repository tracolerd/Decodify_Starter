/**
 * One global input abstraction: keyboard today, touch (and whatever you add)
 * behind the same four intents.
 *
 * Game code never asks "is Space down?" — it asks for the *intent*:
 * `input.left`, `input.right`, `input.jumpHeld`, `input.consumeJump()`.
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const PULSE_KEYS = ['KeyE', 'KeyX'];
const PULSE_CODES = new Set(PULSE_KEYS);

const CAPTURED = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...DOWN_KEYS, ...JUMP_KEYS, ...PULSE_KEYS]);

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private pulseQueued = false;
  private touch = { left: false, right: false, jump: false };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (PULSE_CODES.has(event.code)) {
      event.preventDefault();
      if (!event.repeat) this.pulseQueued = true;
      return;
    }
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      if (event.repeat) return;
      this.held.add(event.code);
      if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
      if (PULSE_KEYS.includes(event.code)) this.pulseQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (PULSE_CODES.has(event.code)) {
      event.preventDefault();
      return;
    }
    if (CAPTURED.has(event.code)) {
      event.preventDefault();
      this.held.delete(event.code);
    }
  };

  private onBlur = (): void => {
    this.held.clear();
    this.touch.left = this.touch.right = this.touch.jump = false;
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  /**
   * Returns true exactly once per jump press. The player calls this every
   * frame; the result feeds the jump buffer.
   */
  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumePulse(): boolean {
    const queued = this.pulseQueued;
    this.pulseQueued = false;
    return queued;
  }

  /** Called by on-screen touch buttons. */
  setTouch(action: 'left' | 'right' | 'jump' | 'pulse', down: boolean): void {
    if (action === 'pulse') {
      if (down) this.pulseQueued = true;
      return;
    }
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
  }

  /** Drop transient state between levels so a held key does not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.pulseQueued = false;
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
