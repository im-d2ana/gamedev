import Phaser from 'phaser';
import * as config from './GameConfig';

export class Hud {
  private readonly scene: Phaser.Scene;
  private scoreDigits: Phaser.GameObjects.Image[] = [];
  private hearts: Phaser.GameObjects.Image[] = [];
  private readonly statusText: Phaser.GameObjects.Text;
  private readonly pauseOverlay: Phaser.GameObjects.Rectangle;
  private readonly pauseText: Phaser.GameObjects.Text;
  private readonly pauseHint: Phaser.GameObjects.Text;
  private shieldIcon!: Phaser.GameObjects.Image;
  private shieldBarBack!: Phaser.GameObjects.Rectangle;
  private shieldBar!: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, isMobile = false, onTogglePause?: () => void) {
    this.scene = scene;
    const { width, height } = scene.scale;
    const compact = width < 700;

    const controlHint = isMobile
      ? 'Удерживай левый или правый край экрана'
      : '← → или A D — движение   |   P или Esc — пауза';
    const jumpHint = isMobile
      ? 'Двигайся влево-вправо и попадай на платформы!'
      : 'Двигайся влево-вправо и попадай на платформы!';

    scene.add
      .text(width / 2, 20, controlHint, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '14px' : '16px',
        color: '#e2e8f0',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
        align: 'center',
        wordWrap: { width: width - 48 },
      })
      .setOrigin(0.5, 0)
      .setDepth(100)
      .setScrollFactor(0);

    scene.add
      .text(width / 2, 44, jumpHint, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '14px' : '16px',
        color: '#e2e8f0',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
        align: 'center',
        wordWrap: { width: width - 48 },
      })
      .setOrigin(0.5, 0)
      .setDepth(100)
      .setScrollFactor(0);

    this.updateScore(0);
    this.createHearts(width);
    this.createShieldIndicator();

    if (isMobile && onTogglePause) {
      const pauseButton = scene.add
        .text(width - config.HUD_MARGIN, 66, 'ПАУЗА', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '14px',
          color: '#e2e8f0',
          stroke: config.HUD_STROKE_COLOR,
          strokeThickness: config.HUD_STROKE_THICKNESS,
        })
        .setOrigin(1, 0)
        .setDepth(100)
        .setScrollFactor(0)
        .setInteractive({ useHandCursor: true });

      pauseButton.on('pointerdown', () => onTogglePause());
    }

    this.statusText = scene.add
      .text(width / 2, height / 2, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: compact ? '26px' : '32px',
        color: '#ffffff',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
        align: 'center',
        wordWrap: { width: width - 48 },
      })
      .setOrigin(0.5)
      .setDepth(100)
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
      .setDepth(190)
      .setScrollFactor(0)
      .setVisible(false);

    if (isMobile && onTogglePause) {
      this.pauseOverlay.setInteractive();
      this.pauseOverlay.on('pointerdown', () => onTogglePause());
    }

    this.pauseText = scene.add
      .text(width / 2, height / 2 - 20, 'ПАУЗА', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '56px',
        color: '#ffffff',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.PAUSE_TITLE_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(200)
      .setScrollFactor(0)
      .setVisible(false);

    this.pauseHint = scene.add
      .text(width / 2, height / 2 + 40, isMobile ? 'Нажми на экран — продолжить' : 'P или Esc — продолжить', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '20px',
        color: '#e2e8f0',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(200)
      .setScrollFactor(0)
      .setVisible(false);
  }

  // экран конца игры: результат и два выбора — сыграть снова или вернуться в меню
  showGameOver(message: string, score: number, onRestart: () => void, onMenu: () => void): void {
    const { width, height } = this.scene.scale;
    const panelWidth = Math.min(width - 40, 460);

    this.scene.add
      .rectangle(width / 2, height / 2, width, height, config.PAUSE_OVERLAY_COLOR, 0.72)
      .setDepth(210)
      .setScrollFactor(0)
      .setInteractive();

    this.scene.add
      .rectangle(width / 2, height / 2, panelWidth, 330, 0x161236, 0.92)
      .setStrokeStyle(4, 0xffffff, 0.4)
      .setDepth(211)
      .setScrollFactor(0);

    this.addPanelText(width / 2, height / 2 - 110, message, '30px', '#facc15', true);
    this.addPanelText(width / 2, height / 2 - 50, `Результат: ${score} очков`, '22px', '#f1f5f9');
    this.addButton(width / 2, height / 2 + 30, 'ИГРАТЬ СНОВА', 0x22c55e, onRestart);
    this.addButton(width / 2, height / 2 + 100, 'В МЕНЮ', 0x3b82f6, onMenu);
  }

  // праздничное уведомление о новом общем рекорде: надпись и конфетти поверх экрана конца игры
  celebrateRecord(): void {
    const { width, height } = this.scene.scale;

    const banner = this.scene.add
      .text(width / 2, height / 2 - config.RECORD_BANNER_OFFSET_Y, 'НОВЫЙ РЕКОРД!', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#facc15',
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.PAUSE_TITLE_STROKE_THICKNESS,
      })
      .setOrigin(0.5)
      .setDepth(230)
      .setScrollFactor(0)
      .setScale(0);

    // надпись вылетает с отскоком, затем пульсирует
    this.scene.tweens.add({
      targets: banner,
      scale: 1,
      duration: config.RECORD_BANNER_POP_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({ targets: banner, scale: 1.1, duration: 400, yoyo: true, repeat: -1 });
      },
    });

    for (let i = 0; i < config.RECORD_CONFETTI_COUNT; i++) {
      const piece = this.scene.add
        .rectangle(
          Phaser.Math.Between(0, width),
          -20,
          10,
          14,
          Phaser.Utils.Array.GetRandom([...config.RECORD_CONFETTI_COLORS]),
        )
        .setDepth(225)
        .setScrollFactor(0)
        .setAngle(Phaser.Math.Between(0, 360));

      this.scene.tweens.add({
        targets: piece,
        x: piece.x + Phaser.Math.Between(-80, 80),
        y: height + 20,
        angle: piece.angle + Phaser.Math.Between(-360, 360),
        duration: Phaser.Math.Between(1200, 2400),
        delay: Phaser.Math.Between(0, 600),
        onComplete: () => piece.destroy(),
      });
    }
  }

  // очки рисуются цифрами из набора; новые цифры добавляются, когда число становится длиннее
  updateScore(score: number): void {
    const digits = String(score);
    const step = config.TILE_SIZE * config.SPRITE_SCALE;

    while (this.scoreDigits.length < digits.length) {
      const digit = this.scene.add
        .image(
          config.HUD_MARGIN + this.scoreDigits.length * step,
          config.HUD_MARGIN,
          config.TILE_SHEET_KEY,
          config.DIGIT_FIRST_FRAME,
        )
        .setOrigin(0, 0)
        .setScale(config.SPRITE_SCALE)
        .setDepth(100)
        .setScrollFactor(0);

      this.scoreDigits.push(digit);
    }

    digits.split('').forEach((char, index) => {
      this.scoreDigits[index].setFrame(config.DIGIT_FIRST_FRAME + Number(char));
    });
  }

  updateHearts(lives: number): void {
    this.hearts.forEach((heart, index) => {
      heart.setFrame(index < lives ? config.HEART_FULL_FRAME : config.HEART_EMPTY_FRAME);
    });
  }

  // при любой потере жизни потерянное сердце на мгновение увеличивается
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
    this.pauseText.setVisible(paused);
    this.pauseHint.setVisible(paused);
  }

  private addPanelText(
    x: number,
    y: number,
    text: string,
    fontSize: string,
    color: string,
    bold = false,
  ): void {
    this.scene.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize,
        fontStyle: bold ? 'bold' : 'normal',
        color,
        stroke: config.HUD_STROKE_COLOR,
        strokeThickness: config.HUD_STROKE_THICKNESS,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(212)
      .setScrollFactor(0);
  }

  private addButton(x: number, y: number, label: string, color: number, onClick: () => void): void {
    this.scene.add
      .rectangle(x, y, 260, 50, color)
      .setStrokeStyle(3, 0x161236)
      .setDepth(212)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onClick);

    this.addPanelText(x, y, label, '20px', '#ffffff', true);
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
      .setDepth(100)
      .setScrollFactor(0);

    this.shieldBarBack = this.scene.add
      .rectangle(barX, centerY, config.SHIELD_BAR_WIDTH, config.SHIELD_BAR_HEIGHT, 0x161236)
      .setOrigin(0, 0.5)
      .setStrokeStyle(2, 0xffffff, 0.4)
      .setDepth(100)
      .setScrollFactor(0);

    this.shieldBar = this.scene.add
      .rectangle(barX, centerY, config.SHIELD_BAR_WIDTH, config.SHIELD_BAR_HEIGHT, config.SHIELD_COLOR)
      .setOrigin(0, 0.5)
      .setDepth(101)
      .setScrollFactor(0);

    this.hideShield();
  }

  // жизни: полное сердце — жизнь есть, пустое — потеряна (теряются справа налево)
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
          config.TILE_SHEET_KEY,
          config.HEART_FULL_FRAME,
        )
        .setScale(config.SPRITE_SCALE)
        .setDepth(100)
        .setScrollFactor(0);

      this.hearts.push(heart);
    }
  }
}