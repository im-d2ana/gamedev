import Phaser from 'phaser';
import * as config from './GameConfig';

const SPRING_IDLE_TEXTURE_KEY = 'spring-idle';
const SPRING_ACTIVE_TEXTURE_KEY = 'spring-active';
const SPRING_TEXTURE_PADDING = 1;

export class Springs {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly idleTextureKey: string;
  private readonly activeTextureKey: string;
  private lastSpawnY = Number.POSITIVE_INFINITY;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.idleTextureKey = this.ensureTexture(SPRING_IDLE_TEXTURE_KEY, config.SPRING_IDLE_FRAME);
    this.activeTextureKey = this.ensureTexture(SPRING_ACTIVE_TEXTURE_KEY, config.SPRING_ACTIVE_FRAME);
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

    // сдвигаем на отступ текстуры вниз, чтобы нижний край пружины стоял ровно на поверхности платформы
    const surfaceY =
      platform.y - config.PLATFORM_HEIGHT / 2 + SPRING_TEXTURE_PADDING * config.SPRITE_SCALE;

    const spring = (
      this.idleTextureKey === SPRING_IDLE_TEXTURE_KEY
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
      .setDepth(6);

    this.group.add(spring);

    const body = spring.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.moves = false;

    const bodyWidth = config.SPRING_WIDTH / config.SPRITE_SCALE;
    const bodyHeight = config.SPRING_HEIGHT / config.SPRITE_SCALE;
    const textureWidth = spring.width;
    const textureHeight = spring.height;
    const bottomPadding =
      this.idleTextureKey === SPRING_IDLE_TEXTURE_KEY ? SPRING_TEXTURE_PADDING : 0;

    body.setSize(bodyWidth, bodyHeight);
    body.setOffset(
      (textureWidth - bodyWidth) / 2,
      textureHeight - bottomPadding - bodyHeight,
    );

    spring.setData('used', false);

    // если платформа исчезнет при перегенерации или уходе за экран, убираем и стоящую на ней пружину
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

    if (this.activeTextureKey === SPRING_ACTIVE_TEXTURE_KEY) {
      spring.setTexture(this.activeTextureKey);
    } else {
      spring.setTexture(config.TILE_SHEET_KEY, config.SPRING_ACTIVE_FRAME);
    }

    spring.setScale(config.SPRITE_SCALE, config.SPRITE_SCALE * 1.25);
    this.scene.tweens.add({
      targets: spring,
      scaleY: config.SPRITE_SCALE,
      duration: 180,
      ease: 'Back.easeOut',
    });

    const popup = this.scene.add
      .text(spring.x, spring.y - config.TILE_SIZE * config.SPRITE_SCALE, `+${config.SPRING_BONUS_SCORE}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        color: '#facc15',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.scene.tweens.add({
      targets: popup,
      y: popup.y - config.SPRING_POPUP_RISE,
      alpha: 0,
      duration: config.SPRING_POPUP_MS,
      onComplete: () => popup.destroy(),
    });
  }

  removeBelow(limitY: number): void {
    const outdated: Phaser.GameObjects.Sprite[] = [];

    for (const child of this.group.children.values()) {
      const spring = child as Phaser.GameObjects.Sprite;
      if (spring.y > limitY) {
        outdated.push(spring);
      }
    }

    outdated.forEach((spring) => {
      this.scene.tweens.killTweensOf(spring);
      this.group.remove(spring, true, true);
    });
  }

  // вырезаем кадры пружины с отступом 1 px, чтобы при движении камеры WebGL не цеплял соседние тайлы
  private ensureTexture(textureKey: string, frame: number): string {
    if (this.scene.textures.exists(textureKey)) {
      return textureKey;
    }

    const size = config.TILE_SIZE + SPRING_TEXTURE_PADDING * 2;
    const canvas = this.scene.textures.createCanvas(textureKey, size, size);
    if (!canvas) {
      return config.TILE_SHEET_KEY;
    }

    canvas.drawFrame(
      config.TILE_SHEET_KEY,
      frame,
      SPRING_TEXTURE_PADDING,
      SPRING_TEXTURE_PADDING,
    );
    canvas.setFilter(Phaser.Textures.FilterMode.NEAREST);

    return textureKey;
  }
}