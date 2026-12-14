import Phaser from 'phaser';
import * as config from './GameConfig';
import { ensurePaddedTexture, removeSpritesBelow, showPopup } from './Utils';

export class Springs {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly idleTextureKey: string;
  private readonly activeTextureKey: string;
  private lastSpawnY = Number.POSITIVE_INFINITY;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.idleTextureKey = ensurePaddedTexture(
      scene,
      config.SPRING_IDLE_TEXTURE_KEY,
      config.SPRING_IDLE_FRAME,
    );
    this.activeTextureKey = ensurePaddedTexture(
      scene,
      config.SPRING_ACTIVE_TEXTURE_KEY,
      config.SPRING_ACTIVE_FRAME,
    );
  }

  spawn(solidPlatforms: Phaser.GameObjects.Rectangle[]): boolean {
    if (solidPlatforms.length === 0) {
      return false;
    }

    const platform = Phaser.Utils.Array.GetRandom(solidPlatforms);
    if (
      this.lastSpawnY - platform.y < config.SPRING_MIN_GAP ||
      Math.random() >= config.SPRING_CHANCE
    ) {
      return false;
    }

    const surfaceY =
      platform.y - config.PLATFORM_HEIGHT / 2 + config.TEXTURE_PADDING * config.SPRITE_SCALE;

    const spring = (
      this.idleTextureKey === config.SPRING_IDLE_TEXTURE_KEY
        ? this.scene.add.sprite(platform.x, surfaceY, this.idleTextureKey)
        : this.scene.add.sprite(
            platform.x,
            surfaceY,
            config.TILE_SHEET_KEY,
            config.SPRING_IDLE_FRAME,
          )
    )
      .setOrigin(0.5, 1)
      .setScale(config.SPRITE_SCALE)
      .setDepth(config.DEPTH_PICKUP);

    this.group.add(spring);

    const body = spring.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.moves = false;

    const bodyWidth = config.SPRING_WIDTH / config.SPRITE_SCALE;
    const bodyHeight = config.SPRING_HEIGHT / config.SPRITE_SCALE;
    const bottomPadding =
      this.idleTextureKey === config.SPRING_IDLE_TEXTURE_KEY ? config.TEXTURE_PADDING : 0;

    body.setSize(bodyWidth, bodyHeight);
    body.setOffset((spring.width - bodyWidth) / 2, spring.height - bottomPadding - bodyHeight);

    spring.setData('used', false);

    platform.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (spring.active) {
        this.scene.tweens.killTweensOf(spring);
        this.group.remove(spring, true, true);
      }
    });

    this.lastSpawnY = platform.y;
    return true;
  }

  trigger(spring: Phaser.GameObjects.Sprite): void {
    spring.setData('used', true);

    const body = spring.body as Phaser.Physics.Arcade.Body;
    body.enable = false;

    if (this.activeTextureKey === config.SPRING_ACTIVE_TEXTURE_KEY) {
      spring.setTexture(this.activeTextureKey);
    } else {
      spring.setTexture(config.TILE_SHEET_KEY, config.SPRING_ACTIVE_FRAME);
    }

    spring.setScale(config.SPRITE_SCALE, config.SPRITE_SCALE * config.SPRING_SQUASH_SCALE);
    this.scene.tweens.add({
      targets: spring,
      scaleY: config.SPRITE_SCALE,
      duration: config.SPRING_SQUASH_MS,
      ease: 'Back.easeOut',
    });

    showPopup(
      this.scene,
      spring.x,
      spring.y - config.TILE_SIZE * config.SPRITE_SCALE,
      `+${config.SPRING_BONUS_SCORE}`,
      config.SPRING_POPUP_COLOR,
      config.SPRING_POPUP_FONT_SIZE,
      config.SPRING_POPUP_RISE,
      config.SPRING_POPUP_MS,
    );
  }

  removeBelow(limitY: number): void {
    removeSpritesBelow(this.scene, this.group, limitY);
  }
}