// Use window to avoid TypeScript ImportMeta issues in the /api folder
// which sits outside /src and doesn't have vite-env.d.ts in scope
const BACKEND_URL: string =
  typeof window !== 'undefined' &&
  (window as Window & { __VITE_BACKEND_URL__?: string }).__VITE_BACKEND_URL__
    ? (window as Window & { __VITE_BACKEND_URL__?: string }).__VITE_BACKEND_URL__!
    : 'http://localhost:5000';

export const fetchForexData = async (): Promise<Array<{ symbol: string; price: number }>> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${BACKEND_URL}/api/forex`, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Forex API responded with ${res.status}`);
    }

    return res.json();
  } catch (err: unknown) {
    clearTimeout(timeout);
    const e = err as Error;
    if (e?.name === 'AbortError') {
      throw new Error('Forex API timed out');
    }
    throw err;
  }
};