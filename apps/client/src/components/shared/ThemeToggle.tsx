'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/shared/ThemeProvider';

export function ThemeToggle() {
	const { theme, toggleTheme } = useTheme();
	const nextTheme = theme === 'dark' ? 'light' : 'dark';

	return (
		<button
			type="button"
			onClick={toggleTheme}
			aria-pressed={theme === 'dark'}
			aria-label={`Switch to ${nextTheme} mode`}
			title={`Switch to ${nextTheme} mode`}
			className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-border dark:bg-surface-container-high dark:text-slate-200 dark:hover:bg-surface-container"
		>
			{theme === 'dark' ? (
				<Sun className="h-4 w-4" />
			) : (
				<Moon className="h-4 w-4" />
			)}
		</button>
	);
}
