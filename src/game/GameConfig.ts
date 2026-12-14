// 1. Экран и общие настройки
export const GAME_VERSION = '0.5.0';
export const ANALYTICS_COUNTER_ID = 114791811;
export const BACKGROUND_COLOR = '#0f172a';
export const GRAVITY_Y = 900;

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 640;
export const MOBILE_BASE_WIDTH = 540;
export const COMPACT_WIDTH = 700;

export const PLAYER_SPEED = 500;
export const JUMP_SPEED = 520;
export const SPRITE_SCALE = 2;

export function isMobileDevice(): boolean {
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) <= 900;
  return coarsePointer && (smallViewport || window.innerWidth < window.innerHeight);
}

export type LoseReason = 'fall' | 'enemy';
export const LOSE_MESSAGES: Record<LoseReason, string> = {
  fall: 'ТЫ УПАЛ!',
  enemy: 'ТЫ ПОПАЛСЯ!',
};

// 2. Ресурсы и текстуры
export const TILE_SHEET_KEY = 'tiles';
export const TILE_SIZE = 18;
export const CHARACTER_SHEET_KEY = 'characters';
export const CHARACTER_SIZE = 24;
export const ASSETS_PATH = 'assets/kenney-pixel-platformer';
export const BACKGROUND_SHEET_KEY = 'backgrounds';
export const BACKGROUND_TILE_SIZE = 24;
export const BACKGROUND_FRAME = 16;
export const BACKGROUND_PARALLAX = 0.3;

export const PLAYER_FRAME = 4;
export const PLAYER_LEGS_KICK_MS = 200;
export const ENEMY_FRAME = 8;
export const DIAMOND_FRAME = 67;
export const SPRING_IDLE_FRAME = 107;
export const SPRING_ACTIVE_FRAME = 108;
export const SHIELD_BUTTON_IDLE_FRAME = 148;
export const SHIELD_BUTTON_PRESSED_FRAME = 149;
export const COIN_FRAME = 151;
export const HEART_FULL_FRAME = 44;
export const HEART_EMPTY_FRAME = 46;
export const DIGIT_FIRST_FRAME = 170;
export const PLATFORM_FRAMES = [1, 2, 3];
export const DISAPPEARING_PLATFORM_FRAMES = [13, 14, 15];

export const CLOUD_FRAME_LEFT = 153;
export const CLOUD_FRAME_MIDDLE = 154;
export const CLOUD_FRAME_RIGHT = 155;
export const CLOUD_COUNT = 6;
export const CLOUD_MIN_MIDDLE_TILES = 1;
export const CLOUD_MAX_MIDDLE_TILES = 3;
export const CLOUD_ALPHA = 0.4;
export const CLOUD_PARALLAX_MIN = 0.15;
export const CLOUD_PARALLAX_MAX = 0.35;
export const CLOUD_RESPAWN_RANGE = 200;

export const TEXTURE_PADDING = 1;
export const DIAMOND_TEXTURE_KEY = 'diamond';
export const SPRING_IDLE_TEXTURE_KEY = 'spring-idle';
export const SPRING_ACTIVE_TEXTURE_KEY = 'spring-active';
export const SHIELD_IDLE_TEXTURE_KEY = 'shield-button-idle';
export const SHIELD_PRESSED_TEXTURE_KEY = 'shield-button-pressed';
export const HEART_FULL_TEXTURE_KEY = 'heart-full';
export const HEART_EMPTY_TEXTURE_KEY = 'heart-empty';

// 3. Интерфейс: текст, кнопки, панели, HUD, меню
export const FONT_FAMILY = 'system-ui, sans-serif';
export const TEXT_COLOR_LIGHT = '#e2e8f0';
export const TEXT_COLOR_PANEL = '#f1f5f9';
export const TEXT_COLOR_ACCENT = '#facc15';
export const TEXT_COLOR_WHITE = '#ffffff';
export const TEXT_COLOR_BLUE = '#38bdf8';
export const SCREEN_TEXT_MARGIN = 48;

export const HUD_STROKE_COLOR = '#161236';
export const HUD_STROKE_THICKNESS = 4;
export const HUD_MARGIN = 24;
export const HUD_DEPTH = 100;
export const HUD_MENU_BUTTON_Y = 66;

export const UI_DARK_COLOR = 0x161236;
export const UI_BORDER_COLOR = 0xffffff;
export const UI_BORDER_ALPHA = 0.4;
export const UI_PANEL_ALPHA = 0.92;
export const PANEL_MAX_WIDTH = 460;
export const PANEL_STROKE = 4;
export const PANEL_MARGIN = 40;

export const BUTTON_WIDTH = 260;
export const BUTTON_HEIGHT = 50;
export const BUTTON_STROKE = 3;
export const BUTTON_GREEN = 0x22c55e;
export const BUTTON_ORANGE = 0xf59e0b;
export const BUTTON_BLUE = 0x3b82f6;
export const BUTTON_GRAY = 0x64748b;

export const PAUSE_OVERLAY_COLOR = 0x434a5f;
export const PAUSE_OVERLAY_ALPHA = 0.55;
export const PAUSE_TITLE_STROKE_THICKNESS = 8;
export const PAUSE_PANEL_HEIGHT = 440;
export const PAUSE_OVERLAY_DEPTH = 190;
export const PAUSE_PANEL_DEPTH = 195;
export const PAUSE_CONTENT_DEPTH = 200;
export const PAUSE_TITLE_OFFSET_Y = -180;
export const PAUSE_CONTROLS_OFFSET_Y = -130;
export const PAUSE_BUTTON_OFFSETS_Y: readonly number[] = [20, 90, 160];

export const GAME_OVER_OVERLAY_ALPHA = 0.72;
export const GAME_OVER_PANEL_HEIGHT = 330;
export const GAME_OVER_OVERLAY_DEPTH = 210;
export const GAME_OVER_PANEL_DEPTH = 211;
export const GAME_OVER_CONTENT_DEPTH = 212;
export const GAME_OVER_TITLE_OFFSET_Y = -110;
export const GAME_OVER_SCORE_OFFSET_Y = -50;
export const GAME_OVER_BUTTON_OFFSETS_Y: readonly number[] = [30, 100];
export const GAME_OVER_PLAYER_ALPHA = 0.5;
export const GAME_OVER_PANEL_DELAY_MS = 800;

export const MENU_LAYOUT_HEIGHT = 600;
export const MENU_CARD_COLOR = 0x161236;
export const MENU_SELECTED_COLOR = 0xfacc15;
export const MENU_CARD_BORDER_ALPHA = 0.3;
export const MENU_CARD_STROKE = 3;
export const MENU_CARD_SELECTED_STROKE = 4;
export const MENU_PLAY_BUTTON_WIDTH = 260;
export const MENU_PLAY_BUTTON_HEIGHT = 64;
export const MENU_PLAY_COIN_OFFSET = 30;
export const MENU_TITLE_Y = 50;
export const MENU_RECORD_Y = 100;
export const MENU_SKINS_LABEL_Y = 150;
export const MENU_SKINS_Y = 225;
export const MENU_CONTROLS_LABEL_Y = 315;
export const MENU_CONTROLS_Y = 345;
export const MENU_PLAY_Y = 540;
export const MENU_WALLET_GAP = 8;
export const MENU_GALLERY_MARGIN = 40;
export const MENU_PRICE_OFFSET_Y = 16;
export const MENU_PRICE_GAP = 4;
export const MENU_PRICE_STROKE = 3;
export const MENU_SHAKE_PX = 8;
export const MENU_SHAKE_MS = 50;
export const MENU_SHAKE_REPEATS = 2;
export const MENU_BOUGHT_SCALE = 1.3;
export const MENU_BOUGHT_MS = 120;

// 4. Скины и магазин
export const SKIN_FRAMES: readonly number[] = [0, 2, 4, 6, 9];
export const SKIN_PRICES: readonly number[] = [100, 250, 0, 600, 1500];
export const SKIN_LOCKED_ALPHA = 0.45;
export const SKIN_PREVIEW_SCALE = 3;
export const SKIN_CARD_SIZE = 84;
export const SKIN_CARD_STEP = 110;

export const SHOP_COINS_KEY = 'platformJump.coins';
export const SHOP_SKINS_KEY = 'platformJump.skins';
export const SHOP_SELECTED_KEY = 'platformJump.skin';

// 5. Общий рекорд
export const RECORD_DATABASE_URL: string = 'https://platform-jump-gmdv-default-rtdb.europe-west1.firebasedatabase.app';
export const RECORD_REGISTRY_KEY = 'record';
export const RECORD_TIMEOUT_MS = 5000;
export const RECORD_BANNER_OFFSET_Y = 215;
export const RECORD_BANNER_POP_MS = 400;
export const RECORD_BANNER_PULSE_SCALE = 1.1;
export const RECORD_BANNER_PULSE_MS = 400;
export const RECORD_BANNER_DEPTH = 230;
export const RECORD_CONFETTI_DEPTH = 225;
export const RECORD_CONFETTI_COUNT = 50;
export const RECORD_CONFETTI_WIDTH = 10;
export const RECORD_CONFETTI_HEIGHT = 14;
export const RECORD_CONFETTI_MARGIN = 20;
export const RECORD_CONFETTI_DRIFT = 80;
export const RECORD_CONFETTI_SPIN = 360;
export const RECORD_CONFETTI_MIN_MS = 1200;
export const RECORD_CONFETTI_MAX_MS = 2400;
export const RECORD_CONFETTI_MAX_DELAY_MS = 600;
export const RECORD_CONFETTI_COLORS: readonly number[] = [0xfacc15, 0x38bdf8, 0x22c55e, 0xf472b6, 0xff3b3b];

// 6. Платформы и генерация уровня
export const PLATFORM_TILES = PLATFORM_FRAMES.length;
export const PLATFORM_WIDTH = TILE_SIZE * SPRITE_SCALE * PLATFORM_TILES;
export const PLATFORM_HEIGHT = 20;
export const PLAYER_SIZE = 38;
export const PLAYER_START_X = 120;
export const START_Y = 540;
export const START_PLATFORMS: readonly (readonly [number, number])[] = [
  [PLAYER_START_X, START_Y],
  [350, 470],
  [600, 390],
  [820, 310],
  [620, 220],
  [350, 160],
  [700, 100],
];

export const MIN_PLATFORM_SIDE_GAP = 200;
export const PLATFORM_LEVEL_Y_JITTER = 20;
export const MIN_LEVEL_X_SHIFT = 140;
export const MAX_LEVEL_X_SHIFT = 240;
export const LEVEL_POSITION_ATTEMPTS = 100;
export const LEVEL_PAIR_LAYOUT_ATTEMPTS = 10;
export const PLATFORM_SPAWN_MARGIN = 300;
export const PLATFORM_REMOVE_MARGIN = 0;
export const MIN_PLATFORMS_PER_LEVEL = 1;
export const MAX_PLATFORMS_PER_LEVEL = 2;
export const MIN_LEVEL_GAP = 80;
export const MAX_LEVEL_GAP = 130;
export const CAMERA_PLAYER_HEIGHT = 0.4;

export const DISAPPEARING_CHANCE = 0.5;
export const DISAPPEARING_CHANCE_MAX = 0.75;
export const DISAPPEARING_FULL_HEIGHT = 110000;
export const MAX_FRAGILE_LEVEL_STREAK = 2;
export const DISAPPEARING_PLATFORM_DELAY_MS = 120;
export const DISAPPEARING_SHAKE_OFFSET = 5;
export const DISAPPEARING_SHAKE_MS = 40;
export const DISAPPEARING_CRACK_GAP = 4;
export const DISAPPEARING_CRACK_SAG = 4;
export const DISAPPEARING_CRACK_ANGLE = 4;
export const DISAPPEARING_CRACK_ALPHA = 0.85;
export const DISAPPEARING_BREAK_DROP = 95;
export const DISAPPEARING_BREAK_CENTER_DROP = 16;
export const DISAPPEARING_BREAK_SPREAD = 32;
export const DISAPPEARING_BREAK_ANGLE = 35;
export const DISAPPEARING_BREAK_MS = 380;

// 7. Фазы
export const PHASE_2_PLATFORMS = 20;
export const PHASE_3_PLATFORMS = 60;
export const FINAL_PHASE = 3;
export const DISAPPEARING_START_PHASE = 2;
export const ENEMY_START_PHASE = 3;
export const PHASE_BANNER_MS = 2200;
export const PHASE_3_ENEMY_SPEED_MULTIPLIER = 1.45;
export const PHASE_3_ENEMY_CHANCE_MULTIPLIER = 1.25;
export const PHASE_3_DISAPPEARING_CHANCE_BONUS = 0.15;

// 8. Враги
export const ENEMY_CHANCE = 0.16;
export const ENEMY_CHANCE_MAX = 0.4;
export const ENEMY_START_HEIGHT = 600;
export const ENEMY_FULL_HEIGHT = 100000;
export const ENEMY_RADIUS = 16;
export const ENEMY_SPEED = 90;
export const ENEMY_PATROL_RANGE = 90;
export const ENEMY_POSITION_ATTEMPTS = 40;
export const ENEMY_MAX_ACTIVE_START = 2;
export const ENEMY_MAX_ACTIVE_END = 5;
export const ENEMY_MIN_GAP_START = 240;
export const ENEMY_MIN_GAP_END = 140;
export const ENEMY_MAX_DRY_LEVELS_START = 5;
export const ENEMY_MAX_DRY_LEVELS_END = 2;

// 9. Алмазы, пружины, щит
export const POPUP_DEPTH = 50;

export const DIAMOND_SIZE = 28;
export const DIAMOND_CHANCE = 0.25;
export const DIAMOND_OFFSET_Y = 44;
export const DIAMOND_BONUS_SCORE = 3;
export const DIAMOND_FLOAT_OFFSET = 10;
export const DIAMOND_FLOAT_MS = 450;
export const DIAMOND_POPUP_RISE = 28;
export const DIAMOND_POPUP_MS = 450;
export const DIAMOND_POPUP_FONT_SIZE = 20;
export const DIAMOND_POPUP_COLOR = TEXT_COLOR_BLUE;

export const SPRING_WIDTH = 28;
export const SPRING_HEIGHT = 20;
export const SPRING_CHANCE = 0.05;
export const SPRING_MIN_GAP = 1000;
export const SPRING_JUMP_SPEED = 1100;
export const SPRING_INVULNERABLE_MS = 1400;
export const SPRING_BONUS_SCORE = 10;
export const SPRING_FLASH_COLOR = 0x38bdf8;
export const SPRING_FLASH_MS = 200;
export const SPRING_SQUASH_SCALE = 1.25;
export const SPRING_SQUASH_MS = 180;
export const SPRING_POPUP_RISE = 36;
export const SPRING_POPUP_MS = 500;
export const SPRING_POPUP_FONT_SIZE = 22;
export const SPRING_POPUP_COLOR = TEXT_COLOR_ACCENT;

export const SHIELD_START_PHASE = 3;
export const SHIELD_CHANCE = 0.3;
export const SHIELD_MIN_GAP = 1500;
export const SHIELD_DURATION_MS = 8000;
export const SHIELD_WARNING_MS = 2000;
export const SHIELD_WARNING_BLINK_MS = 120;
export const SHIELD_BLINK_ALPHA = 0.25;
export const SHIELD_WIDTH = 40;
export const SHIELD_HEIGHT = 16;
export const SHIELD_COLOR = 0x38bdf8;
export const SHIELD_AURA_RADIUS = 34;
export const SHIELD_AURA_ALPHA = 0.25;
export const SHIELD_AURA_STROKE = 3;
export const SHIELD_AURA_STROKE_ALPHA = 0.9;
export const SHIELD_PULSE_SCALE = 1.12;
export const SHIELD_PULSE_MS = 350;
export const SHIELD_POPUP_TEXT = 'ЩИТ!';
export const SHIELD_POPUP_RISE = 36;
export const SHIELD_POPUP_MS = 600;
export const SHIELD_POPUP_FONT_SIZE = 22;
export const SHIELD_POPUP_COLOR = TEXT_COLOR_BLUE;
export const SHIELD_HUD_Y = 72;
export const SHIELD_HUD_GAP = 8;
export const SHIELD_BAR_WIDTH = 100;
export const SHIELD_BAR_HEIGHT = 10;
export const SHIELD_BAR_BORDER = 2;
export const SHIELD_WAVE_LEVELS = 6;
export const SHIELD_WAVE_EXTRA_ACTIVE = 2;
export const SHIELD_WAVE_GAP_FACTOR = 0.5;

// 10. Жизни и визуальный отклик
export const PLAYER_LIVES = 3;
export const HEART_GAP = 4;
export const INVULNERABLE_MS = 1500;
export const FALL_DEATH_MARGIN = 40;
export const RESPAWN_BOTTOM_MARGIN = 60;
export const RESPAWN_CLEARANCE = 1;

export const HIT_FLASH_COLOR = 0xff3b3b;
export const HIT_FLASH_MS = 150;
export const HIT_BLINK_MS = 100;
export const HIT_BLINK_ALPHA = 0.2;
export const HIT_SHAKE_MS = 220;
export const HIT_SHAKE_INTENSITY = 0.008;
export const HEART_POP_SCALE = 1.6;
export const HEART_POP_MS = 140;

export const RESPAWN_FLASH_COLOR = 0x36e377;
export const RESPAWN_FLASH_MS = 200;
export const RESPAWN_RING_RADIUS = 24;
export const RESPAWN_RING_WIDTH = 4;
export const RESPAWN_RING_SCALE = 3;
export const RESPAWN_RING_MS = 450;

// 11. Слои отрисовки (depth)
export const DEPTH_BACKGROUND = -10;
export const DEPTH_CLOUDS = -5;
export const DEPTH_ENEMY = 5;
export const DEPTH_PICKUP = 6;
export const DEPTH_RESPAWN_RING = 9;
export const DEPTH_PLAYER = 10;
export const DEPTH_SHIELD_AURA = 11;