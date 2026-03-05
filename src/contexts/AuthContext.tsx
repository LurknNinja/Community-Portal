"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { createUser, getUser, updateUser } from "@/lib/firestore";
import type { User } from "@/lib/types";
import { serverTimestamp } from "firebase/firestore";

interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
  isModerator: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const userData = await getUser(fbUser.uid);
          setUser(userData);
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const userData = await getUser(credential.user.uid);
    if (userData?.banned) {
      await signOut(auth);
      throw new Error(`Account suspended: ${userData.banReason || "Contact administrator"}`);
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName });
    await createUser(credential.user.uid, {
      email,
      displayName,
      role: "resident",
      verified: false,
      banned: false,
      postCount: 0,
      reportCount: 0,
      notificationPreferences: {
        emailAlerts: true,
        emailAnnouncements: true,
        emailEvents: false,
        emailMarketplace: false,
        pushEnabled: false,
      },
    });
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(auth, provider);
    const existingUser = await getUser(credential.user.uid);

    if (existingUser?.banned) {
      await signOut(auth);
      throw new Error("Account suspended. Contact administrator.");
    }

    if (!existingUser) {
      await createUser(credential.user.uid, {
        email: credential.user.email || "",
        displayName: credential.user.displayName || "Community Member",
        photoURL: credential.user.photoURL || undefined,
        role: "resident",
        verified: false,
        banned: false,
        postCount: 0,
        reportCount: 0,
        notificationPreferences: {
          emailAlerts: true,
          emailAnnouncements: true,
          emailEvents: false,
          emailMarketplace: false,
          pushEnabled: false,
        },
      });
    }
  };

  const logOut = async () => {
    await signOut(auth);
    setUser(null);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const refreshUser = async () => {
    if (firebaseUser) {
      const userData = await getUser(firebaseUser.uid);
      setUser(userData);
    }
  };

  const isAdmin = user?.role === "admin";
  const isModerator = user?.role === "moderator" || user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        user,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        logOut,
        resetPassword,
        refreshUser,
        isAdmin,
        isModerator,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
