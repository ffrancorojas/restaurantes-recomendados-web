import { useCallback, useEffect, useState } from 'react';
import { authService, restaurantService } from '@services';
import { AppContext } from './app.context';
import {
  LOCAL_AUTH_ENABLED,
  SESSION_KEY,
  createLocalDevelopmentSession,
  getErrorMessage,
  readSavedSessionState,
} from './app.tools';
import type { AppProviderProps } from './app.types';

type LoadLocalitiesParams = {
  token: string;
  setAvailableLocalities: (localities: string[]) => void;
};

function loadAvailableLocalities({
  token,
  setAvailableLocalities,
}: LoadLocalitiesParams): Promise<void> {
  return restaurantService
    .listLocalities({ token })
    .then(setAvailableLocalities)
    .catch(() => setAvailableLocalities([]));
}

export function AppProvider({ children }: AppProviderProps) {
  const [initialSessionState] = useState(() =>
    LOCAL_AUTH_ENABLED
      ? { session: createLocalDevelopmentSession(), expired: false }
      : readSavedSessionState(),
  );
  const [session, setSession] = useState(initialSessionState.session);
  const [error, setError] = useState(
    initialSessionState.expired ? 'Tu sesión ha caducado. Inicia sesión de nuevo.' : '',
  );
  const [loggingIn, setLoggingIn] = useState(false);
  const [availableLocalities, setAvailableLocalities] = useState<string[]>([]);

  const refreshLocalities = useCallback((): Promise<void> => {
    const token = session?.accessToken;
    if (!token) {
      setAvailableLocalities([]);
      return Promise.resolve();
    }

    return loadAvailableLocalities({ token, setAvailableLocalities });
  }, [session?.accessToken]);

  useEffect(() => {
    if (!session) {
      setAvailableLocalities([]);
      return;
    }
    refreshLocalities();
    if (LOCAL_AUTH_ENABLED) return;

    const expiresIn = Date.parse(session.expiresAt) - Date.now();
    const expireSession = () => {
      localStorage.removeItem(SESSION_KEY);
      setSession(null);
      setError('Tu sesión ha caducado. Inicia sesión de nuevo.');
    };

    if (expiresIn <= 0) {
      expireSession();
      return;
    }

    const timeout = window.setTimeout(expireSession, expiresIn);
    return () => window.clearTimeout(timeout);
  }, [refreshLocalities, session]);

  const login = (): Promise<void> => {
    if (LOCAL_AUTH_ENABLED) {
      setSession(createLocalDevelopmentSession());
      return Promise.resolve();
    }
    setError('');
    setLoggingIn(true);

    return import('@auth')
      .then(({ loginWithGoogle }) => loginWithGoogle())
      .then((nextSession) => {
        localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
        setSession(nextSession);
      })
      .catch((cause: unknown) => {
        setError(getErrorMessage({ cause, fallback: 'No se pudo iniciar sesión.' }));
      })
      .finally(() => setLoggingIn(false));
  };

  const logout = async () => {
    if (session && !LOCAL_AUTH_ENABLED) {
      await authService.logout({ token: session.accessToken }).catch(() => undefined);
    }
    localStorage.removeItem(SESSION_KEY);
    setAvailableLocalities([]);
    setSession(LOCAL_AUTH_ENABLED ? createLocalDevelopmentSession() : null);
  };

  return (
    <AppContext.Provider
      value={{ session, availableLocalities, refreshLocalities, error, loggingIn, login, logout }}
    >
      {children}
    </AppContext.Provider>
  );
}
