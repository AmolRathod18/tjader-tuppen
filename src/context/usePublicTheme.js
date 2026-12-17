import { useState } from 'react';

const themeKey = 'tj-public-theme';

export default function usePublicTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem(themeKey, next);
    } catch {
      // The switch still works when the browser does not allow storage.
    }
  };

  return { theme, toggleTheme };
}
