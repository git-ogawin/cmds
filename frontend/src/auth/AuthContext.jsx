import {
  createContext,
  useState,
  useEffect,
  useCallback,
} from 'react';

import {
  login as apiLogin,
  fetchMe,
  verifyLoginCode as apiVerifyLoginCode,
  resendLoginCode as apiResendLoginCode,
} from '../api/auth';

import { setUnauthorizedHandler } from '../api/client';

export const AuthContext = createContext(null);

const TOKEN_KEY = 'cmds_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY)
  );

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Déconnexion automatique lorsqu'un JWT n'est plus valide.
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // Récupération du profil lors du chargement ou du renouvellement du JWT.
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    setLoading(true);

    fetchMe(token)
      .then((me) => {
        if (!cancelled) {
          setUser(me);
        }
      })
      .catch(() => {
        if (!cancelled) {
          logout();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  // Enregistrement d'une session après obtention du JWT.
  const ouvrirSession = useCallback(async (newToken) => {
    if (!newToken) {
      throw new Error('Le serveur n’a pas fourni de jeton de connexion.');
    }

    try {
      const me = await fetchMe(newToken);

      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
      setUser(me);

      return me;
    } catch (error) {
      logout();
      throw error;
    }
  }, [logout]);

  // Première étape : email et mot de passe.
  const login = useCallback(async (email, password) => {
    const response = await apiLogin(email, password);

    // Le serveur demande une vérification par email.
    if (response?.verificationRequired === true) {
      if (!response.challengeToken) {
        throw new Error(
          'Le serveur n’a pas fourni de demande de vérification valide.'
        );
      }

      return {
        verificationRequired: true,
        challengeToken: response.challengeToken,
      };
    }

    // Connexion directe lorsque le code email n'est pas nécessaire.
    if (response?.token) {
      return ouvrirSession(response.token);
    }

    throw new Error('Réponse de connexion invalide.');
  }, [ouvrirSession]);

  // Deuxième étape : validation du code reçu par email.
  const verifyLogin = useCallback(async (challengeToken, code) => {
    const response = await apiVerifyLoginCode(
      challengeToken,
      code
    );

    if (!response?.token) {
      throw new Error(
        'La vérification a réussi, mais aucun jeton de connexion n’a été reçu.'
      );
    }

    return ouvrirSession(response.token);
  }, [ouvrirSession]);

  // Demande d'un nouveau code.
  const resendLoginCode = useCallback(async (challengeToken) => {
    return apiResendLoginCode(challengeToken);
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        login,
        verifyLogin,
        resendLoginCode,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}