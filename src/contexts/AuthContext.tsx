import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { ADMIN_EMAIL } from '../types/menque';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const normalizedEmail = currentUser.email?.trim().toLowerCase() ?? '';
      const isVerified = Boolean(currentUser.emailVerified);
      const emailMatchesOwner = isVerified && normalizedEmail === ADMIN_EMAIL;

      if (emailMatchesOwner) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      if (!isVerified) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const [adminDoc, emailDoc] = await Promise.all([
          getDoc(doc(db, 'admins', currentUser.uid)),
          normalizedEmail ? getDoc(doc(db, 'adminEmails', normalizedEmail)) : Promise.resolve(null),
        ]);
        setIsAdmin(adminDoc.exists() || Boolean(emailDoc?.exists()));
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return credential.user;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('popup-closed-by-user')) {
        setAuthError('Inicio de sesión cancelado.');
      } else if (message.includes('popup-blocked')) {
        setAuthError('El navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta nuevamente.');
      } else {
        setAuthError('No fue posible iniciar sesión con Google. Intenta de nuevo.');
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      authError,
      signingIn,
      signInWithGoogle,
      logout,
      clearAuthError,
    }),
    [user, authReady, isAdmin, authError, signingIn, signInWithGoogle, logout, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
