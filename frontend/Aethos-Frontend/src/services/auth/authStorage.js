/**
 * Centralized browser storage for the Aethos authentication session.
 *
 * The access token and the minimum session metadata are stored together in
 * localStorage so authentication survives tab closure and browser restarts,
 * until the JWT expires or the user logs out.
 *
 * Passwords are never stored here.
 */

export const AUTH_SESSION_KEY = "gk_session";

// Keys used by the previous sessionStorage implementation. They are read
// once for migration and then removed.
const LEGACY_ACCESS_TOKEN_KEY = "gk_access_token";

let memorySessionFallback = null;

function normalizeSession(value) {
  if (!value || typeof value !== "object") return null;

  const token = typeof value.token === "string" ? value.token.trim() : "";
  const role = typeof value.role === "string" ? value.role.trim() : "";
  const expiresAt = Number(value.expiresAt);

  if (!token || !role || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return null;
  }

  return {
    token,
    tokenType: value.tokenType || "Bearer",
    role,
    organizationId: value.organizationId ?? null,
    username: typeof value.username === "string" ? value.username : "",
    expiresAt,
  };
}

function removeLegacySession() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    window.sessionStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }

  try {
    window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // The current session is stored under AUTH_SESSION_KEY instead.
  }
}

/** Read and validate the persistent session. Also migrates an old session. */
export function readAuthSession() {
  if (typeof window === "undefined") return null;

  let localStorageAvailable = false;
  let storedValue = null;

  try {
    storedValue = window.localStorage.getItem(AUTH_SESSION_KEY);
    localStorageAvailable = true;
  } catch {
    // Fall back to the in-memory session if browser storage is blocked.
    return normalizeSession(memorySessionFallback);
  }

  if (storedValue) {
    try {
      const session = normalizeSession(JSON.parse(storedValue));

      if (session) {
        memorySessionFallback = session;
        removeLegacySession();
        return session;
      }
    } catch {
      // A malformed stored session is treated as invalid below.
    }

    clearAuthSession();
    return null;
  }

  // Migrate a valid session created by the older sessionStorage version.
  // This prevents an update from unexpectedly logging out an active user.
  try {
    const legacyValue = window.sessionStorage.getItem(AUTH_SESSION_KEY);

    if (legacyValue) {
      const legacySession = normalizeSession(JSON.parse(legacyValue));

      if (legacySession) {
        writeAuthSession(legacySession);
        removeLegacySession();
        return legacySession;
      }
    }
  } catch {
    // Ignore malformed or inaccessible legacy storage.
  }

  removeLegacySession();

  // This fallback is useful only when a write was blocked after the current
  // page authenticated. A normal logout clears it explicitly.
  return localStorageAvailable ? normalizeSession(memorySessionFallback) : null;
}

/** Persist a validated session. Returns false if persistent storage is blocked. */
export function writeAuthSession(sessionValue) {
  const session = normalizeSession(sessionValue);

  if (!session) {
    throw new Error("Cannot persist an invalid or expired authentication session.");
  }

  memorySessionFallback = session;

  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    removeLegacySession();
    return true;
  } catch {
    // The current tab can continue using the in-memory session, but it will
    // not survive a reload if the browser blocks localStorage.
    return false;
  }
}

/** Remove the current session and all legacy authentication keys. */
export function clearAuthSession() {
  memorySessionFallback = null;

  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(AUTH_SESSION_KEY);
    window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // Continue clearing legacy session storage below.
  }

  try {
    window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    window.sessionStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

/** Used by Axios so every request reads the same current stored token. */
export function getStoredAccessToken() {
  return readAuthSession()?.token ?? null;
}
