import { createContext, useContext, useEffect, useState } from "react";
import {
  clearStoredSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  loginUser,
  setStoredSession,
  signupUser,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());

  useEffect(() => {
    if (!token) {
      return undefined;
    }
    // WHY validate stored token: Clears stale localStorage sessions on 401
    // (expired JWT or rotated key) while ignoring transient network errors.
    let isMounted = true;
    fetchCurrentUser()
      .then((freshUser) => {
        if (!isMounted) return;
        setStoredSession(token, freshUser);
        setUser(freshUser);
      })
      .catch((error) => {
        if (isMounted && (error?.status === 401 || error?.status === 403)) {
          clearStoredSession();
          setToken(null);
          setUser(null);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [token]);

  function saveSession(authResponse) {
    // WHY never clear guest_cart here: Guest shoppers keep their selected items
    // when logging in or signing up so checkout continues seamlessly.
    setStoredSession(authResponse.access_token, authResponse.user);
    setToken(authResponse.access_token);
    setUser(authResponse.user);
    return authResponse.user;
  }

  async function login(credentials) {
    const authResponse = await loginUser(credentials);
    return saveSession(authResponse);
  }

  async function signup(details) {
    const authResponse = await signupUser(details);
    return saveSession(authResponse);
  }

  function logout() {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === "admin",
    isModerator: user?.role === "admin" || user?.role === "moderator",
    login,
    signup,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
