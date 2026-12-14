import Phaser from 'phaser';
import * as config from './GameConfig';

interface TextOptions {
  bold?: boolean;
  align?: 'left' | 'center' | 'right';
  strokeThickness?: number;
  lineSpacing?: number;
  wrapWidth?: number;
}

// единый стиль текста игры
export function textStyle(
  fontSize: number,
  color: string,
  options: TextOptions = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  const style: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: config.FONT_FAMILY,
    fontSize: `${fontSize}px`,
    fontStyle: options.bold ? 'bold' : 'normal',
    color,
    stroke: config.HUD_STROKE_COLOR,
    strokeThickness: options.strokeThickness ?? config.HUD_STROKE_THICKNESS,
  };

  if (options.align !== undefined) {
    style.align = options.align;
  }
  if (options.lineSpacing !== undefined) {
    style.lineSpacing = options.lineSpacing;
  }
  if (options.wrapWidth !== undefined) {
    style.wordWrap = { width: options.wrapWidth };
  }

  return style;
}

// вырезаем кадр атласа в отдельную текстуру с прозрачным отступом
export function ensurePaddedTexture(scene: Phaser.Scene, textureKey: string, frame: number): string {
  if (scene.textures.exists(textureKey)) {
    return textureKey;
  }

  const size = config.TILE_SIZE + config.TEXTURE_PADDING * 2;
  const canvas = scene.textures.createCanvas(textureKey, size, size);
  if (!canvas) {
    return config.TILE_SHEET_KEY;
  }

  canvas.drawFrame(config.TILE_SHEET_KEY, frame, config.TEXTURE_PADDING, config.TEXTURE_PADDING);
  canvas.setFilter(Phaser.Textures.FilterMode.NEAREST);

  return textureKey;
}

// всплывающая надпись: поднимается и исчезает
export function showPopup(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color: string,
  fontSize: number,
  rise: number,
  durationMs: number,
): void {
  const popup = scene.add
    .text(x, y, text, textStyle(fontSize, color))
    .setOrigin(0.5)
    .setDepth(config.POPUP_DEPTH);

  scene.tweens.add({
    targets: popup,
    y: y - rise,
    alpha: 0,
    duration: durationMs,
    onComplete: () => popup.destroy(),
  });
}

// удаляет объекты группы, ушедшие ниже границы экрана
export function removeSpritesBelow(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.Group,
  limitY: number,
): void {
  const outdated = group
    .getChildren()
    .filter((child) => (child as Phaser.GameObjects.Sprite).y > limitY);

  outdated.forEach((child) => {
    scene.tweens.killTweensOf(child);
    group.remove(child, true, true);
  });
}