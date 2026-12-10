import Phaser from 'phaser';
import * as config from './GameConfig';

const SHIELD_IDLE_TEXTURE_KEY = 'shield-button-idle';
const SHIELD_PRESSED_TEXTURE_KEY = 'shield-button-pressed';
const SHIELD_TEXTURE_PADDING = 1;

// синяя кнопка на постоянной платформе: приземлись на неё сверху, чтобы включить щит
export class Shields {
  readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly idleTextureKey: string;
  private readonly pressedTextureKey: string;
  private lastSpawnY = Number.POSITIVE_INFINITY;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.group = scene.physics.add.group();
    this.idleTextureKey = this.ensureTexture(SHIELD_IDLE_TEXTURE_KEY, config.SHIELD_BUTTON_IDLE_FRAME);
    this.pressedTextureKey = this.ensureTexture(
      SHIELD_PRESSED_TEXTURE_KEY,
      config.SHIELD_BUTTON_PRESSED_FRAME,
    );
  }

  // возвращает true, если кнопка поставлена (тогда алмаз на этом уровне не нужен)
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

    // сдвигаем на отступ текстуры вниз, чтобы низ кнопки стоял ровно на поверхности платформы
    const surfaceY =
      platform.y - config.PLATFORM_HEIGHT / 2 + SHIELD_TEXTURE_PADDING * config.SPRITE_SCALE;

    const button = this.scene.add
      .sprite(
        platform.x,
        surfaceY,
        this.idleTextureKey,
        this.frameFor(this.idleTextureKey, config.SHIELD_BUTTON_IDLE_FRAME),
      )
      .setOrigin(0.5, 1)
      .setScale(config.SPRITE_SCALE)
      .setDepth(6);

    this.group.add(button);

    const body = button.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.moves = false;

    const bodyWidth = config.SHIELD_WIDTH / config.SPRITE_SCALE;
    const bodyHeight = config.SHIELD_HEIGHT / config.SPRITE_SCALE;
    const bottomPadding = this.idleTextureKey === SHIELD_IDLE_TEXTURE_KEY ? SHIELD_TEXTURE_PADDING : 0;

    body.setSize(bodyWidth, bodyHeight);
    body.setOffset((button.width - bodyWidth) / 2, button.height - bottomPadding - bodyHeight);

    button.setData('used', false);

    // если платформа исчезнет при перегенерации или уходе за экран, убираем и кнопку на ней
    platform.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (button.active) {
        this.scene.tweens.killTweensOf(button);
        this.group.remove(button, true, true);
      }
    });

    this.lastSpawnY = platform.y;
    return true;
  }

  // кнопка нажата: меняем кадр, показываем всплывающую подпись
  trigger(button: Phaser.GameObjects.Sprite): void {
    button.setData('used', true);

    const body = button.body as Phaser.Physics.Arcade.Body;
    body.enable = false;

    button.setTexture(
      this.pressedTextureKey,
      this.frameFor(this.pressedTextureKey, config.SHIELD_BUTTON_PRESSED_FRAME),
    );

    const popup = this.scene.add
      .text(button.x, button.y - config.TILE_SIZE * config.SPRITE_SCALE, 'ЩИТ!', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        color: '#38bdf8',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.scene.tweens.add({
      targets: popup,
      y: popup.y - config.SHIELD_POPUP_RISE,
      alpha: 0,
      duration: config.SHIELD_POPUP_MS,
      onComplete: () => popup.destroy(),
    });
  }

  removeBelow(limitY: number): void {
    const outdated: Phaser.GameObjects.Sprite[] = [];

    for (const child of this.group.children.values()) {
      const button = child as Phaser.GameObjects.Sprite;
      if (button.y > limitY) {
        outdated.push(button);
      }
    }

    outdated.forEach((button) => {
      this.scene.tweens.killTweensOf(button);
      this.group.remove(button, true, true);
    });
  }

  // если вырезать текстуру не удалось, берём кадр прямо из атласа
  private frameFor(textureKey: string, atlasFrame: number): number | undefined {
    return textureKey === config.TILE_SHEET_KEY ? atlasFrame : undefined;
  }

  // вырезаем кадр кнопки с прозрачным отступом 1 px, чтобы при движении камеры WebGL не цеплял соседние тайлы
  private ensureTexture(textureKey: string, frame: number): string {
    if (this.scene.textures.exists(textureKey)) {
      return textureKey;
    }

    const size = config.TILE_SIZE + SHIELD_TEXTURE_PADDING * 2;
    const canvas = this.scene.textures.createCanvas(textureKey, size, size);
    if (!canvas) {
      return config.TILE_SHEET_KEY;
    }

    canvas.drawFrame(
      config.TILE_SHEET_KEY,
      frame,
      SHIELD_TEXTURE_PADDING,
      SHIELD_TEXTURE_PADDING,
    );
    canvas.setFilter(Phaser.Textures.FilterMode.NEAREST);

    return textureKey;
  }
}