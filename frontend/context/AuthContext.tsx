
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { User } from "@/types";

import {
  authApi,
  getToken,
  saveToken,
  removeToken,
} from "@/lib/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;

  login: (
    email: string,
    password: string,
  ) => Promise<void>;

  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<void>;

  logout: () => void;
}

const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined,
  );

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      try {
        const token = getToken();

        if (!token) {
          return;
        }

        const profile = await authApi.me();

        if (active) {
          setUser(profile);
        }
      } catch {
        removeToken();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    function handleUnauthorized() {
      setUser(null);
    }

    window.addEventListener(
      "learnhub:unauthorized",
      handleUnauthorized,
    );

    initializeAuth();

    return () => {
      active = false;

      window.removeEventListener(
        "learnhub:unauthorized",
        handleUnauthorized,
      );
    };
  }, []);

  async function login(
    email: string,
    password: string,
  ) {
    const response = await authApi.login(
      email,
      password,
    );

    saveToken(response.accessToken);

    setUser(response.user);
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ) {
    await authApi.register(name, email, password);

    await login(email, password);
  }

  function logout() {
    removeToken();

    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider",
    );
  }

  return context;
}
