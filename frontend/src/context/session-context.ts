import { createContext } from 'react';
import type { ApiUser } from '../services/apiClient';

export interface SessionContextValue {
  accessToken: string | null;
  user: ApiUser | null;
  role: ApiUser['rol'] | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);
