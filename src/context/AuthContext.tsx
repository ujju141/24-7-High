import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../lib/firebase';
import { UserProfile, UserRole } from '../types';

const BOOTSTRAPPED_ADMIN_EMAIL = 'ujwal.0251mba453@dgu.ac.in';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  verifyAge: (birthYear: number, minAge: number) => Promise<{ ok: boolean; message: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const ensureUserDocuments = async (user: User): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const piiRef = doc(db, 'users', user.uid, 'private', 'pii');
    const customerRef = doc(db, 'customers', user.uid);

    const isBootAdmin =
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }

    if (!snap.exists()) {
      const assignedRole: UserRole = isBootAdmin ? 'SUPER_ADMIN' : 'CUSTOMER';
      const displayName = user.displayName || user.email?.split('@')[0] || 'Guest Member';
      try {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: displayName.slice(0, 120),
          role: assignedRole,
          loyaltyPoints: isBootAdmin ? 2500 : 150,
          membershipLevel: isBootAdmin ? 'Black' : 'Bronze',
          ageVerified: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(piiRef, {
          uid: user.uid,
          email: (user.email || '').slice(0, 160),
          phone: '',
          address: '',
          updatedAt: serverTimestamp(),
        });

        if (user.emailVerified) {
          await setDoc(customerRef, {
            uid: user.uid,
            name: displayName.slice(0, 120),
            segment: isBootAdmin ? 'Premium' : 'New',
            membershipLevel: isBootAdmin ? 'Black' : 'Bronze',
            loyaltyPoints: isBootAdmin ? 2500 : 150,
            totalVisits: 1,
            totalSpend: 0,
            preferences: 'Lounge Tasting',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }

      return {
        uid: user.uid,
        displayName,
        role: assignedRole,
        loyaltyPoints: isBootAdmin ? 2500 : 150,
        membershipLevel: isBootAdmin ? 'Black' : 'Bronze',
        ageVerified: false,
        email: user.email || undefined,
        emailVerified: user.emailVerified,
      };
    }

    const data = snap.data();
    return {
      uid: user.uid,
      displayName: data.displayName || user.displayName || 'Guest Member',
      role: isBootAdmin ? 'SUPER_ADMIN' : (data.role as UserRole) || 'CUSTOMER',
      staffTitle: data.staffTitle,
      loyaltyPoints: typeof data.loyaltyPoints === 'number' ? data.loyaltyPoints : 0,
      membershipLevel: data.membershipLevel || 'Bronze',
      ageVerified: Boolean(data.ageVerified),
      birthYear: typeof data.birthYear === 'number' ? data.birthYear : undefined,
      email: user.email || undefined,
      emailVerified: user.emailVerified,
    };
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const loaded = await ensureUserDocuments(user);
          setProfile(loaded);
        } catch (err) {
          console.error('Failed loading user profile:', err);
          setProfile({
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'Guest Member',
            role:
              user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified
                ? 'SUPER_ADMIN'
                : 'CUSTOMER',
            loyaltyPoints: 0,
            membershipLevel: 'Bronze',
            ageVerified: false,
            email: user.email || undefined,
            emailVerified: user.emailVerified,
          });
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Auth Console. Please sign in with Google or enable Email/Password provider in Firebase Authentication.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Invalid email or password. Please verify your credentials.';
    }
    if (code === 'auth/user-not-found') {
      return 'No account found with that email address.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists with that email address.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed before completion.';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const loginWithGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim().slice(0, 120) });
      }
      await sendEmailVerification(cred.user);
      const loaded = await ensureUserDocuments(cred.user);
      setProfile(loaded);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (err) {
      setAuthError(formatAuthError(err));
      throw err;
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    setAuthLoading(true);
    try {
      await signOut(auth);
      setProfile(null);
    } finally {
      setAuthLoading(false);
    }
  };

  const verifyAge = async (
    birthYear: number,
    minAge: number
  ): Promise<{ ok: boolean; message: string }> => {
    const currentYear = new Date().getFullYear();
    const age = currentYear - birthYear;
    if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > currentYear) {
      return { ok: false, message: 'Please enter a valid 4-digit birth year.' };
    }
    if (age < minAge) {
      return {
        ok: false,
        message: `Legal compliance notice: Guests must be at least ${minAge} years old to browse or order alcoholic beverages. Non-alcoholic mocktails, infusions, and dining remain available.`,
      };
    }

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          ageVerified: true,
          birthYear,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }

    setProfile((prev) => (prev ? { ...prev, ageVerified: true, birthYear } : prev));
    return { ok: true, message: 'Legal drinking age verified for this session.' };
  };

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    const loaded = await ensureUserDocuments(auth.currentUser);
    setFirebaseUser(auth.currentUser);
    setProfile(loaded);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        authLoading,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerification,
        logout,
        verifyAge,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
