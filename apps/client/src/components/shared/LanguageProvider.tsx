'use client';

import {
	createContext,
	useCallback,
	useContext,
	useMemo,
	useState,
	type ReactNode,
} from 'react';
import {
	LOCALE_COOKIE,
	localeDirection,
	type Direction,
	type Locale,
} from '@/i18n/config';
import { createTranslator, type Translator } from '@/i18n/translate';

type LanguageContextValue = Translator & {
	locale: Locale;
	dir: Direction;
	setLocale: (locale: Locale) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyLocale(locale: Locale) {
	const root = document.documentElement;
	root.lang = locale;
	root.dir = localeDirection(locale);
	// One year; read by the root layout on the next request.
	document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageProvider({
	initialLocale,
	children,
}: {
	initialLocale: Locale;
	children: ReactNode;
}) {
	const [locale, setLocaleState] = useState<Locale>(initialLocale);

	const setLocale = useCallback((next: Locale) => {
		applyLocale(next);
		setLocaleState(next);
	}, []);

	const value = useMemo(
		() => ({
			...createTranslator(locale),
			locale,
			dir: localeDirection(locale),
			setLocale,
		}),
		[locale, setLocale],
	);

	return (
		<LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
	);
}

export function useI18n() {
	const context = useContext(LanguageContext);
	if (!context) throw new Error('useI18n must be used within LanguageProvider');
	return context;
}
