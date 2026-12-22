"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, pickAuth, setToken, unwrap } from "./api";

const AuthContext = createContext({ user: null, loading: true });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, if a token exists, ask the server who it belongs to.
  // The token alone is never trusted for role decisions in the UI beyond
  // showing menus; the backend re-checks the role on every private API.
  useEffect(() => {
    async function restore() {
      if (!getToken()) { setLoading(false); return; }
      try {
        const res = await api("/api/auth/me");
        setUser(unwrap(res)?.user || unwrap(res));
      } catch {
        clearToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    restore();
  }, []);

  async function loginWith(path, body) {
    const res = await api(path, { method: "POST", body });
    const { token, user: u } = pickAuth(res);
    if (!token) throw new Error("Server did not return a token.");
    setToken(token);
    if (u) { setUser(u); return u; }
    const me = await api("/api/auth/me");
    const fresh = unwrap(me)?.user || unwrap(me);
    setUser(fresh);
    return fresh;
  }

  const value = {
    user,
    loading,
    login: (email, password) => loginWith("/api/auth/login", { email, password }),
    register: (name, email, password) =>
      loginWith("/api/auth/register", { name, email, password }),
    googleLogin: (credential) => loginWith("/api/auth/google", { credential }),
    logout: () => { clearToken(); setUser(null); },
    setUser,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
