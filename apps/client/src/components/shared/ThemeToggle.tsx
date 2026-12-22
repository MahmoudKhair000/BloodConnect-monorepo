'use client';

import { Moon, Sun } from 'lucide-react';
import { useI18n } from '@/components/shared/LanguageProvider';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { useTheme } from '@/components/shared/ThemeProvider';

export function ThemeToggle() {
	const { theme, toggleTheme } = useTheme();
	const { t } = useI18n();
	const label = theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode');

	return (
		<button
			type="button"
			onClick={toggleTheme}
			aria-pressed={theme === 'dark'}
			aria-label={label}
			title={label}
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

/** The language switch and theme toggle, side by side (used in every header). */
export function HeaderControls() {
	return (
		<div className="flex items-center gap-2">
			<LanguageToggle />
			<ThemeToggle />
		</div>
	);
}
