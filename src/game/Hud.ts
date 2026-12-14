import Phaser from 'phaser';
import * as config from './GameConfig';
import { ensurePaddedTexture, textStyle } from './Utils';

export interface HudActions {
  onTogglePause: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export class Hud {
  private readonly scene: Phaser.Scene;
  private scoreDigits: Phaser.GameObjects.Image[] = [];
  private hearts: Phaser.GameObjects.Image[] = [];
  private readonly statusText: Phaser.GameObjects.Text;
  private readonly pauseOverlay: Phaser.GameObjects.Rectangle;
  private readonly pauseItems: Phaser.GameObjects.Components.Visible[] = [];
  private shieldIcon!: Phaser.GameObjects.Image;
  private shieldBarBack!: Phaser.GameObjects.Rectangle;
  private shieldBar!: Phaser.GameObjects.Rectangle;
  private readonly heartFullTextureKey: string;
  private readonly heartEmptyTextureKey: string;

  constructor(scene: Phaser.Scene, isMobile: boolean, actions: HudActions) {
    this.scene = scene;
    const { width, height } = scene.scale;
    const compact = width < config.COMPACT_WIDTH;

    this.heartFullTextureKey = ensurePaddedTexture(
      scene,
      config.HEART_FULL_TEXTURE_KEY,
      config.HEART_FULL_FRAME,
    );
    this.heartEmptyTextureKey = ensurePaddedTexture(
      scene,
      config.HEART_EMPTY_TEXTURE_KEY,
      config.HEART_EMPTY_FRAME,
    );

    this.createScoreCoin();
    this.updateScore(0);
    this.createHearts(width);
    this.createShieldIndicator();

    scene.add
      .text(
        width - config.HUD_MARGIN,
        config.HUD_MENU_BUTTON_Y,
        'МЕНЮ',
        textStyle(18, config.TEXT_COLOR_LIGHT),
      )
      .setOrigin(1, 0)
      .setDepth(config.HUD_DEPTH)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => actions.onTogglePause());

    this.statusText = scene.add
      .text(
        width / 2,
        height / 2,
        '',
        textStyle(compact ? 26 : 32, config.TEXT_COLOR_WHITE, {
          align: 'center',
          wrapWidth: width - config.SCREEN_TEXT_MARGIN,
        }),
      )
      .setOrigin(0.5)
      .setDepth(config.HUD_DEPTH)
      .setScrollFactor(0);

    this.pauseOverlay = scene.add
      .rectangle(
        width / 2,
        height / 2,
        width,
        height,
        config.PAUSE_OVERLAY_COLOR,
        config.PAUSE_OVERLAY_ALPHA,
      )
      .setDepth(config.PAUSE_OVERLAY_DEPTH)
      .setScrollFactor(0)
      .setVisible(false)
      .setInteractive();

    this.createPauseMenu(isMobile, actions);
  }

  // экран конца игры
  showGameOver(message: string, score: number, onRestart: () => void, onMenu: () => void): void {
    const { width, height } = this.scene.scale;
    const cx = width / 2;
    const cy = height / 2;
    const panelWidth = Math.min(width - config.PANEL_MARGIN, config.PANEL_MAX_WIDTH);

    this.scene.add
      .rectangle(cx, cy, width, height, config.PAUSE_OVERLAY_COLOR, config.GAME_OVER_OVERLAY_ALPHA)
      .setDepth(config.GAME_OVER_OVERLAY_DEPTH)
      .setScrollFactor(0)
      .setInteractive();

    this.scene.add
      .rectangle(
        cx,
        cy,
        panelWidth,
        config.GAME_OVER_PANEL_HEIGHT,
        config.UI_DARK_COLOR,
        config.UI_PANEL_ALPHA,
      )
      .setStrokeStyle(config.PANEL_STROKE, config.UI_BORDER_COLOR, config.UI_BORDER_ALPHA)
      .setDepth(config.GAME_OVER_PANEL_DEPTH)
      .setScrollFactor(0);

    const [restartY, menuY] = config.GAME_OVER_BUTTON_OFFSETS_Y;

    this.addPanelText(cx, cy + config.GAME_OVER_TITLE_OFFSET_Y, message, 30, config.TEXT_COLOR_ACCENT, true);
    this.addPanelText(
      cx,
      cy + config.GAME_OVER_SCORE_OFFSET_Y,
      `Результат: ${score} очков`,
      22,
      config.TEXT_COLOR_PANEL,
    );
    this.addButton(cx, cy + restartY, 'ИГРАТЬ СНОВА', config.BUTTON_GREEN, onRestart);
    this.addButton(cx, cy + menuY, 'В МЕНЮ', config.BUTTON_BLUE, onMenu);
  }

  // уведомление о новом общем рекорде
  celebrateRecord(): void {
    const { width, height } = this.scene.scale;

    const banner = this.scene.add
      .text(
        width / 2,
        height / 2 - config.RECORD_BANNER_OFFSET_Y,
        'НОВЫЙ РЕКОРД!',
        textStyle(36, config.TEXT_COLOR_ACCENT, {
          bold: true,
          strokeThickness: config.PAUSE_TITLE_STROKE_THICKNESS,
        }),
      )
      .setOrigin(0.5)
      .setDepth(config.RECORD_BANNER_DEPTH)
      .setScrollFactor(0)
      .setScale(0);

    this.scene.tweens.add({
      targets: banner,
      scale: 1,
      duration: config.RECORD_BANNER_POP_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: banner,
          scale: config.RECORD_BANNER_PULSE_SCALE,
          duration: config.RECORD_BANNER_PULSE_MS,
          yoyo: true,
          repeat: -1,
        });
      },
    });

    for (let i = 0; i < config.RECORD_CONFETTI_COUNT; i++) {
      this.dropConfetti(width, height);
    }
  }

  updateScore(score: number): void {
    const digits = String(score);
    const step = config.TILE_SIZE * config.SPRITE_SCALE;

    while (this.scoreDigits.length < digits.length) {
      const digit = this.scene.add
        .image(
          config.HUD_MARGIN + (this.scoreDigits.length + 1) * step,
          config.HUD_MARGIN,
          config.TILE_SHEET_KEY,
          config.DIGIT_FIRST_FRAME,
        )
        .setOrigin(0, 0)
        .setScale(config.SPRITE_SCALE)
        .setDepth(config.HUD_DEPTH)
        .setScrollFactor(0);

      this.scoreDigits.push(digit);
    }

    digits.split('').forEach((char, index) => {
      this.scoreDigits[index].setFrame(config.DIGIT_FIRST_FRAME + Number(char));
    });
  }

  updateHearts(lives: number): void {
    this.hearts.forEach((heart, index) => {
      this.applyHeartTexture(heart, index < lives);
    });
  }

  popLostHeart(lostIndex: number): void {
    const lostHeart = this.hearts[lostIndex];
    if (lostHeart) {
      this.scene.tweens.add({
        targets: lostHeart,
        scale: config.SPRITE_SCALE * config.HEART_POP_SCALE,
        duration: config.HEART_POP_MS,
        yoyo: true,
      });
    }
  }

  showShield(): void {
    this.setShieldVisible(true);
    this.updateShield(1);
  }

  hideShield(): void {
    this.setShieldVisible(false);
  }

  updateShield(ratio: number): void {
    this.shieldBar.setScale(Phaser.Math.Clamp(ratio, 0, 1), 1);
  }

  setStatus(text: string): void {
    this.statusText.setText(text);
  }

  setPaused(paused: boolean): void {
    this.pauseOverlay.setVisible(paused);
    this.pauseItems.forEach((item) => item.setVisible(paused));
  }

  private dropConfetti(width: number, height: number): void {
    const piece = this.scene.add
      .rectangle(
        Phaser.Math.Between(0, width),
        -config.RECORD_CONFETTI_MARGIN,
        config.RECORD_CONFETTI_WIDTH,
        config.RECORD_CONFETTI_HEIGHT,
        Phaser.Utils.Array.GetRandom([...config.RECORD_CONFETTI_COLORS]),
      )
      .setDepth(config.RECORD_CONFETTI_DEPTH)
      .setScrollFactor(0)
      .setAngle(Phaser.Math.Between(0, config.RECORD_CONFETTI_SPIN));

    this.scene.tweens.add({
      targets: piece,
      x: piece.x + Phaser.Math.Between(-config.RECORD_CONFETTI_DRIFT, config.RECORD_CONFETTI_DRIFT),
      y: height + config.RECORD_CONFETTI_MARGIN,
      angle:
        piece.angle +
        Phaser.Math.Between(-config.RECORD_CONFETTI_SPIN, config.RECORD_CONFETTI_SPIN),
      duration: Phaser.Math.Between(config.RECORD_CONFETTI_MIN_MS, config.RECORD_CONFETTI_MAX_MS),
      delay: Phaser.Math.Between(0, config.RECORD_CONFETTI_MAX_DELAY_MS),
      onComplete: () => piece.destroy(),
    });
  }

  private createScoreCoin(): void {
    this.scene.add
      .image(config.HUD_MARGIN, config.HUD_MARGIN, config.TILE_SHEET_KEY, config.COIN_FRAME)
      .setOrigin(0, 0)
      .setScale(config.SPRITE_SCALE)
      .setDepth(config.HUD_DEPTH)
      .setScrollFactor(0);
  }

  // меню паузы
  private createPauseMenu(isMobile: boolean, actions: HudActions): void {
    const { width, height } = this.scene.scale;
    const cx = width / 2;
    const cy = height / 2;
    const panelWidth = Math.min(width - config.PANEL_MARGIN, config.PANEL_MAX_WIDTH);
    const depth = config.PAUSE_CONTENT_DEPTH;

    const controlsText = isMobile
      ? 'Зажимай края экрана\nПопадай на платформы\nПрыжок автоматический'
      : '← → или A D — движение\nP или Esc — пауза\nПрыжок автоматический';

    const panel = this.scene.add
      .rectangle(
        cx,
        cy,
        panelWidth,
        config.PAUSE_PANEL_HEIGHT,
        config.UI_DARK_COLOR,
        config.UI_PANEL_ALPHA,
      )
      .setStrokeStyle(config.PANEL_STROKE, config.UI_BORDER_COLOR, config.UI_BORDER_ALPHA)
      .setDepth(config.PAUSE_PANEL_DEPTH)
      .setScrollFactor(0);

    const title = this.addPanelText(
      cx,
      cy + config.PAUSE_TITLE_OFFSET_Y,
      'МЕНЮ',
      30,
      config.TEXT_COLOR_ACCENT,
      true,
      depth,
    );

    const controls = this.scene.add
      .text(
        cx,
        cy + config.PAUSE_CONTROLS_OFFSET_Y,
        controlsText,
        textStyle(18, config.TEXT_COLOR_PANEL, {
          align: 'center',
          lineSpacing: 6,
          wrapWidth: panelWidth - config.PANEL_MARGIN,
        }),
      )
      .setOrigin(0.5, 0)
      .setDepth(depth)
      .setScrollFactor(0);

    const buttons: [string, number, () => void][] = [
      ['ПРОДОЛЖИТЬ', config.BUTTON_GREEN, actions.onTogglePause],
      ['ИГРАТЬ ЗАНОВО', config.BUTTON_ORANGE, actions.onRestart],
      ['В ГЛАВНОЕ МЕНЮ', config.BUTTON_BLUE, actions.onMenu],
    ];

    this.pauseItems.push(panel, title, controls);
    buttons.forEach(([label, color, onClick], index) => {
      const offsetY = config.PAUSE_BUTTON_OFFSETS_Y[index];
      this.pauseItems.push(...this.addButton(cx, cy + offsetY, label, color, onClick, depth));
    });
    this.pauseItems.forEach((item) => item.setVisible(false));
  }

  private addPanelText(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color: string,
    bold = false,
    depth: number = config.GAME_OVER_CONTENT_DEPTH,
  ): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, text, textStyle(fontSize, color, { bold, align: 'center' }))
      .setOrigin(0.5)
      .setDepth(depth)
      .setScrollFactor(0);
  }

  private addButton(
    x: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
    depth: number = config.GAME_OVER_CONTENT_DEPTH,
  ): [Phaser.GameObjects.Rectangle, Phaser.GameObjects.Text] {
    const button = this.scene.add
      .rectangle(x, y, config.BUTTON_WIDTH, config.BUTTON_HEIGHT, color)
      .setStrokeStyle(config.BUTTON_STROKE, config.UI_DARK_COLOR)
      .setDepth(depth)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onClick);

    const text = this.addPanelText(x, y, label, 20, config.TEXT_COLOR_WHITE, true, depth);
    return [button, text];
  }

  private setShieldVisible(visible: boolean): void {
    this.shieldIcon.setVisible(visible);
    this.shieldBarBack.setVisible(visible);
    this.shieldBar.setVisible(visible);
  }

  // иконка щита и полоска оставшегося времени под счётом
  private createShieldIndicator(): void {
    const size = config.TILE_SIZE * config.SPRITE_SCALE;
    const barX = config.HUD_MARGIN + size + config.SHIELD_HUD_GAP;
    const centerY = config.SHIELD_HUD_Y + size / 2;

    this.shieldIcon = this.scene.add
      .image(
        config.HUD_MARGIN,
        config.SHIELD_HUD_Y,
        config.TILE_SHEET_KEY,
        config.SHIELD_BUTTON_IDLE_FRAME,
      )
      .setOrigin(0, 0)
      .setScale(config.SPRITE_SCALE)
      .setDepth(config.HUD_DEPTH)
      .setScrollFactor(0);

    this.shieldBarBack = this.scene.add
      .rectangle(
        barX,
        centerY,
        config.SHIELD_BAR_WIDTH,
        config.SHIELD_BAR_HEIGHT,
        config.UI_DARK_COLOR,
      )
      .setOrigin(0, 0.5)
      .setStrokeStyle(config.SHIELD_BAR_BORDER, config.UI_BORDER_COLOR, config.UI_BORDER_ALPHA)
      .setDepth(config.HUD_DEPTH)
      .setScrollFactor(0);

    this.shieldBar = this.scene.add
      .rectangle(
        barX,
        centerY,
        config.SHIELD_BAR_WIDTH,
        config.SHIELD_BAR_HEIGHT,
        config.SHIELD_COLOR,
      )
      .setOrigin(0, 0.5)
      .setDepth(config.HUD_DEPTH + 1)
      .setScrollFactor(0);

    this.hideShield();
  }

  private applyHeartTexture(heart: Phaser.GameObjects.Image, full: boolean): void {
    const key = full ? this.heartFullTextureKey : this.heartEmptyTextureKey;
    if (key === config.TILE_SHEET_KEY) {
      heart.setTexture(key, full ? config.HEART_FULL_FRAME : config.HEART_EMPTY_FRAME);
    } else {
      heart.setTexture(key);
    }
  }

  // жизни
  private createHearts(width: number): void {
    const size = config.TILE_SIZE * config.SPRITE_SCALE;
    const total = config.PLAYER_LIVES * size + (config.PLAYER_LIVES - 1) * config.HEART_GAP;
    const startX = width - config.HUD_MARGIN - total;

    this.hearts = [];

    for (let index = 0; index < config.PLAYER_LIVES; index++) {
      const heart = this.scene.add
        .image(
          startX + index * (size + config.HEART_GAP) + size / 2,
          config.HUD_MARGIN + size / 2,
          this.heartFullTextureKey,
          this.heartFullTextureKey === config.TILE_SHEET_KEY ? config.HEART_FULL_FRAME : undefined,
        )
        .setScale(config.SPRITE_SCALE)
        .setDepth(config.HUD_DEPTH)
        .setScrollFactor(0);

      this.hearts.push(heart);
    }
  }
}