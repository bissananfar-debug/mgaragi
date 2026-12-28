import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { THEME_KEY } from '@/lib/theme';

/** Light or dark, chosen by the visitor and remembered on the device. */
export function ThemeToggle({ ar }: { ar: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);
  const label = dark ? (ar ? 'الوضع الفاتح' : 'Mode clair') : (ar ? 'الوضع المظلم' : 'Mode sombre');
  return (
    <Button type="button" variant="ghost" size="icon" title={label} aria-label={label} aria-pressed={dark} onClick={() => {
      const next = !dark;
      document.documentElement.classList.toggle('dark', next);
      try { localStorage.setItem(THEME_KEY, next ? 'dark' : 'light'); } catch { /* storage blocked: the choice lasts for this page */ }
      setDark(next);
    }}>
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}
