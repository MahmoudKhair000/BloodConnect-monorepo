'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
	ClipboardList,
	LayoutDashboard,
	Menu,
	Settings,
	UserRound,
	Users,
	X,
	LogOut,
	ShieldCheck,
	Package,
	ClipboardCheck,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { BrandGlyph } from '@/components/shared/BrandGlyph';
import { useI18n } from '@/components/shared/LanguageProvider';
import { HeaderControls } from '@/components/shared/ThemeToggle';
import type { MessageKey } from '@/i18n/translate';

type NavItem = {
	label: MessageKey;
	href: string;
	icon: typeof LayoutDashboard;
	adminOnly?: boolean;
	bottom?: boolean;
};

type DashboardShellProps = {
	children: ReactNode;
	variant: 'hospital' | 'donor';
	title: string;
	subtitle: string;
};

const hospitalNav: NavItem[] = [
	{ label: 'Overview', href: '/hospital/dashboard', icon: LayoutDashboard },
	{ label: 'Requisitions', href: '/hospital/requests', icon: ClipboardList },
	{ label: 'Request candidates', href: '/hospital/matching', icon: Users },
	{ label: 'Inventory', href: '/hospital/inventory', icon: Package },
	{ label: 'Donations', href: '/hospital/donations', icon: ClipboardCheck },
	{ label: 'Donors', href: '/hospital/donors', icon: ShieldCheck },
	{
		label: 'Hospital profile',
		href: '/hospital/account',
		icon: Settings,
		bottom: true,
	},
	{
		label: 'Staff',
		href: '/hospital/staff',
		icon: ShieldCheck,
		adminOnly: true,
		bottom: true,
	},
];

const donorNav: NavItem[] = [
	{ label: 'Overview', href: '/donor', icon: LayoutDashboard },
	{ label: 'Blood requests', href: '/donor/donate', icon: ClipboardList },
	{ label: 'Donation history', href: '/donor/history', icon: ClipboardList },
	{ label: 'Profile', href: '/donor/profile', icon: UserRound },
];

export function DashboardShell({
	children,
	variant,
	title,
	subtitle,
}: DashboardShellProps) {
	const pathname = usePathname();
	const [menuOpen, setMenuOpen] = useState(false);
	const nav = variant === 'hospital' ? hospitalNav : donorNav;
	const { user, logout } = useAuth();
	const { t, enumLabel, dir, locale } = useI18n();
	const accountName = user ? `${user.firstName} ${user.lastName}`.trim() : '';
	const initials = accountName
		? accountName
				.split(/\s+/)
				.map((part) => part[0])
				.join('')
				.slice(0, 2)
				.toUpperCase()
		: '—';

	function renderNavItem(item: NavItem) {
		const Icon = item.icon;
		const disabled = item.adminOnly && user?.role !== 'HOSPITAL_ADMIN';
		const active =
			pathname === item.href
			|| (item.href !== `/${variant}` && pathname.startsWith(item.href));
		const className = `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${
			disabled
				? 'cursor-not-allowed text-slate-400'
				: active
					? 'bg-[#fdf2f4] text-[#a61b35]'
					: 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
		}`;
		if (disabled) {
			return (
				<span
					key={item.href}
					aria-disabled="true"
					title={t('Only hospital administrators can access staff management')}
					className={className}
				>
					<Icon className="h-[18px] w-[18px]" />
					{t(item.label)}
				</span>
			);
		}
		return (
			<Link
				key={item.href}
				href={item.href}
				onClick={() => setMenuOpen(false)}
				className={className}
			>
				<Icon className="h-[18px] w-[18px]" />
				{t(item.label)}
			</Link>
		);
	}

	return (
		<div className="min-h-screen bg-[#f8f9ff] text-slate-900">
			<aside
				className={`fixed inset-y-0 start-0 z-50 flex w-[244px] flex-col border-e border-slate-200 bg-white transition-transform lg:translate-x-0 ${
					menuOpen
						? 'translate-x-0'
						: dir === 'rtl'
							? 'translate-x-full'
							: '-translate-x-full'
				}`}
			>
				<div className="flex h-16 items-center justify-between px-5">
					<Link
						href="/"
						className="flex items-center gap-3"
					>
						<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#a61b35] text-white">
							<BrandGlyph className="h-6 w-6" />
						</span>
						<div>
							<div className="text-sm font-extrabold tracking-tight">
								BloodConnect
							</div>
							<div className="text-[10px] font-medium text-slate-500">
								{variant === 'hospital' ? t('Hospital portal') : t('Donor portal')}
							</div>
						</div>
					</Link>
					<button
						type="button"
						aria-label={t('Close navigation')}
						onClick={() => setMenuOpen(false)}
						className="rounded-lg p-2 text-slate-500 lg:hidden"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				<nav
					className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pt-5"
					aria-label={t('Primary navigation')}
				>
					<div className="space-y-1">
						{nav.filter((item) => !item.bottom).map(renderNavItem)}
					</div>
					<div className="mt-auto space-y-1 pt-5">
						{nav.filter((item) => item.bottom).map(renderNavItem)}
					</div>
				</nav>

				<div className="mt-auto border-t border-slate-200 p-3">
					<div className="flex items-center gap-3 rounded-xl px-2 py-2">
						<div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
							{initials}
						</div>
						<div className="min-w-0 flex-1">
							<div className="truncate text-xs font-bold">
								{accountName || t('Signed out')}
							</div>
							<div className="truncate text-[10px] text-slate-500">
								{user?.type === 'staffMember'
									? user.role
										&& (locale === 'ar'
											? enumLabel(user.role)
											: user.role.replaceAll('_', ' '))
									: t('Donor account')}
							</div>
						</div>
						<button
							type="button"
							onClick={() => void logout()}
							aria-label={t('Sign out')}
							className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
						>
							<LogOut className="h-4 w-4" />
						</button>
					</div>
				</div>
			</aside>

			{menuOpen && (
				<button
					type="button"
					aria-label={t('Close navigation overlay')}
					onClick={() => setMenuOpen(false)}
					className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-sm lg:hidden"
				/>
			)}

			<div className="lg:ps-[244px]">
				<header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
					<div className="flex items-center gap-3">
						<button
							type="button"
							aria-label={t('Open navigation')}
							onClick={() => setMenuOpen(true)}
							className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
						>
							<Menu className="h-5 w-5" />
						</button>
						<div>
							<h1 className="text-base font-bold tracking-tight text-slate-950">
								{title}
							</h1>
							<p className="hidden text-xs text-slate-500 sm:block">
								{subtitle}
							</p>
						</div>
					</div>
					<HeaderControls />
				</header>
				<main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
					{children}
				</main>
			</div>
		</div>
	);
}
