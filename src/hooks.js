import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPokemonPage, getSamplePage } from './pokemon.js';

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function usePageTitle(title) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? title + ' | Pokédex Field Guide' : 'Pokédex Field Guide';
    return () => {
      document.title = previous;
    };
  }, [title]);
}

const THEME_KEY = 'pokedex.theme';

export function useTheme() {
  const [theme, setThemeState] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // A blocked storage API should not stop the theme from applying.
    }
  }, [theme]);

  const setTheme = useCallback((next) => {
    const commit = () => setThemeState(next);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduceMotion) {
      commit();
      return;
    }
    document.startViewTransition(commit);
  }, []);

  return { theme, setTheme };
}

/**
 * Loads one page of the catalogue. The bundled sample is calculated during render
 * so it is never one render behind the URL. Live data is keyed by its request, so
 * a previous page's result can never trigger pagination fixes for a new page.
 * If the live API times out or fails, the parent is told to switch to the sample.
 */
export function useCatalogue({ page, query, type, sort, sampleMode, onFallback }) {
  const sampleResult = useMemo(
    () => (sampleMode ? getSamplePage({ page, query, type, sort }) : null),
    [sampleMode, page, query, type, sort],
  );
  const requestKey = [page, query, type, sort].join('|');
  const [live, setLive] = useState({ key: null, result: null, loading: true });

  useEffect(() => {
    if (sampleMode) return undefined;

    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    setLive({ key: requestKey, result: null, loading: true });

    getPokemonPage({ page, query, type, sort, signal: controller.signal })
      .then((data) => {
        if (active) setLive({ key: requestKey, result: data, loading: false });
      })
      .catch(() => {
        if (active) onFallback?.();
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [sampleMode, requestKey, page, query, type, sort, onFallback]);

  if (sampleMode) return { result: sampleResult, loading: false };

  const current = live.key === requestKey;
  return {
    result: current ? live.result : null,
    loading: !current || live.loading,
  };
}
