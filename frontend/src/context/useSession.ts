import { useContext } from 'react';
import { SessionContext } from './session-context';
import type { SessionContextValue } from './session-context';

export function useSession(): SessionContextValue {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error('useSession debe utilizarse dentro de SessionProvider');
  }
  return session;
}
