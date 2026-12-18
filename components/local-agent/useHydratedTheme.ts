'use client';
import { useEffect, useState } from 'react';
import { useTheme } from '../ThemeProvider';

/**
 * Đồng bộ trạng thái theme an toàn cho SSR/hydration (`mounted = false` luôn khớp mặc định server).
 */
export function useHydratedTheme(): { isDark: boolean; toggleTheme: () => void } {
  const { theme, toggle } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return {
    isDark: mounted ? theme !== 'light' : true,
    toggleTheme: toggle,
  };
}
