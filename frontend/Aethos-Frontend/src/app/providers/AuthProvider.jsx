import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authService } from "../../features/auth/services/authService";
import { setUnauthorizedHandler } from "../../services/api/apiClient";
import {
  AUTH_SESSION_KEY,
  clearAuthSession,
  readAuthSession,
  writeAuthSession,
} from "../../services/auth/authStorage";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readAuthSession());
  const [authReady] = useState(true);

  const logout = useCallback(() => {
    clearAuthSession();
    setSession(null);
  }, []);

  const setAuthFromLogin = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    const expiresInSeconds = Number(response?.expiresInSeconds);

    if (
        !response?.token ||
        !response?.role ||
        !Number.isFinite(expiresInSeconds) ||
        expiresInSeconds <= 0
    ) {
      throw new Error(
          "The login response is missing a valid token, role or expiry duration.",
      );
    }

    const nextSession = {
      token: response.token,
      tokenType: response.tokenType || "Bearer",
      role: response.role,
      organizationId: response.organizationId ?? null,
      username: credentials.username,
      expiresAt: Date.now() + expiresInSeconds * 1000,
    };

    // Save the JWT and minimum session metadata. Never save the password.
    writeAuthSession(nextSession);
    setSession(nextSession);

    return nextSession;
  }, []);

  const hasRole = useCallback(
      (role) => session?.role === role,
      [session?.role],
  );

  const hasAny = useCallback(
      (roles = []) =>
          Array.isArray(roles) && roles.some((role) => session?.role === role),
      [session?.role],
  );

  const hasAll = useCallback(
      (roles = []) =>
          Array.isArray(roles) && roles.every((role) => session?.role === role),
      [session?.role],
  );

  const isAllowed = useCallback(
      (roles = []) => Array.isArray(roles) && roles.includes(session?.role),
      [session?.role],
  );

  const isPlatformAdmin = hasRole("PLATFORM_ADMIN");
  const isTenantAdmin = hasRole("TENANT_ADMIN");

  // Centralize 401 handling so all authenticated API clients can invalidate
  // the same session.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Synchronize logout and account changes between tabs. The browser fires a
  // storage event in other tabs when the localStorage session is changed.
  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key === AUTH_SESSION_KEY && event.newValue === null) {
        clearAuthSession();
        setSession(null);
        return;
      }

      if (event.key === AUTH_SESSION_KEY || event.key === null) {
        if (event.key === null) {
          clearAuthSession();
          setSession(null);
          return;
        }

        setSession(readAuthSession());
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Re-check expiry when the user returns to a tab after the browser has
  // suspended timers or the computer has been asleep.
  useEffect(() => {
    function refreshSession() {
      setSession(readAuthSession());
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshSession();
      }
    }

    window.addEventListener("focus", refreshSession);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", refreshSession);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Automatically log out when the JWT expires.
  useEffect(() => {
    if (!session?.expiresAt) return undefined;

    const remaining = session.expiresAt - Date.now();

    if (remaining <= 0) {
      logout();
      return undefined;
    }

    const timer = window.setTimeout(logout, remaining);
    return () => window.clearTimeout(timer);
  }, [session, logout]);

  const value = useMemo(
      () => ({
        user: session ? { username: session.username, role: session.role } : null,
        userName: session?.username ?? null,
        userId: session?.username ?? null,
        token: session?.token ?? null,
        role: session?.role ?? null,
        organizationId: session?.organizationId ?? null,
        expiresAt: session?.expiresAt ?? null,
        authReady,
        isAuthenticated: Boolean(session),
        isPlatformAdmin,
        isTenantAdmin,
        hasRole,
        has: hasRole,
        hasAny,
        hasAll,
        isAllowed,
        setAuthFromLogin,
        logout,
      }),
      [
        session,
        authReady,
        isPlatformAdmin,
        isTenantAdmin,
        hasRole,
        hasAny,
        hasAll,
        isAllowed,
        setAuthFromLogin,
        logout,
      ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
