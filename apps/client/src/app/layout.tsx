import { Suspense } from 'react';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Geist, Geist_Mono, Noto_Sans_Arabic } from 'next/font/google';
import { AuthProvider } from '@/components/shared/AuthProvider';
import { LanguageProvider } from '@/components/shared/LanguageProvider';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import {
	LOCALE_COOKIE,
	defaultLocale,
	isLocale,
	localeBootScript,
} from '@/i18n/config';
import './globals.css';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
});

const notoArabic = Noto_Sans_Arabic({
	variable: '--font-arabic',
	subsets: ['arabic'],
});

export const metadata: Metadata = {
	title: 'BloodConnect',
	description: 'Connecting blood donors with hospitals and patients.',
	icons: {
		icon: [
			{ url: '/bloodconnect-mark.svg', type: 'image/svg+xml', sizes: 'any' },
			{ url: '/icons/32', type: 'image/png', sizes: '32x32' },
		],
	},
};

/**
 * Reads the language cookie so the server renders the chosen language. It
 * reads request data, so it sits inside <Suspense> (Cache Components); the
 * <html> shell stays static and the boot script sets its lang/dir.
 */
async function LocalizedApp({ children }: { children: React.ReactNode }) {
	const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
	const locale = isLocale(saved) ? saved : defaultLocale;
	return (
		<LanguageProvider initialLocale={locale}>
			<ThemeProvider>
				<AuthProvider>{children}</AuthProvider>
			</ThemeProvider>
		</LanguageProvider>
	);
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			dir="ltr"
			// The boot script may change lang/dir before hydration.
			suppressHydrationWarning
			className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}
		>
			<head>
				<script dangerouslySetInnerHTML={{ __html: localeBootScript }} />
			</head>
			<body className="min-h-full flex flex-col">
				<Suspense fallback={null}>
					<LocalizedApp>{children}</LocalizedApp>
				</Suspense>
			</body>
		</html>
	);
}
