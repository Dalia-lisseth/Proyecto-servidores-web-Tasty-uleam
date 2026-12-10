import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  apiRequest,
  type ApiUser,
  type LoginResponse,
} from '../services/apiClient';
import { SessionContext } from './session-context';
import type { SessionContextValue } from './session-context';

interface Session {
  accessToken: string;
  user: ApiUser;
}

const STORAGE_KEY = 'tasty-uleam-session';

function readSession(): Session | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (!value) return null;

    const session = JSON.parse(value) as Partial<Session>;
    if (
      typeof session.accessToken !== 'string' ||
      typeof session.user?.id !== 'number' ||
      typeof session.user.email !== 'string' ||
      !['admin', 'cliente'].includes(session.user.rol)
    ) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return session as Session;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<LoginResponse>('/usuarios/login', {
      method: 'POST',
      body: { email, password },
    });
    const nextSession = {
      accessToken: result.access_token,
      user: result.usuario,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      accessToken: session?.accessToken ?? null,
      user: session?.user ?? null,
      role: session?.user.rol ?? null,
      signIn,
      signOut,
    }),
    [session, signIn, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
