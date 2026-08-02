import { createContext, useState, useEffect, useCallback } from 'react';
import { login as apiLogin, fetchMe } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';

export const AuthContext = createContext(null);

const TOKEN_KEY = 'cmds_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // si l'API renvoie 401 sur une route protégée (JWT expiré après 1h),
  // on nettoie l'état local ; ProtectedRoute redirige ensuite vers /login
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe(token)
      .then(setUser)
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [token, logout]);

  const login = useCallback(async (email, password) => {
    const { token: newToken } = await apiLogin(email, password);
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    const me = await fetchMe(newToken);
    setUser(me);
    return me;
  }, []);

 const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
