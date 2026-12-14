import Phaser from 'phaser';
import * as config from './GameConfig';
import { fetchRecord } from './Record';
import {
  buySkin,
  getCoins,
  getSelectedSkin,
  isSkinOwned,
  setSelectedSkin,
  skinPrice,
} from './Shop';
import { textStyle } from './Utils';

interface SkinCard {
  frame: number;
  card: Phaser.GameObjects.Rectangle;
  sprite: Phaser.GameObjects.Sprite;
  // монетка и цена под карточкой, пока скин не куплен
  priceTag: Phaser.GameObjects.GameObject[];
}

export class MenuScene extends Phaser.Scene {
  private selectedFrame: number = config.PLAYER_FRAME;
  private skinCards: SkinCard[] = [];
  private starting = false;
  private walletText!: Phaser.GameObjects.Text;
  private playButton!: Phaser.GameObjects.Rectangle;
  private playLabel!: Phaser.GameObjects.Text;
  private playCoin!: Phaser.GameObjects.Image;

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
    this.selectedFrame = getSelectedSkin();

    const { width, height } = this.scale;
    const compact = width < config.COMPACT_WIDTH;
    // блок меню стоит по центру экрана по вертикали
    const top = Math.max(0, Math.round((height - config.MENU_LAYOUT_HEIGHT) / 2));

    this.add
      .tileSprite(0, 0, width, height, config.BACKGROUND_SHEET_KEY, config.BACKGROUND_FRAME)
      .setOrigin(0, 0)
      .setDepth(config.DEPTH_BACKGROUND)
      .setTileScale(config.SPRITE_SCALE);

    this.createWallet();

    this.addText(width / 2, top + config.MENU_TITLE_Y, 'PLATFORM JUMP', compact ? 40 : 52, config.TEXT_COLOR_ACCENT, true);
    this.createRecordText(width / 2, top + config.MENU_RECORD_Y);

    this.addText(width / 2, top + config.MENU_SKINS_LABEL_Y, 'ВЫБЕРИ СКИН', 20, config.TEXT_COLOR_ACCENT, true);
    this.createSkinGallery(width, top + config.MENU_SKINS_Y);

    this.addText(width / 2, top + config.MENU_CONTROLS_LABEL_Y, 'УПРАВЛЕНИЕ', 20, config.TEXT_COLOR_ACCENT, true);
    this.addText(
      width / 2,
      top + config.MENU_CONTROLS_Y,
      this.controlsText(),
      compact ? 16 : 18,
      config.TEXT_COLOR_PANEL,
      false,
      0,
    );

    this.createPlayButton(width / 2, top + config.MENU_PLAY_Y);
    this.refreshPlayButton();

    this.input.keyboard?.on('keydown-ENTER', () => this.activate());
    this.input.keyboard?.on('keydown-SPACE', () => this.activate());
  }

  // кошелёк в левом верхнем углу: монетка и количество монет
  private createWallet(): void {
    const size = config.TILE_SIZE * config.SPRITE_SCALE;
    const centerY = config.HUD_MARGIN + size / 2;

    this.add
      .image(config.HUD_MARGIN + size / 2, centerY, config.TILE_SHEET_KEY, config.COIN_FRAME)
      .setScale(config.SPRITE_SCALE);

    this.walletText = this.add
      .text(
        config.HUD_MARGIN + size + config.MENU_WALLET_GAP,
        centerY,
        String(getCoins()),
        textStyle(28, config.TEXT_COLOR_ACCENT, { bold: true }),
      )
      .setOrigin(0, 0.5);
  }

  // общий рекорд: сначала показываем то, что уже известно, затем обновляем с сервера
  private createRecordText(x: number, y: number): void {
    const known = this.registry.get(config.RECORD_REGISTRY_KEY) as number | undefined;
    const recordText = this.addText(x, y, this.recordLabel(known), 22, config.TEXT_COLOR_LIGHT);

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
    if (config.isMobileDevice()) {
      return [
        'Нажми и держи левую или правую половину экрана — движение',
        'Кнопка МЕНЮ — пауза, управление и выход',
        'Прыжок автоматический',
      ].join('\n');
    }

    return ['← → или A D — движение', 'P или Esc — пауза', 'Прыжок автоматический'].join('\n');
  }

  private createSkinGallery(width: number, y: number): void {
    const count = config.SKIN_FRAMES.length;
    const step = Math.min(config.SKIN_CARD_STEP, (width - config.MENU_GALLERY_MARGIN) / count);
    const startX = width / 2 - (step * (count - 1)) / 2;

    config.SKIN_FRAMES.forEach((frame, index) => {
      const x = startX + index * step;

      const card = this.add
        .rectangle(x, y, config.SKIN_CARD_SIZE, config.SKIN_CARD_SIZE, config.MENU_CARD_COLOR, 0.7)
        .setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => this.selectSkin(frame));

      const sprite = this.add
        .sprite(x, y, config.CHARACTER_SHEET_KEY, frame)
        .setScale(config.SKIN_PREVIEW_SCALE);

      const priceTag = isSkinOwned(frame)
        ? []
        : this.createPriceTag(
            x,
            y + config.SKIN_CARD_SIZE / 2 + config.MENU_PRICE_OFFSET_Y,
            skinPrice(frame),
          );

      this.skinCards.push({ frame, card, sprite, priceTag });
    });

    this.refreshSkinCards();
  }

  // монетка и цена по центру под карточкой
  private createPriceTag(centerX: number, y: number, price: number): Phaser.GameObjects.GameObject[] {
    const icon = this.add.image(0, y, config.TILE_SHEET_KEY, config.COIN_FRAME);
    const text = this.add
      .text(
        0,
        y,
        String(price),
        textStyle(16, config.TEXT_COLOR_ACCENT, {
          bold: true,
          strokeThickness: config.MENU_PRICE_STROKE,
        }),
      )
      .setOrigin(0, 0.5);

    const left = centerX - (icon.width + config.MENU_PRICE_GAP + text.width) / 2;
    icon.setX(left + icon.width / 2);
    text.setX(left + icon.width + config.MENU_PRICE_GAP);

    return [icon, text];
  }

  // нажатие на скин выбирает его; чужой скин только показывается, а играть им нельзя, пока не куплен
  private selectSkin(frame: number): void {
    this.selectedFrame = frame;
    setSelectedSkin(frame);
    this.refreshSkinCards();
    this.refreshPlayButton();
  }

  // у выбранного скина жёлтая рамка, у некупленных скинов приглушённая картинка
  private refreshSkinCards(): void {
    for (const skin of this.skinCards) {
      if (skin.frame === this.selectedFrame) {
        skin.card.setStrokeStyle(config.MENU_CARD_SELECTED_STROKE, config.MENU_SELECTED_COLOR, 1);
      } else {
        skin.card.setStrokeStyle(
          config.MENU_CARD_STROKE,
          config.UI_BORDER_COLOR,
          config.MENU_CARD_BORDER_ALPHA,
        );
      }

      const owned = isSkinOwned(skin.frame);
      skin.sprite.setAlpha(owned ? 1 : config.SKIN_LOCKED_ALPHA);

      // после покупки цена исчезает
      if (owned && skin.priceTag.length > 0) {
        skin.priceTag.forEach((object) => object.destroy());
        skin.priceTag = [];
      }
    }
  }

  private createPlayButton(x: number, y: number): void {
    this.playButton = this.add
      .rectangle(x, y, config.MENU_PLAY_BUTTON_WIDTH, config.MENU_PLAY_BUTTON_HEIGHT, config.BUTTON_GREEN)
      .setStrokeStyle(config.PANEL_STROKE, config.UI_DARK_COLOR)
      .setInteractive({ useHandCursor: true });
    this.playButton.on('pointerdown', () => this.activate());

    this.playLabel = this.addText(x, y, 'ИГРАТЬ', 30, config.TEXT_COLOR_WHITE, true, 0.5);

    this.playCoin = this.add
      .image(
        x - config.MENU_PLAY_BUTTON_WIDTH / 2 + config.MENU_PLAY_COIN_OFFSET,
        y,
        config.TILE_SHEET_KEY,
        config.COIN_FRAME,
      )
      .setScale(config.SPRITE_SCALE)
      .setVisible(false);
  }

  // кнопка зависит от выбранного скина: играть, купить или «не хватает монет»
  private refreshPlayButton(): void {
    if (isSkinOwned(this.selectedFrame)) {
      this.playButton.setFillStyle(config.BUTTON_GREEN);
      this.playLabel.setText('ИГРАТЬ').setFontSize(30);
      this.playCoin.setVisible(false);
      return;
    }

    const price = skinPrice(this.selectedFrame);
    const coins = getCoins();

    this.playCoin.setVisible(true);
    if (coins >= price) {
      this.playButton.setFillStyle(config.BUTTON_ORANGE);
      this.playLabel.setText(`КУПИТЬ ${price}`).setFontSize(26);
    } else {
      this.playButton.setFillStyle(config.BUTTON_GRAY);
      this.playLabel.setText(`НУЖНО ЕЩЁ ${price - coins}`).setFontSize(20);
    }
  }

  // Enter, пробел и кнопка: играть своим скином или купить выбранный
  private activate(): void {
    if (this.starting) {
      return;
    }

    if (isSkinOwned(this.selectedFrame)) {
      this.startGame();
    } else {
      this.tryBuy();
    }
  }

  private tryBuy(): void {
    if (!buySkin(this.selectedFrame)) {
      this.shakeButton();
      return;
    }

    setSelectedSkin(this.selectedFrame);
    this.walletText.setText(String(getCoins()));
    this.refreshSkinCards();
    this.refreshPlayButton();

    const bought = this.skinCards.find((skin) => skin.frame === this.selectedFrame);
    if (bought) {
      this.tweens.add({
        targets: bought.sprite,
        scale: config.SKIN_PREVIEW_SCALE * config.MENU_BOUGHT_SCALE,
        duration: config.MENU_BOUGHT_MS,
        yoyo: true,
      });
    }
  }

  // не хватает монет: кнопка коротко трясётся
  private shakeButton(): void {
    // пока идёт тряска, повторные нажатия её не накладывают
    if (this.tweens.isTweening(this.playButton)) {
      return;
    }

    this.tweens.add({
      targets: [this.playButton, this.playLabel, this.playCoin],
      x: `+=${config.MENU_SHAKE_PX}`,
      duration: config.MENU_SHAKE_MS,
      yoyo: true,
      repeat: config.MENU_SHAKE_REPEATS,
    });
  }

  private startGame(): void {
    this.starting = true;
    // выбранный (и уже купленный) скин лежит в Shop, GameScene возьмёт его оттуда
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
      .text(
        x,
        y,
        text,
        textStyle(size, color, {
          bold,
          align: 'center',
          lineSpacing: 6,
          wrapWidth: this.scale.width - config.SCREEN_TEXT_MARGIN,
        }),
      )
      .setOrigin(0.5, originY);
  }
}