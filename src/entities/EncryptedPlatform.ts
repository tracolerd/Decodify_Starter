import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';
import type { PulseTarget } from '@/systems/decodePulse';

export const ENCRYPTED_PLATFORM_DURATION_MS = 4000;

export class EncryptedPlatform extends Phaser.Physics.Arcade.Image implements PulseTarget {
  declare body: Phaser.Physics.Arcade.Body;
  override active = false;
  private expiry?: Phaser.Time.TimerEvent;
  private warning?: Phaser.Time.TimerEvent;
  private disposed = false;

  constructor(private game: GameScene, x: number, y: number, width = 128) {
    super(game, x, y, 'platform');
    game.add.existing(this);
    game.physics.add.existing(this);
    game.groups.platforms.add(this);
    this.setDepth(DEPTH.platforms).setTint(0x35d8e6).setAlpha(0.25);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(width, 18);
    this.body.setOffset((96 - width) / 2, 3);
    this.body.enable = false;
    this.on('destroy', this.cleanup, this);
    game.events.once('shutdown', this.cleanup, this);
  }

  activate(): void {
    if (this.disposed) return;
    this.expiry?.remove(false);
    this.warning?.remove(false);
    this.active = true;
    this.body.enable = true;
    this.setAlpha(1).clearTint();
    this.setTint(0x67f5ff);
    this.warning = this.game.time.delayedCall(ENCRYPTED_PLATFORM_DURATION_MS - 900, () => {
      if (!this.active || this.disposed) return;
      this.scene.tweens.add({ targets: this, alpha: 0.42, duration: 120, yoyo: true, repeat: 4 });
    });
    this.expiry = this.game.time.delayedCall(ENCRYPTED_PLATFORM_DURATION_MS, () => this.expire());
  }

  private expire(): void {
    this.expiry = undefined;
    if (!this.active || this.disposed) return;
    if (this.intersectsPlayer()) {
      this.expiry = this.game.time.delayedCall(100, () => this.expire());
      return;
    }
    this.active = false;
    this.body.enable = false;
    this.setAlpha(0.25).setTint(0x35d8e6);
    this.game.tweens.killTweensOf(this);
  }

  private intersectsPlayer(): boolean {
    const playerBody = this.game.player?.body;
    if (!playerBody?.enable || !this.body) return false;
    return playerBody.left < this.body.right && playerBody.right > this.body.left &&
      playerBody.top < this.body.bottom && playerBody.bottom > this.body.top;
  }

  private cleanup(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.expiry?.remove(false);
    this.warning?.remove(false);
    this.game.tweens.killTweensOf(this);
    this.off('destroy', this.cleanup, this);
    this.game.events.off('shutdown', this.cleanup, this);
  }
}
