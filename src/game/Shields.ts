import Phaser from 'phaser';
import * as config from './GameConfig';
import { ensurePaddedTexture, removeSpritesBelow, showPopup } from './Utils';

export class Shields {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly idleTextureKey: string;
  private readonly pressedTextureKey: string;
  private lastSpawnY = Number.POSITIVE_INFINITY;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.idleTextureKey = ensurePaddedTexture(
      scene,
      config.SHIELD_IDLE_TEXTURE_KEY,
      config.SHIELD_BUTTON_IDLE_FRAME,
    );
    this.pressedTextureKey = ensurePaddedTexture(
      scene,
      config.SHIELD_PRESSED_TEXTURE_KEY,
      config.SHIELD_BUTTON_PRESSED_FRAME,
    );
  }

  spawn(solidPlatforms: Phaser.GameObjects.Rectangle[], phase: number): boolean {
    if (phase < config.SHIELD_START_PHASE || solidPlatforms.length === 0) {
      return false;
    }

    const platform = Phaser.Utils.Array.GetRandom(solidPlatforms);
    if (
      this.lastSpawnY - platform.y < config.SHIELD_MIN_GAP ||
      Math.random() >= config.SHIELD_CHANCE
    ) {
      return false;
    }

    const surfaceY =
      platform.y - config.PLATFORM_HEIGHT / 2 + config.TEXTURE_PADDING * config.SPRITE_SCALE;

    const button = this.scene.add
      .sprite(
        platform.x,
        surfaceY,
        this.idleTextureKey,
        this.frameFor(this.idleTextureKey, config.SHIELD_BUTTON_IDLE_FRAME),
      )
      .setOrigin(0.5, 1)
      .setScale(config.SPRITE_SCALE)
      .setDepth(config.DEPTH_PICKUP);

    this.group.add(button);

    const body = button.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.moves = false;

    const bodyWidth = config.SHIELD_WIDTH / config.SPRITE_SCALE;
    const bodyHeight = config.SHIELD_HEIGHT / config.SPRITE_SCALE;
    const bottomPadding =
      this.idleTextureKey === config.SHIELD_IDLE_TEXTURE_KEY ? config.TEXTURE_PADDING : 0;

    body.setSize(bodyWidth, bodyHeight);
    body.setOffset((button.width - bodyWidth) / 2, button.height - bottomPadding - bodyHeight);

    button.setData('used', false);

    platform.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (button.active) {
        this.scene.tweens.killTweensOf(button);
        this.group.remove(button, true, true);
      }
    });

    this.lastSpawnY = platform.y;
    return true;
  }

  trigger(button: Phaser.GameObjects.Sprite): void {
    button.setData('used', true);

    const body = button.body as Phaser.Physics.Arcade.Body;
    body.enable = false;

    button.setTexture(
      this.pressedTextureKey,
      this.frameFor(this.pressedTextureKey, config.SHIELD_BUTTON_PRESSED_FRAME),
    );

    showPopup(
      this.scene,
      button.x,
      button.y - config.TILE_SIZE * config.SPRITE_SCALE,
      config.SHIELD_POPUP_TEXT,
      config.SHIELD_POPUP_COLOR,
      config.SHIELD_POPUP_FONT_SIZE,
      config.SHIELD_POPUP_RISE,
      config.SHIELD_POPUP_MS,
    );
  }

  removeBelow(limitY: number): void {
    removeSpritesBelow(this.scene, this.group, limitY);
  }

  private frameFor(textureKey: string, atlasFrame: number): number | undefined {
    return textureKey === config.TILE_SHEET_KEY ? atlasFrame : undefined;
  }
}