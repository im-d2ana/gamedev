import * as config from './GameConfig';

// общий рекорд всех игроков лежит одним числом в Firebase Realtime Database и читается через REST
function recordUrl(): string | null {
  if (config.RECORD_DATABASE_URL === '') {
    return null;
  }

  // слэш в конце адреса не мешает
  return `${config.RECORD_DATABASE_URL.replace(/\/+$/, '')}/record.json`;
}

// запрос с таймаутом: если сеть недоступна, игра просто продолжает работать
async function request(url: string, init?: RequestInit): Promise<Response | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), config.RECORD_TIMEOUT_MS);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

// null — рекорд узнать не удалось, 0 — рекорда ещё нет
export async function fetchRecord(): Promise<number | null> {
  const url = recordUrl();
  if (url === null) {
    return null;
  }

  const response = await request(url);
  if (response === null || !response.ok) {
    return null;
  }

  try {
    const value: unknown = await response.json();
    return typeof value === 'number' ? value : 0;
  } catch {
    return null;
  }
}

// сервер сам отклонит значение, которое не больше текущего рекорда (правила базы)
export async function submitRecord(score: number): Promise<boolean> {
  const url = recordUrl();
  if (url === null) {
    return false;
  }

  const response = await request(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(score),
  });

  return response !== null && response.ok;
}