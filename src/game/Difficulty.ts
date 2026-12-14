import * as config from './GameConfig';

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function disappearingChance(
  y: number,
  phase: number,
  startY: number = config.START_Y,
): number {
  if (phase < config.DISAPPEARING_START_PHASE) {
    return 0;
  }
  const climbed = Math.max(0, startY - y);

  const progress = Math.min(climbed / config.DISAPPEARING_FULL_HEIGHT, 1);

  const chance = lerp(config.DISAPPEARING_CHANCE, config.DISAPPEARING_CHANCE_MAX, progress);

  return phase >= config.FINAL_PHASE
    ? Math.min(chance + config.PHASE_3_DISAPPEARING_CHANCE_BONUS, 1)
    : chance;
}

// 0 — высота появления врагов, 1 — полная сложность; null — врагам ещё рано
export function enemyProgress(y: number, startY: number = config.START_Y): number | null {
  const climbed = startY - y;
  if (climbed < config.ENEMY_START_HEIGHT) {
    return null;
  }

  return Math.min(
    (climbed - config.ENEMY_START_HEIGHT) / (config.ENEMY_FULL_HEIGHT - config.ENEMY_START_HEIGHT),
    1,
  );
}

export function enemyChance(
  y: number,
  phase: number,
  startY: number = config.START_Y,
): number {
  if (phase < config.ENEMY_START_PHASE) {
    return 0;
  }

  const progress = enemyProgress(y, startY);
  if (progress === null) {
    return 0;
  }

  const chance = lerp(config.ENEMY_CHANCE, config.ENEMY_CHANCE_MAX, progress);

  return phase >= config.FINAL_PHASE
    ? Math.min(chance * config.PHASE_3_ENEMY_CHANCE_MULTIPLIER, 1)
    : chance;
}

export function maxActiveEnemies(
  y: number,
  phase: number,
  startY: number = config.START_Y,
): number {
  if (phase < config.ENEMY_START_PHASE) {
    return 0;
  }

  const progress = enemyProgress(y, startY);
  if (progress === null) {
    return 0;
  }

  return Math.round(lerp(config.ENEMY_MAX_ACTIVE_START, config.ENEMY_MAX_ACTIVE_END, progress));
}

export function enemyMinGap(y: number, startY: number = config.START_Y): number {
  const progress = enemyProgress(y, startY) ?? 0;

  return lerp(config.ENEMY_MIN_GAP_START, config.ENEMY_MIN_GAP_END, progress);
}

export function enemyMaxDryLevels(y: number, startY: number = config.START_Y): number {
  const progress = enemyProgress(y, startY) ?? 0;

  return Math.round(
    lerp(config.ENEMY_MAX_DRY_LEVELS_START, config.ENEMY_MAX_DRY_LEVELS_END, progress),
  );
}