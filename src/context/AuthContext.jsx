import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, getFriendlyApiError } from '../services/api';

const AuthContext = createContext();

const persistThemePreferences = (user) => {
  const theme = {
    primaryColor: user.primaryColor || '#FFD700',
    secondaryColor: user.secondaryColor || '#080810',
  };
  try {
    localStorage.setItem('primaryColor', theme.primaryColor);
    localStorage.setItem('secondaryColor', theme.secondaryColor);
  } catch {
    console.warn('Unable to save theme preferences to browser storage.');
  }
  window.dispatchEvent(new CustomEvent('boyc:theme-change', { detail: theme }));
};

const persistAuthSession = (token, user) => {
  try {
    localStorage.setItem('token', token);
    localStorage.setItem('username', user.username);
    localStorage.setItem('userId', user.id);
    return true;
  } catch {
    try {
      ['token', 'username', 'userId'].forEach((key) => localStorage.removeItem(key));
    } catch {
      console.error('Unable to clear partially stored authentication data.');
    }
    return false;
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [userId, setUserId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load auth state from localStorage on mount
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const savedUsername = localStorage.getItem('username');
      const savedUserId = localStorage.getItem('userId');

      if (token && savedUsername) {
        setIsLoggedIn(true);
        setUsername(savedUsername);
        setUserId(savedUserId);
      }
    } catch {
      console.warn('Browser storage is unavailable; BOYC will start signed out.');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    try {
      const response = await authAPI.login(credentials);
      const { token, user } = response.data;
      if (!persistAuthSession(token, user)) {
        return { success: false, error: 'BOYC could not save your sign-in on this browser. Check browser storage permissions and try again.' };
      }

      setIsLoggedIn(true);
      setUsername(user.username);
      setUserId(user.id);
      persistThemePreferences(user);
      
      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        error: getFriendlyApiError(error, 'Unable to sign in. Please check your details and try again.')
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await authAPI.register(userData);
      const { token, user } = response.data;
      if (!persistAuthSession(token, user)) {
        return { success: false, error: 'BOYC could not save your sign-in on this browser. Check browser storage permissions and try again.' };
      }

      setIsLoggedIn(true);
      setUsername(user.username);
      setUserId(user.id);
      persistThemePreferences(user);
      
      return { success: true, user };
    } catch (error) {
      return {
        success: false,
        error: getFriendlyApiError(error, 'Unable to create your account. Please try again.')
      };
    }
  };

  const logout = () => {
    try {
      ['token', 'username', 'userId'].forEach((key) => localStorage.removeItem(key));
    } catch {
      return {
        success: false,
        error: 'BOYC could not clear this browser’s saved sign-in data. Check browser storage permissions and try again.'
      };
    }

    setIsLoggedIn(false);
    setUsername('');
    setUserId(null);
    window.dispatchEvent(new CustomEvent('boyc:theme-reset'));

    setTimeout(() => {
      window.location.href = import.meta.env.BASE_URL;
    }, 50);
    return { success: true };
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <AuthContext.Provider value={{ isLoggedIn, username, userId, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
