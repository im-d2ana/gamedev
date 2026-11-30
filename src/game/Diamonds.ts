import Phaser from 'phaser';
import * as config from './GameConfig';

const DIAMOND_TEXTURE_KEY = 'diamond';
const DIAMOND_TEXTURE_PADDING = 1;

export class Diamonds {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly textureKey: string;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.textureKey = this.ensureTexture();
  }

  spawn(levelY: number, platformXs: number[]): void {
    if (platformXs.length === 0 || Math.random() >= config.DIAMOND_CHANCE) {
      return;
    }

    const x = Phaser.Utils.Array.GetRandom(platformXs);
    const y = levelY - config.DIAMOND_OFFSET_Y;
    const halfFloat = config.DIAMOND_FLOAT_OFFSET / 2;

    const diamond = (
      this.textureKey === DIAMOND_TEXTURE_KEY
        ? this.scene.add.sprite(x, y + halfFloat, this.textureKey)
        : this.scene.add.sprite(x, y + halfFloat, config.TILE_SHEET_KEY, config.DIAMOND_FRAME)
    )
      .setScale(config.SPRITE_SCALE)
      .setDepth(6);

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

    const popup = this.scene.add
      .text(x, y, `+${config.DIAMOND_BONUS_SCORE}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#38bdf8',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.scene.tweens.add({
      targets: popup,
      y: y - config.DIAMOND_POPUP_RISE,
      alpha: 0,
      duration: config.DIAMOND_POPUP_MS,
      onComplete: () => popup.destroy(),
    });
  }

  removeBelow(limitY: number): void {
    const outdated: Phaser.GameObjects.Sprite[] = [];

    for (const child of this.group.children.values()) {
      const diamond = child as Phaser.GameObjects.Sprite;
      if (diamond.y > limitY) {
        outdated.push(diamond);
      }
    }

    outdated.forEach((diamond) => {
      this.scene.tweens.killTweensOf(diamond);
      this.group.remove(diamond, true, true);
    });
  }

  // вырезаем кадр алмаза в отдельную текстуру с прозрачным отступом 1 px,
  // чтобы при плавном движении WebGL не цеплял пиксели соседних тайлов из атласа
  private ensureTexture(): string {
    if (this.scene.textures.exists(DIAMOND_TEXTURE_KEY)) {
      return DIAMOND_TEXTURE_KEY;
    }

    const size = config.TILE_SIZE + DIAMOND_TEXTURE_PADDING * 2;
    const canvas = this.scene.textures.createCanvas(DIAMOND_TEXTURE_KEY, size, size);
    if (!canvas) {
      return config.TILE_SHEET_KEY;
    }

    canvas.drawFrame(
      config.TILE_SHEET_KEY,
      config.DIAMOND_FRAME,
      DIAMOND_TEXTURE_PADDING,
      DIAMOND_TEXTURE_PADDING,
    );
    canvas.setFilter(Phaser.Textures.FilterMode.NEAREST);

    return DIAMOND_TEXTURE_KEY;
  }
}