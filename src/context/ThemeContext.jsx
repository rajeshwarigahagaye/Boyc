import { createContext, useContext, useState, useEffect } from 'react';
import { getFriendlyApiError, usersAPI } from '../services/api';
import { useAuth } from './AuthContext';

const ThemeContext = createContext();
const DEFAULT_PRIMARY = '#FFD700';
const DEFAULT_SECONDARY = '#080810';

const getStoredColor = (key, fallback) => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const { isLoggedIn } = useAuth();
  const [primaryColor, setPrimaryColor] = useState(() =>
    isLoggedIn ? getStoredColor('primaryColor', DEFAULT_PRIMARY) : DEFAULT_PRIMARY
  );
  const [secondaryColor, setSecondaryColor] = useState(() =>
    isLoggedIn ? getStoredColor('secondaryColor', DEFAULT_SECONDARY) : DEFAULT_SECONDARY
  );
  const [syncError, setSyncError] = useState('');

  // Apply theme colors to CSS variables whenever they change
  useEffect(() => {
    document.documentElement.style.setProperty('--gold', primaryColor);
    document.documentElement.style.setProperty('--primary-yellow', primaryColor);
    document.documentElement.style.setProperty('--deep-black', secondaryColor);
  }, [primaryColor, secondaryColor]);

  // Apply the signed-in user's preferences without resetting them on logout.
  useEffect(() => {
    const handleThemeChange = (event) => {
      const { primaryColor, secondaryColor } = event.detail || {};
      if (typeof primaryColor === 'string') setPrimaryColor(primaryColor);
      if (typeof secondaryColor === 'string') setSecondaryColor(secondaryColor);
    };
    const resetTheme = () => {
      setPrimaryColor(DEFAULT_PRIMARY);
      setSecondaryColor(DEFAULT_SECONDARY);
    };
    window.addEventListener('boyc:theme-change', handleThemeChange);
    window.addEventListener('boyc:theme-reset', resetTheme);
    return () => {
      window.removeEventListener('boyc:theme-change', handleThemeChange);
      window.removeEventListener('boyc:theme-reset', resetTheme);
    };
  }, []);

  const syncThemeToBackend = async (primary, secondary) => {
    if (!isLoggedIn) return '';
    
    try {
      await usersAPI.updateTheme({
        primaryColor: primary,
        secondaryColor: secondary
      });
      return '';
    } catch (error) {
      return getFriendlyApiError(error, 'Unable to sync your theme settings. Please try again.');
    }
  };

  const updatePrimaryColor = async (color) => {
    setPrimaryColor(color);
    let storageError = '';
    try {
      localStorage.setItem('primaryColor', color);
    } catch {
      storageError = 'This browser could not save your theme preference.';
    }
    setSyncError(storageError || await syncThemeToBackend(color, secondaryColor));
  };

  const updateSecondaryColor = async (color) => {
    setSecondaryColor(color);
    let storageError = '';
    try {
      localStorage.setItem('secondaryColor', color);
    } catch {
      storageError = 'This browser could not save your theme preference.';
    }
    setSyncError(storageError || await syncThemeToBackend(primaryColor, color));
  };

  const resetTheme = async () => {
    setPrimaryColor(DEFAULT_PRIMARY);
    setSecondaryColor(DEFAULT_SECONDARY);
    let storageError = '';
    try {
      localStorage.setItem('primaryColor', DEFAULT_PRIMARY);
      localStorage.setItem('secondaryColor', DEFAULT_SECONDARY);
    } catch {
      storageError = 'This browser could not save your theme preference.';
    }
    setSyncError(storageError || await syncThemeToBackend(DEFAULT_PRIMARY, DEFAULT_SECONDARY));
  };

  return (
    <ThemeContext.Provider
      value={{
        primaryColor,
        secondaryColor,
        syncError,
        updatePrimaryColor,
        updateSecondaryColor,
        resetTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
