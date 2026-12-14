import Phaser from 'phaser';
import * as config from './GameConfig';
import { ensurePaddedTexture, removeSpritesBelow, showPopup } from './Utils';

export class Diamonds {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly textureKey: string;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.textureKey = ensurePaddedTexture(scene, config.DIAMOND_TEXTURE_KEY, config.DIAMOND_FRAME);
  }

  spawn(levelY: number, platformXs: number[]): void {
    if (platformXs.length === 0 || Math.random() >= config.DIAMOND_CHANCE) {
      return;
    }

    const x = Phaser.Utils.Array.GetRandom(platformXs);
    const y = levelY - config.DIAMOND_OFFSET_Y;
    const halfFloat = config.DIAMOND_FLOAT_OFFSET / 2;

    const diamond = (
      this.textureKey === config.DIAMOND_TEXTURE_KEY
        ? this.scene.add.sprite(x, y + halfFloat, this.textureKey)
        : this.scene.add.sprite(x, y + halfFloat, config.TILE_SHEET_KEY, config.DIAMOND_FRAME)
    )
      .setScale(config.SPRITE_SCALE)
      .setDepth(config.DEPTH_PICKUP);

    this.group.add(diamond);

    const body = diamond.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.moves = false;
    body.setSize(
      config.DIAMOND_SIZE / config.SPRITE_SCALE,
      config.DIAMOND_SIZE / config.SPRITE_SCALE,
    );

    this.scene.tweens.add({
      targets: diamond,
      y: y - halfFloat,
      duration: config.DIAMOND_FLOAT_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(diamond: Phaser.GameObjects.Sprite): void {
    const { x, y } = diamond;

    this.scene.tweens.killTweensOf(diamond);
    this.group.remove(diamond, true, true);

    showPopup(
      this.scene,
      x,
      y,
      `+${config.DIAMOND_BONUS_SCORE}`,
      config.DIAMOND_POPUP_COLOR,
      config.DIAMOND_POPUP_FONT_SIZE,
      config.DIAMOND_POPUP_RISE,
      config.DIAMOND_POPUP_MS,
    );
  }

  removeBelow(limitY: number): void {
    removeSpritesBelow(this.scene, this.group, limitY);
  }
}