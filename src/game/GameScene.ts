import Phaser from 'phaser';
import * as config from './GameConfig';
import { isMobileDevice } from './GameConfig';
import { Diamonds } from './Diamonds';
import { Enemies } from './Enemies';
import { Hud } from './Hud';
import { Platforms } from './Platforms';
import { Springs } from './Springs';
import { Shields } from './Shields';
import { track } from './Analytics';
import { submitRecord } from './Record';
import { addCoins, getSelectedSkin } from './Shop';

export class GameScene extends Phaser.Scene {
  private static attempt = 0;

  private player!: Phaser.GameObjects.Sprite;
  private platforms!: Platforms;
  private enemies!: Enemies;
  private diamonds!: Diamonds;
  private springs!: Springs;
  private hud!: Hud;
  private background!: Phaser.GameObjects.TileSprite;
  private clouds: { parts: Phaser.GameObjects.Image[]; factor: number }[] = [];
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: Record<'left' | 'right', Phaser.Input.Keyboard.Key>;
  private score = 0;
  private jumpedPlatforms = 0;
  private gameOver = false;
  private lives = 0;
  private invulnerable = false;
  private invulnerableTimer: Phaser.Time.TimerEvent | null = null;
  private bannerTimer: Phaser.Time.TimerEvent | null = null;
  private blinkTween: Phaser.Tweens.Tween | null = null;
  private isPaused = false;
  private isMobile = false;
  private pauseKey?: Phaser.Input.Keyboard.Key;
  private escKey?: Phaser.Input.Keyboard.Key;
  private phase = 1;
  private attemptStartMs = 0;
  private lastPlatformType = 'solid';
  private runId = '';
  private diamondsCollected = 0;
  private springsUsed = 0;
  private shields!: Shields;
  private shieldActive = false;
  private shieldTimer: Phaser.Time.TimerEvent | null = null;
  private shieldAura: Phaser.GameObjects.Arc | null = null;
  private shieldsCollected = 0;

  constructor() {
    super('GameScene');
  }

  create(): void {
    // пиксельная графика без сглаживания (текст при этом остаётся гладким)
    this.textures.get(config.TILE_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get(config.CHARACTER_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get(config.BACKGROUND_SHEET_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);

    this.score = 0;
    this.jumpedPlatforms = 0;
    this.gameOver = false;
    this.isPaused = false;
    this.isMobile = isMobileDevice();
    this.phase = 1;
    this.lives = config.PLAYER_LIVES;
    this.invulnerable = false;
    this.invulnerableTimer = null;
    this.bannerTimer = null;
    this.blinkTween = null;
    this.runId = '';
    this.diamondsCollected = 0;
    this.springsUsed = 0;
    this.shieldActive = false;
    this.shieldTimer = null;
    this.shieldAura = null;
    this.shieldsCollected = 0;

    this.cameras.main.setScroll(0, 0);
    // спрайты рисуются по целым пикселям, иначе пиксельная графика «дрожит» при движении
    this.cameras.main.setRoundPixels(true);

    const { width, height } = this.scale;

    this.background = this.add
      .tileSprite(0, 0, width, height, config.BACKGROUND_SHEET_KEY, config.BACKGROUND_FRAME)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-10)
      .setTileScale(config.SPRITE_SCALE);

    this.createClouds(height);
    this.hud = new Hud(this, this.isMobile, {
      onTogglePause: () => {
        if (!this.gameOver) {
          this.togglePause();
        }
      },
      onRestart: () => this.restartFromPause(),
      onMenu: () => this.leaveToMenu(),
    });

    this.createPlayer();
    this.platforms = new Platforms(this);
    this.enemies = new Enemies(this);
    this.diamonds = new Diamonds(this);
    this.springs = new Springs(this);
    this.shields = new Shields(this);
    this.createControls();

    // проверка пружин идёт раньше платформ, чтобы отскок с пружины не перебивался обычным прыжком
    this.physics.add.overlap(
      this.player,
      this.springs.group,
      (_player, springObject) => this.hitSpring(springObject as Phaser.GameObjects.Sprite),
      undefined,
      this,
    );

    // кнопка щита тоже проверяется раньше платформ, иначе платформа успеет подбросить игрока
    this.physics.add.overlap(
      this.player,
      this.shields.group,
      (_player, buttonObject) => this.hitShield(buttonObject as Phaser.GameObjects.Sprite),
      undefined,
      this,
    );

    // сквозное поведение платформ
    this.physics.add.overlap(
      this.player,
      this.platforms.group,
      (_player, platformObject) => {
        if (this.gameOver) {
          return;
        }
        const platform = platformObject as Phaser.GameObjects.Rectangle;
        const playerBody = this.player.body as Phaser.Physics.Arcade.Body;

        if (playerBody.velocity.y <= 0) {
          return;
        }

        playerBody.setVelocityY(-config.JUMP_SPEED);
        this.lastPlatformType = platform.getData('disappearing') ? 'disappearing' : 'solid';

        if (platform.getData('used')) {
          return;
        }
        platform.setData('used', true);

        this.jumpedPlatforms += 1;
        if (this.phase === 1 && this.jumpedPlatforms >= config.PHASE_2_PLATFORMS) {
          this.startPhase(2, 'ФАЗА 2');
        } else if (this.phase === 2 && this.jumpedPlatforms >= config.PHASE_3_PLATFORMS) {
          this.startPhase(3, 'ФАЗА 3');
        }

        if (platform.getData('disappearing')) {
          this.platforms.scheduleDisappear(platform);
        }
      },
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.player,
      this.enemies.group,
      this.hitEnemy,
      undefined,
      this,
    );

    this.physics.add.overlap(
      this.player,
      this.diamonds.group,
      (_player, diamondObject) => this.collectDiamond(diamondObject as Phaser.GameObjects.Sprite),
      undefined,
      this,
    );

    this.beginRun();
    this.lastPlatformType = 'solid';
  }

  // начало попытки: новый run_id, отсчёт времени и событие game_start
  private beginRun(): void {
    GameScene.attempt += 1;
    this.runId = crypto.randomUUID();
    this.attemptStartMs = performance.now();
    track('game_start', {
      run_id: this.runId,
      attempt: GameScene.attempt,
      platform: this.isMobile ? 'mobile' : 'desktop',
    });
  }

  private elapsedSec(): number {
    return Math.round((performance.now() - this.attemptStartMs) / 1000);
  }

  update(): void {
    // обе клавиши читаются всегда, чтобы нажатие не «залипало» до следующего кадра
    const pausePressed = this.pauseKey ? Phaser.Input.Keyboard.JustDown(this.pauseKey) : false;
    const escPressed = this.escKey ? Phaser.Input.Keyboard.JustDown(this.escKey) : false;

    if ((pausePressed || escPressed) && !this.gameOver) {
      this.togglePause();
    }

    if (this.isPaused || this.gameOver) {
      return;
    }

    this.handleMovement();
    this.enemies.update();
    this.updateCamera();
    this.background.tilePositionY = this.cameras.main.scrollY * config.BACKGROUND_PARALLAX;
    this.updateClouds();
    this.updateShield();

    const spawnLimit = this.cameras.main.scrollY - config.PLATFORM_SPAWN_MARGIN;
    const spawnedLevels = this.platforms.generateAbove(spawnLimit, this.phase);
    for (const level of spawnedLevels) {
      this.enemies.spawn(level.levelY, level.previousLevelY, level.positions, this.phase);
      const springSpawned = this.springs.spawn(level.solidPlatforms);
      const shieldSpawned = !springSpawned && this.shields.spawn(level.solidPlatforms, this.phase);
      if (shieldSpawned) {
        // кнопка щита ставится перед плотным участком с врагами, а не наугад
        this.enemies.startWave(config.SHIELD_WAVE_LEVELS);
      }
      if (!springSpawned && !shieldSpawned) {
        this.diamonds.spawn(level.levelY, level.positions);
      }
    }

    const removeLimit = this.removeLimitY();
    this.platforms.removeBelow(removeLimit);
    this.enemies.removeBelow(removeLimit);
    this.diamonds.removeBelow(removeLimit);
    this.springs.removeBelow(removeLimit);
    this.shields.removeBelow(removeLimit);
    this.checkFall();
  }

  // облака двигаются медленнее платформ (параллакс), поэтому видно, что игрок набирает высоту
  private createClouds(height: number): void {
    this.clouds = [];
    for (let i = 0; i < config.CLOUD_COUNT; i++) {
      const factor = Phaser.Math.FloatBetween(config.CLOUD_PARALLAX_MIN, config.CLOUD_PARALLAX_MAX);
      const frames = [
        config.CLOUD_FRAME_LEFT,
        ...new Array<number>(Phaser.Math.Between(1, 3)).fill(config.CLOUD_FRAME_MIDDLE),
        config.CLOUD_FRAME_RIGHT,
      ];
      const parts = frames.map((frame) =>
        this.add
          .image(0, 0, config.TILE_SHEET_KEY, frame)
          .setOrigin(0, 0)
          .setScale(config.SPRITE_SCALE)
          .setAlpha(config.CLOUD_ALPHA)
          .setDepth(-5)
          .setScrollFactor(0, factor),
      );
      this.placeCloud(parts, Phaser.Math.Between(0, height));
      this.clouds.push({ parts, factor });
    }
  }

  private placeCloud(parts: Phaser.GameObjects.Image[], y: number): void {
    const tileSize = config.TILE_SIZE * config.SPRITE_SCALE;
    const x = Phaser.Math.Between(0, this.scale.width - parts.length * tileSize);
    parts.forEach((part, index) => part.setPosition(x + index * tileSize, y));
  }

  // облако, ушедшее за нижний край экрана, возвращается над верхним краем
  private updateClouds(): void {
    const camera = this.cameras.main;
    const tileSize = config.TILE_SIZE * config.SPRITE_SCALE;
    for (const cloud of this.clouds) {
      const screenY = cloud.parts[0].y - camera.scrollY * cloud.factor;
      if (screenY > camera.height) {
        const aboveTop = camera.scrollY * cloud.factor - tileSize;
        this.placeCloud(cloud.parts, aboveTop - Phaser.Math.Between(0, config.CLOUD_RESPAWN_RANGE));
      }
    }
  }

  private createPlayer(): void {
    const startX = Math.round(
      Phaser.Math.Clamp(
        config.PLAYER_START_X * (this.scale.width / config.GAME_WIDTH),
        config.PLATFORM_WIDTH / 2,
        this.scale.width - config.PLATFORM_WIDTH / 2,
      ),
    );
    const startY = config.START_Y + (this.scale.height - config.GAME_HEIGHT) - config.PLAYER_SIZE;

    const skinFrame = getSelectedSkin();

    this.player = this.add
      .sprite(startX, startY, config.CHARACTER_SHEET_KEY, skinFrame)
      .setScale(config.SPRITE_SCALE)
      .setDepth(10);

    this.physics.add.existing(this.player);

    const body = this.player.body as Phaser.Physics.Arcade.Body;

    // размер тела задаётся в пикселях исходного кадра, поэтому делим на масштаб
    body.setSize(config.PLAYER_SIZE / config.SPRITE_SCALE, config.PLAYER_SIZE / config.SPRITE_SCALE);
    body.setAllowGravity(true);
    body.setCollideWorldBounds(false);
  }

  private updateCamera(): void {
    const camera = this.cameras.main;

    // позиция берётся из тела: спрайт Phaser подтягивает к телу уже после update(), и камера отставала бы на кадр
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const targetY = body.center.y - camera.height * config.CAMERA_PLAYER_HEIGHT;

    if (targetY < camera.scrollY) {
      camera.scrollY = targetY;
    }
  }

  // граница, ниже которой платформы и враги удаляются
  private removeLimitY(): number {
    const camera = this.cameras.main;

    return camera.scrollY + camera.height + config.PLATFORM_REMOVE_MARGIN;
  }

  private createControls(): void {
    if (!this.input.keyboard) {
      return;
    }

    this.cursors = this.input.keyboard.createCursorKeys();

    this.wasd = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Record<'left' | 'right', Phaser.Input.Keyboard.Key>;

    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  // движение игрока и прыжки
  private handleMovement(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    let direction = 0;
    if (this.cursors?.left.isDown || this.wasd?.left.isDown) {
      direction = -1;
    } else if (this.cursors?.right.isDown || this.wasd?.right.isDown) {
      direction = 1;
    } else if (this.isMobile) {
      direction = this.touchDirection();
    }

    body.setVelocityX(direction * config.PLAYER_SPEED);

    // ограничение выхода за экран
    this.player.x = Phaser.Math.Clamp(
      this.player.x,
      config.PLAYER_SIZE / 2,
      this.scale.width - config.PLAYER_SIZE / 2,
    );
  }

  private touchDirection(): number {
    const pointer = this.input.activePointer;
    if (!pointer.isDown) {
      return 0;
    }

    return pointer.x < this.scale.width / 2 ? -1 : 1;
  }

  private checkFall(): void {
    const bottomLimit = this.cameras.main.scrollY + this.cameras.main.height + config.FALL_DEATH_MARGIN;

    if (this.player.y > bottomLimit && this.loseLife('ТЫ УПАЛ!')) {
      this.respawnPlayer();

      if (!this.gameOver) {
        this.playRespawnEffect();
      }
    }
  }

  private hitEnemy(): void {
    if (this.invulnerable || this.shieldActive) {
      return;
    }

    this.loseLife('ТЫ ПОПАЛСЯ!');
    this.playHitEffect();
  }

  private collectDiamond(diamond: Phaser.GameObjects.Sprite): void {
    if (this.gameOver || !diamond.active) {
      return;
    }

    this.diamonds.collect(diamond);
    this.addScore(config.DIAMOND_BONUS_SCORE);
    this.diamondsCollected += 1;
    track('diamond_collected', {
      run_id: this.runId,
      phase: this.phase,
      score: this.score,
      platforms: this.jumpedPlatforms,
    });
  }

  private hitSpring(spring: Phaser.GameObjects.Sprite): void {
    if (this.gameOver || !spring.active || spring.getData('used')) {
      return;
    }

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    if (playerBody.velocity.y <= 0) {
      return;
    }

    playerBody.setVelocityY(-config.SPRING_JUMP_SPEED);
    this.springs.trigger(spring);
    this.grantInvulnerability(config.SPRING_INVULNERABLE_MS);
    this.flashPlayer(config.SPRING_FLASH_COLOR, config.SPRING_FLASH_MS);
    this.addScore(config.SPRING_BONUS_SCORE);
    this.springsUsed += 1;
    track('spring_used', {
      run_id: this.runId,
      phase: this.phase,
      score: this.score,
      platforms: this.jumpedPlatforms,
    });
  }

  private hitShield(button: Phaser.GameObjects.Sprite): void {
    if (this.gameOver || !button.active || button.getData('used')) {
      return;
    }

    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    if (playerBody.velocity.y <= 0) {
      return;
    }

    this.shields.trigger(button);
    this.activateShield();
    this.shieldsCollected += 1;
    track('shield_collected', {
      run_id: this.runId,
      phase: this.phase,
      score: this.score,
      platforms: this.jumpedPlatforms,
    });
  }

  // повторный подбор просто обновляет таймер
  private activateShield(): void {
    this.shieldTimer?.remove(false);
    this.shieldActive = true;
    this.createShieldAura();
    this.hud.showShield();
    this.shieldTimer = this.time.delayedCall(config.SHIELD_DURATION_MS, () => this.deactivateShield());
  }

  private deactivateShield(): void {
    this.shieldTimer?.remove(false);
    this.shieldTimer = null;
    this.shieldActive = false;

    if (this.shieldAura) {
      this.tweens.killTweensOf(this.shieldAura);
      this.shieldAura.destroy();
      this.shieldAura = null;
    }
    this.hud.hideShield();
  }

  private createShieldAura(): void {
    if (this.shieldAura) {
      return;
    }

    this.shieldAura = this.add
      .circle(
        this.player.x,
        this.player.y,
        config.SHIELD_AURA_RADIUS,
        config.SHIELD_COLOR,
        config.SHIELD_AURA_ALPHA,
      )
      .setStrokeStyle(config.SHIELD_AURA_STROKE, config.SHIELD_COLOR, 0.9)
      .setDepth(11);

    this.tweens.add({
      targets: this.shieldAura,
      scale: config.SHIELD_PULSE_SCALE,
      duration: config.SHIELD_PULSE_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // круг следует за игроком, полоска в HUD убывает, в последние секунды круг мигает
  private updateShield(): void {
    if (!this.shieldActive || !this.shieldTimer || !this.shieldAura) {
      return;
    }

    const remaining = this.shieldTimer.getRemaining();
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    this.shieldAura.setPosition(body.center.x, body.center.y);
    this.hud.updateShield(remaining / config.SHIELD_DURATION_MS);

    const blinkOff =
      remaining < config.SHIELD_WARNING_MS &&
      Math.floor(remaining / config.SHIELD_WARNING_BLINK_MS) % 2 === 0;
    this.shieldAura.setAlpha(blinkOff ? config.SHIELD_BLINK_ALPHA : 1);
  }

  private addScore(points: number): void {
    this.score += points;
    this.hud.updateScore(this.score);
  }

  private startPhase(nextPhase: number, banner: string): void {
    this.phase = nextPhase;
    track(`phase_${nextPhase}_reached`, {
      run_id: this.runId,
      score: this.score,
      platforms: this.jumpedPlatforms,
      elapsed_sec: this.elapsedSec(),
      lives_left: this.lives,
    });

    this.time.delayedCall(0, () => {
      const cutoff = this.cameras.main.scrollY - config.PLATFORM_HEIGHT;
      this.platforms.regenerateAbove(cutoff);
    });

    this.bannerTimer?.remove(false);
    this.hud.setStatus(banner);
    this.bannerTimer = this.time.delayedCall(config.PHASE_BANNER_MS, () => {
      this.bannerTimer = null;
      if (!this.gameOver) {
        this.hud.setStatus('');
      }
    });
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.physics.world.pause();
      this.time.paused = true;
      this.tweens.pauseAll();
    } else {
      this.physics.world.resume();
      this.time.paused = false;
      this.tweens.resumeAll();
    }

    this.hud.setPaused(this.isPaused);
  }

  // возвращает true, если игрок ещё жив
  private loseLife(message: string): boolean {
    this.lives -= 1;
    track('life_lost', {
      run_id: this.runId,
      reason: message === 'ТЫ УПАЛ!' ? 'fall' : 'enemy',
      life_number: config.PLAYER_LIVES - this.lives,
      lives_left: this.lives,
      phase: this.phase,
      platforms: this.jumpedPlatforms,
      last_platform_type: this.lastPlatformType,
    });
    this.hud.updateHearts(this.lives);
    this.hud.popLostHeart(this.lives);

    if (this.lives <= 0) {
      this.endGame(message);
      return false;
    }

    this.grantInvulnerability(config.INVULNERABLE_MS);

    return true;
  }

  private grantInvulnerability(durationMs: number): void {
    this.invulnerableTimer?.remove(false);
    this.invulnerable = true;
    this.startBlink();

    this.invulnerableTimer = this.time.delayedCall(durationMs, () => {
      this.invulnerableTimer = null;
      if (this.gameOver) {
        return;
      }
      this.invulnerable = false;
      this.stopBlink();
    });
  }

  // удар врага: красный силуэт и тряска экрана
  private playHitEffect(): void {
    this.flashPlayer(config.HIT_FLASH_COLOR, config.HIT_FLASH_MS);
    this.cameras.main.shake(config.HIT_SHAKE_MS, config.HIT_SHAKE_INTENSITY);
  }

  // возвращение после падения: зелёный силуэт и кольцо на месте появления
  private playRespawnEffect(): void {
    this.flashPlayer(config.RESPAWN_FLASH_COLOR, config.RESPAWN_FLASH_MS);

    const ring = this.add
      .circle(this.player.x, this.player.y, config.RESPAWN_RING_RADIUS)
      .setStrokeStyle(config.RESPAWN_RING_WIDTH, config.RESPAWN_FLASH_COLOR)
      .setDepth(9);

    this.tweens.add({
      targets: ring,
      scale: config.RESPAWN_RING_SCALE,
      alpha: 0,
      duration: config.RESPAWN_RING_MS,
      onComplete: () => ring.destroy(),
    });
  }

  // игрок на мгновение закрашивается одним цветом
  private flashPlayer(color: number, durationMs: number): void {
    this.player.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(durationMs, () => this.player.clearTint());
  }

  // пока игрок неуязвим, он мигает
  private startBlink(): void {
    this.stopBlink();

    this.blinkTween = this.tweens.add({
      targets: this.player,
      alpha: config.HIT_BLINK_ALPHA,
      duration: config.HIT_BLINK_MS,
      yoyo: true,
      repeat: -1,
    });
  }

  private stopBlink(): void {
    this.blinkTween?.stop();
    this.blinkTween = null;
    this.player.setAlpha(1);
  }

  // ставит игрока на самую нижнюю видимую платформу
  private respawnPlayer(): void {
    const camera = this.cameras.main;
    const limit = camera.scrollY + camera.height - config.RESPAWN_BOTTOM_MARGIN;
    const target = this.platforms.findRespawnTarget(limit);

    if (target === null) {
      this.endGame('ТЫ УПАЛ!');
      return;
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.reset(
      target.x,
      target.y - config.PLATFORM_HEIGHT / 2 - config.PLAYER_SIZE / 2 - 1,
    );
  }

  private endGame(message: string): void {
    if (this.gameOver) {
      return;
    }

    this.gameOver = true;
    track('game_over', {
      run_id: this.runId,
      score: this.score,
      phase: this.phase,
      duration_sec: this.elapsedSec(),
      outcome: 'defeat',
      reason: message === 'ТЫ УПАЛ!' ? 'fall' : 'enemy',
      platforms: this.jumpedPlatforms,
      diamonds: this.diamondsCollected,
      springs: this.springsUsed,
      shields: this.shieldsCollected,
    });
    this.deactivateShield();
    // очки попытки становятся монетами для покупки скинов
    addCoins(this.score);
    this.saveRecord();
    this.invulnerableTimer?.remove(false);
    this.invulnerableTimer = null;
    this.bannerTimer?.remove(false);
    this.bannerTimer = null;
    this.stopBlink();

    // убираем баннер фазы, текст проигрыша покажет только экран конца игры
    this.hud.setStatus('');
    this.player.setAlpha(0.5);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    // короткая пауза, чтобы игрок увидел, что произошло, и случайно не нажал кнопку
    this.time.delayedCall(config.GAME_OVER_PANEL_DELAY_MS, () => this.showGameOverScreen(message));
  }

  // отправляем результат, только если он больше известного рекорда; окончательно решает сервер:
  // если он принял число, рекорд действительно побит, и игрока можно поздравить
  private saveRecord(): void {
    const known = (this.registry.get(config.RECORD_REGISTRY_KEY) as number | undefined) ?? 0;
    const score = this.score;
    const runId = this.runId;
    if (score <= known) {
      return;
    }

    void submitRecord(score).then((saved) => {
      if (!saved) {
        return;
      }

      this.registry.set(config.RECORD_REGISTRY_KEY, score);
      // игрок мог уже уйти в меню или начать новую попытку
      if (this.sys.isActive() && this.gameOver && this.runId === runId) {
        this.hud.celebrateRecord();
      }
    });
  }

  private showGameOverScreen(message: string): void {
    let chosen = false;
    const once = (action: () => void) => (): void => {
      if (chosen) {
        return;
      }
      chosen = true;
      action();
    };
    const restart = once(() => this.restartGame());
    const menu = once(() => this.scene.start('MenuScene'));

    this.hud.showGameOver(message, this.score, restart, menu);
    this.input.keyboard?.once('keydown-ENTER', restart);
    this.input.keyboard?.once('keydown-SPACE', restart);
  }

  // restart отправляется только когда игрок сам выбрал «играть снова»
  private restartGame(): void {
    track('restart', {
      run_id: this.runId,
      attempt: GameScene.attempt,
      phase: this.phase,
      score: this.score,
    });
    this.scene.restart();
  }

  // «Играть заново» из меню паузы: без события restart, ведь game_over не было
  private restartFromPause(): void {
    if (this.gameOver || !this.isPaused) {
      return;
    }
    // сначала снимаем паузу, чтобы флаги физики, таймеров и твинов не перешли в новую попытку
    this.togglePause();
    this.scene.restart();
  }

  private leaveToMenu(): void {
    if (this.gameOver || !this.isPaused) {
      return;
    }
    this.togglePause();
    this.scene.start('MenuScene');
  }
}