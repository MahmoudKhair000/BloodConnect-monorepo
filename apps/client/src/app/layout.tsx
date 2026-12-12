import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { AuthProvider } from '@/components/shared/AuthProvider';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import './globals.css';

const geistSans = Geist({
	variable: '--font-geist-sans',
	subsets: ['latin'],
});

const geistMono = Geist_Mono({
	variable: '--font-geist-mono',
	subsets: ['latin'],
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

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body className="min-h-full flex flex-col">
				<ThemeProvider>
					<AuthProvider>{children}</AuthProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
