import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import type { GameScene } from '@/scenes/GameScene';
import type { PulseTarget } from '@/systems/decodePulse';
import { EncryptedPlatformLifecycle } from '@/systems/encryptedPlatformLifecycle';

export class EncryptedPlatform extends Phaser.Physics.Arcade.Image implements PulseTarget {
  declare body: Phaser.Physics.Arcade.Body;
  private warning?: Phaser.Time.TimerEvent;
  private lifecycle: EncryptedPlatformLifecycle;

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
    this.lifecycle = new EncryptedPlatformLifecycle(
      {
        schedule: (delay, callback) => game.time.delayedCall(delay, callback),
        cancel: (handle) => (handle as Phaser.Time.TimerEvent).remove(false),
      },
      {
        setCollision: (enabled) => { this.body.enable = enabled; },
        isOccupied: () => this.intersectsPlayer(),
        onExpired: () => {
          this.setAlpha(0.25).setTint(0x35d8e6);
          this.game.tweens.killTweensOf(this);
        },
      },
    );
    this.on('destroy', this.cleanup, this);
    game.events.once('shutdown', this.cleanup, this);
  }

  activate(): void {
    this.lifecycle.activate();
    this.warning?.remove(false);
    this.setAlpha(1).clearTint();
    this.setTint(0x67f5ff);
    this.warning = this.game.time.delayedCall(3100, () => {
      if (!this.active) return;
      this.scene.tweens.add({ targets: this, alpha: 0.42, duration: 120, yoyo: true, repeat: 4 });
    });
  }

  get activated(): boolean { return this.lifecycle?.isActive ?? false; }

  private intersectsPlayer(): boolean {
    const playerBody = this.game.player?.body;
    if (!playerBody?.enable || !this.body) return false;
    return playerBody.left < this.body.right && playerBody.right > this.body.left &&
      playerBody.top < this.body.bottom && playerBody.bottom > this.body.top;
  }

  private cleanup(): void {
    this.lifecycle?.cleanup();
    this.warning?.remove(false);
    this.game.tweens.killTweensOf(this);
    this.off('destroy', this.cleanup, this);
    this.game.events.off('shutdown', this.cleanup, this);
  }
}
