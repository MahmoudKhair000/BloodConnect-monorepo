'use client';

import { Languages } from 'lucide-react';
import { useI18n } from '@/components/shared/LanguageProvider';

export function LanguageToggle() {
	const { locale, setLocale } = useI18n();
	const next = locale === 'ar' ? 'en' : 'ar';
	// Each label is written in the language it switches to.
	const label = next === 'ar' ? 'العربية' : 'English';
	const description = next === 'ar' ? 'التبديل إلى العربية' : 'Switch to English';

	return (
		<button
			type="button"
			onClick={() => setLocale(next)}
			lang={next}
			aria-label={description}
			title={description}
			className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-50 dark:border-border dark:bg-surface-container-high dark:text-slate-200 dark:hover:bg-surface-container"
		>
			<Languages aria-hidden="true" className="h-4 w-4" />
			{label}
		</button>
	);
}
