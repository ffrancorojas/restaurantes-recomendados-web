import type { AuthSession } from '@contracts';
import type { GetErrorMessageParams } from '@app/app.types';
export const SESSION_KEY = 'restaurantes.web.session';
export const LOCAL_AUTH_ENABLED = import.meta.env.DEV && import.meta.env.VITE_LOCAL_AUTH === 'true';

export function createLocalDevelopmentSession(): AuthSession {
  return {
    accessToken: '0'.repeat(64),
    expiresAt: '9999-12-31T23:59:59.999Z',
    user: {
      id: '00000000-0000-4000-8000-000000000001',
      email: 'local@localhost.invalid',
      name: 'Usuario local',
      nick: null,
      createdAt: new Date(0).toISOString(),
    },
  };
}

export function readSavedSessionState(): { session: AuthSession | null; expired: boolean } {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return { session: null, expired: false };

    const session = JSON.parse(saved) as AuthSession;
    const expiresAt = typeof session.expiresAt === 'string' ? Date.parse(session.expiresAt) : NaN;
    const expired = Boolean(session.accessToken) && (!Number.isFinite(expiresAt) || expiresAt <= Date.now());
    if (!session.accessToken || expired) {
      localStorage.removeItem(SESSION_KEY);
      return { session: null, expired };
    }

    return { session, expired: false };
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return { session: null, expired: false };
  }
}
export function getErrorMessage({ cause, fallback }: GetErrorMessageParams) {
  return cause instanceof Error ? cause.message : fallback;
}
