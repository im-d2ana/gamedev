import Phaser from 'phaser';
import * as gameConfig from './GameConfig';
import { GameScene } from './GameScene';
import { MenuScene } from './MenuScene';

function measureMobileViewport(parentId: string): { width: number; height: number } {
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.overflow = 'hidden';

  const parent = document.getElementById(parentId);
  if (parent) {
    parent.style.width = '100vw';
    parent.style.height = '100vh';
    parent.style.height = '100dvh';

    const rect = parent.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
  }

  return { width: Math.max(window.innerWidth, 1), height: Math.max(window.innerHeight, 1) };
}

function resolveDimensions(parentId: string): { width: number; height: number } {
  if (!gameConfig.isMobileDevice()) {
    return { width: gameConfig.GAME_WIDTH, height: gameConfig.GAME_HEIGHT };
  }

  const { width: viewportWidth, height: viewportHeight } = measureMobileViewport(parentId);

  if (viewportWidth < viewportHeight) {
    const width = gameConfig.MOBILE_BASE_WIDTH;
    const height = Math.round(width * (viewportHeight / viewportWidth));
    return { width, height };
  }

  const height = gameConfig.GAME_HEIGHT;
  const width = Math.round(height * (viewportWidth / viewportHeight));
  return { width, height };
}

export function createGame(parent: string): Phaser.Game {
  const { width, height } = resolveDimensions(parent);

  const phaserConfig: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,

    parent,

    width,
    height,

    backgroundColor: gameConfig.BACKGROUND_COLOR,

    scene: [MenuScene, GameScene],

    physics: {
      default: 'arcade',
      arcade: {
        gravity: {
          x: 0,
          y: gameConfig.GRAVITY_Y,
        },
        fixedStep: false,
        debug: false,
      },
    },

    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  return new Phaser.Game(phaserConfig);
}