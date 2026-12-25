"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Api, ApiError, profileComplete, tokenStore } from "./api";
import type { Cart, User } from "./types";

interface SessionValue {
  user: User | null;
  setUser: (u: User) => void;
  cart: Cart | null;
  cartLoading: boolean;
  setCart: (c: Cart) => void;
  refreshCart: () => Promise<void>;
  logout: () => void;
}

const SessionCtx = createContext<SessionValue | null>(null);

export function useSession() {
  const v = useContext(SessionCtx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
}

/**
 * Guards app pages. No token → /login. Profile missing city/address → /onboarding
 * (unless `allowIncomplete`, used by onboarding/profile themselves).
 */
export function SessionProvider({
  children,
  allowIncomplete = false,
  fallback,
}: {
  children: ReactNode;
  allowIncomplete?: boolean;
  fallback?: ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartLoading, setCartLoading] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!tokenStore.get()) {
      router.replace("/login");
      return;
    }
    let alive = true;
    Api.me()
      .then((u) => {
        if (!alive) return;
        if (!allowIncomplete && !profileComplete(u)) {
          router.replace("/onboarding");
          return;
        }
        setUser(u);
        setReady(true);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) return; // handled globally
        if (alive) router.replace("/login");
      });
    return () => {
      alive = false;
    };
  }, [router, allowIncomplete]);

  const refreshCart = useCallback(async () => {
    try {
      const c = await Api.cart();
      setCart(c);
    } catch {
      /* panel keeps its last state */
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready || allowIncomplete) return;
    let alive = true;
    Api.cart()
      .then((c) => alive && setCart(c))
      .catch(() => {})
      .finally(() => alive && setCartLoading(false));
    return () => {
      alive = false;
    };
  }, [ready, allowIncomplete]);

  const logout = useCallback(() => {
    tokenStore.clear();
    router.replace("/login");
  }, [router]);

  if (!ready) return <>{fallback ?? null}</>;

  return (
    <SessionCtx.Provider
      value={{
        user,
        setUser,
        cart,
        cartLoading,
        setCart: (c) => {
          setCart(c);
          setCartLoading(false);
        },
        refreshCart,
        logout,
      }}
    >
      {children}
    </SessionCtx.Provider>
  );
}
