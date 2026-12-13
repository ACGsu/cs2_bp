import { useEffect, useState } from 'react';
import { Moon, Sun } from '@phosphor-icons/react';
import { applyTheme, loadTheme, saveTheme, THEME_KEY } from '../../services/theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    const syncTheme = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null) {
        const next = loadTheme();
        applyTheme(next);
        setTheme(next);
      }
    };
    window.addEventListener('storage', syncTheme);
    return () => window.removeEventListener('storage', syncTheme);
  }, []);

  return (
    <button
      type="button"
      className="end-theme-toggle"
      aria-label={theme === 'night' ? '切换到白天模式' : '切换到黑夜模式'}
      title={theme === 'night' ? '切换到白天模式' : '切换到黑夜模式'}
      onClick={() => {
        const next = theme === 'night' ? 'day' : 'night';
        saveTheme(next);
        setTheme(next);
      }}
    >
      {theme === 'night' ? <Moon size={14} /> : <Sun size={14} />}
      <span className="end-theme-label">{theme === 'night' ? 'NIGHT' : 'DAY'}</span>
    </button>
  );
}
