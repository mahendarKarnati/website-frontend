import { createContext, useContext, useEffect, useState } from 'react';
import api from '../axiosConfig';
import { applyTheme } from './theme';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState({ version: 0, overrides: {} });

  useEffect(() => {
    const controller = new AbortController();
    api.get('/theme', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted && data?.overrides) setTheme(data);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => applyTheme(theme.overrides), [theme.overrides]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
