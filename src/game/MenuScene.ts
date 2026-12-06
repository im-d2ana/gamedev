import Phaser from 'phaser';
import * as config from './GameConfig';
import { isMobileDevice } from './GameConfig';
import { fetchRecord } from './Record';

export class MenuScene extends Phaser.Scene {
  private selectedFrame: number = config.PLAYER_FRAME;
  private skinCards: { frame: number; card: Phaser.GameObjects.Rectangle }[] = [];
  private starting = false;

  constructor() {
    super('MenuScene');
  }

  // ресурсы грузятся здесь, потому что меню — первая сцена
  preload(): void {
    this.load.setPath(config.ASSETS_PATH);

    this.load.spritesheet(config.TILE_SHEET_KEY, 'tilemap_packed.png', {
      frameWidth: config.TILE_SIZE,
      frameHeight: config.TILE_SIZE,
    });
    this.load.spritesheet(config.CHARACTER_SHEET_KEY, 'tilemap-characters_packed.png', {
      frameWidth: config.CHARACTER_SIZE,
      frameHeight: config.CHARACTER_SIZE,
    });
    this.load.spritesheet(config.BACKGROUND_SHEET_KEY, 'tilemap-backgrounds_packed.png', {
      frameWidth: config.BACKGROUND_TILE_SIZE,
      frameHeight: config.BACKGROUND_TILE_SIZE,
    });
  }

  create(): void {
    this.textures.get(config.TILE_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get(config.CHARACTER_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get(config.BACKGROUND_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.starting = false;
    this.skinCards = [];
    this.selectedFrame =
      (this.registry.get(config.SKIN_REGISTRY_KEY) as number | undefined) ?? config.PLAYER_FRAME;

    const { width, height } = this.scale;
    const compact = width < 700;
    // блок меню стоит по центру экрана по вертикали
    const top = Math.max(0, Math.round((height - config.MENU_LAYOUT_HEIGHT) / 2));

    this.add
      .tileSprite(0, 0, width, height, config.BACKGROUND_SHEET_KEY, config.BACKGROUND_FRAME)
      .setOrigin(0, 0)
      .setDepth(-10)
      .setTileScale(config.SPRITE_SCALE);

    this.addText(width / 2, top + 50, 'PLATFORM JUMP', compact ? 40 : 52, '#facc15', true);
    this.createRecordText(width / 2, top + 100);

    this.addText(width / 2, top + 150, 'ВЫБЕРИ СКИН', 20, '#facc15', true);
    this.createSkinGallery(width, top + 225);

    this.addText(width / 2, top + 305, 'УПРАВЛЕНИЕ', 20, '#facc15', true);
    this.addText(width / 2, top + 335, this.controlsText(), compact ? 16 : 18, '#f1f5f9', false, 0);

    this.createPlayButton(width / 2, top + 540);

    this.input.keyboard?.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard?.on('keydown-SPACE', () => this.startGame());
  }

  // общий рекорд: сначала показываем то, что уже известно, затем обновляем с сервера
  private createRecordText(x: number, y: number): void {
    const known = this.registry.get(config.RECORD_REGISTRY_KEY) as number | undefined;
    const recordText = this.addText(x, y, this.recordLabel(known), 22, '#e2e8f0');

    void fetchRecord().then((record) => {
      if (record === null || !recordText.active) {
        return;
      }

      this.registry.set(config.RECORD_REGISTRY_KEY, record);
      recordText.setText(this.recordLabel(record));
    });
  }

  private recordLabel(record: number | undefined): string {
    return `РЕКОРД: ${record === undefined ? '—' : record}`;
  }

  private controlsText(): string {
    if (isMobileDevice()) {
      return [
        'Нажми и держи левую или правую половину экрана — движение',
        'Кнопка ПАУЗА — пауза',
        'Прыжок автоматический',
      ].join('\n');
    }

    return ['← → или A D — движение', 'P или Esc — пауза', 'Прыжок автоматический'].join('\n');
  }

  private createSkinGallery(width: number, y: number): void {
    const count = config.SKIN_FRAMES.length;
    const step = Math.min(config.SKIN_CARD_STEP, (width - 40) / count);
    const startX = width / 2 - (step * (count - 1)) / 2;

    config.SKIN_FRAMES.forEach((frame, index) => {
      const x = startX + index * step;

      const card = this.add
        .rectangle(x, y, config.SKIN_CARD_SIZE, config.SKIN_CARD_SIZE, config.MENU_CARD_COLOR, 0.7)
        .setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.selectSkin(frame));

      this.add
        .sprite(x, y, config.CHARACTER_SHEET_KEY, frame)
        .setScale(config.SKIN_PREVIEW_SCALE);

      this.skinCards.push({ frame, card });
    });

    this.refreshSkinCards();
  }

  private selectSkin(frame: number): void {
    this.selectedFrame = frame;
    this.registry.set(config.SKIN_REGISTRY_KEY, frame);
    this.refreshSkinCards();
  }

  // у выбранного скина жёлтая рамка
  private refreshSkinCards(): void {
    for (const { frame, card } of this.skinCards) {
      if (frame === this.selectedFrame) {
        card.setStrokeStyle(4, config.MENU_SELECTED_COLOR, 1);
      } else {
        card.setStrokeStyle(3, 0xffffff, 0.3);
      }
    }
  }

  private createPlayButton(x: number, y: number): void {
    const button = this.add
      .rectangle(x, y, config.MENU_PLAY_BUTTON_WIDTH, config.MENU_PLAY_BUTTON_HEIGHT, 0x22c55e)
      .setStrokeStyle(4, 0x161236)
      .setInteractive({ useHandCursor: true });
    button.on('pointerdown', () => this.startGame());

    this.addText(x, y, 'ИГРАТЬ', 30, '#ffffff', true, 0.5);
  }

  private startGame(): void {
    if (this.starting) {
      return;
    }

    this.starting = true;
    // выбранный скин уже лежит в registry, GameScene возьмёт его оттуда
    this.registry.set(config.SKIN_REGISTRY_KEY, this.selectedFrame);
    this.scene.start('GameScene');
  }

  private addText(
    x: number,
    y: number,
    text: string,
    size: number,
    color: string,
    bold = false,
    originY = 0.5,
  ): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${size}px`,
        fontStyle: bold ? 'bold' : 'normal',
        color,
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: this.scale.width - 48 },
      })
      .setOrigin(0.5, originY);
  }
}