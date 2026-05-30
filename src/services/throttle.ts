const USER_AGENTS = [
  "Mozilla/5.0 Chrome/122 Safari/537.36",
  "Mozilla/5.0 Firefox/123",
  "Mozilla/5.0 Safari/605.1.15",
  "Mozilla/5.0 Edge/122"
];

export function randomDelay(min = 700, max = 2200) {
  const wait = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise((resolve) => window.setTimeout(resolve, wait));
}

export function pickUserAgent() {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

export async function waitWhilePaused(shouldPause: () => boolean, shouldStop: () => boolean) {
  while (shouldPause() && !shouldStop()) {
    await randomDelay(250, 500);
  }
}

export async function retry<T>(task: () => Promise<T>, attempts = 2) {
  let lastError: unknown;
  for (let index = 0; index <= attempts; index += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      await randomDelay(500, 1400);
    }
  }
  throw lastError;
}
