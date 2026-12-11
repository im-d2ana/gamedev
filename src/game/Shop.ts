import * as config from './GameConfig';

// очки попыток копятся как монеты; кошелёк, купленные и выбранный скины лежат в localStorage браузера
const COINS_KEY = 'platformJump.coins';
const SKINS_KEY = 'platformJump.skins';
const SELECTED_KEY = 'platformJump.skin';

let coins = readCoins();
const owned = readOwnedSkins();
let selected = readSelectedSkin();

function readCoins(): number {
  try {
    const value = Number(localStorage.getItem(COINS_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

// бесплатные скины (цена 0) принадлежат игроку всегда
function readOwnedSkins(): Set<number> {
  const skins = new Set<number>(config.SKIN_FRAMES.filter((frame) => skinPrice(frame) === 0));

  try {
    const raw = localStorage.getItem(SKINS_KEY);
    const parsed: unknown = raw === null ? [] : JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const value of parsed) {
        if (typeof value === 'number' && config.SKIN_FRAMES.includes(value)) {
          skins.add(value);
        }
      }
    }
  } catch {
    // повреждённые данные игнорируем: остаются только бесплатные скины
  }

  return skins;
}

function readSelectedSkin(): number {
  try {
    const raw = localStorage.getItem(SELECTED_KEY);
    if (raw !== null) {
      const value = Number(raw);
      if (owned.has(value)) {
        return value;
      }
    }
  } catch {
    // без хранилища берём скин по умолчанию
  }

  return config.PLAYER_FRAME;
}

// если браузер не даёт писать в хранилище (например, приватный режим), игра работает, но без сохранения
function save(): void {
  try {
    localStorage.setItem(COINS_KEY, String(coins));
    localStorage.setItem(SKINS_KEY, JSON.stringify([...owned]));
    localStorage.setItem(SELECTED_KEY, String(selected));
  } catch {
    // ничего не делаем
  }
}

export function skinPrice(frame: number): number {
  const index = config.SKIN_FRAMES.indexOf(frame);
  return config.SKIN_PRICES[index] ?? 0;
}

export function getCoins(): number {
  return coins;
}

export function addCoins(amount: number): void {
  if (amount <= 0) {
    return;
  }

  coins += Math.floor(amount);
  save();
}

export function isSkinOwned(frame: number): boolean {
  return owned.has(frame);
}

// true, если скин куплен сейчас или уже был у игрока
export function buySkin(frame: number): boolean {
  if (owned.has(frame)) {
    return true;
  }

  const price = skinPrice(frame);
  if (coins < price) {
    return false;
  }

  coins -= price;
  owned.add(frame);
  save();
  return true;
}

export function getSelectedSkin(): number {
  return selected;
}

// выбрать можно только свой скин
export function setSelectedSkin(frame: number): void {
  if (!owned.has(frame)) {
    return;
  }

  selected = frame;
  save();
}