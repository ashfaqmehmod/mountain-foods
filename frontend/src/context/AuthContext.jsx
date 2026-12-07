import { createContext, useContext, useState } from "react";
import {
  clearStoredSession,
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
