import { useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  getStoredToken,
  loginDemoUser,
  loginUser,
  registerUser,
  setStoredToken,
} from '../api/auth.js';
import { AuthContext } from './useAuth.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      return;
    }

    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) {
          setStoredToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function signIn(credentials) {
    const data = await loginUser(credentials);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(details) {
    const data = await registerUser(details);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function signInDemo() {
    const data = await loginDemoUser();
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function signOut() {
    setStoredToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, register, signInDemo, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
