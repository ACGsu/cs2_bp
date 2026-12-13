export type Theme = 'night' | 'day';
export const THEME_KEY = 'cs2-inhouse-theme';

export function loadTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'day' ? 'day' : 'night';
  } catch {
    return 'night';
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: Theme): void {
  applyTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The current theme still works when storage is unavailable.
  }
}
