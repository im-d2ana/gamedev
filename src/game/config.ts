import Phaser from 'phaser';

import * as gameConfig from './GameConfig';
import { isMobileDevice } from './GameConfig';
import { GameScene } from './GameScene';
import { MenuScene } from './MenuScene';

function resolveDimensions(): { width: number; height: number } {
  if (!isMobileDevice()) {
    return { width: gameConfig.GAME_WIDTH, height: gameConfig.GAME_HEIGHT };
  }

  const viewportWidth = Math.max(window.innerWidth, 1);
  const viewportHeight = Math.max(window.innerHeight, 1);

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
  const { width, height } = resolveDimensions();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,

    parent,

    width,
    height,

    backgroundColor: '#0f172a',

    scene: [MenuScene, GameScene],

    physics: {
      default: 'arcade',
      arcade: {
        gravity: {
          x: 0,
          y: 900,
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

  return new Phaser.Game(config);
}