'use client';

import Link from 'next/link';
import {
	ArrowRight,
	ClipboardList,
	HeartHandshake,
	Hospital,
	UserRound,
} from 'lucide-react';
import { Brand } from '@/components/shared/Brand';
import { useI18n } from '@/components/shared/LanguageProvider';
import { HeaderControls } from '@/components/shared/ThemeToggle';

export default function Home() {
	const { t } = useI18n();

	return (
		<div className="min-h-screen bg-[#f8f9ff]">
			<header className="border-b border-slate-200 bg-white">
				<div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
					<Brand />
					<nav className="flex items-center gap-3">
						<Link
							href="/donor/login"
							className="hidden px-3 py-2 text-sm font-bold text-slate-600 hover:text-slate-950 sm:block"
						>
							{t('Donor sign in')}
						</Link>
						<Link
							href="/hospital/login"
							className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
						>
							{t('Hospital staff')}
						</Link>
						<HeaderControls />
					</nav>
				</div>
			</header>
			<main>
				<section className="relative overflow-hidden">
					<div className="absolute -end-36 -top-20 h-[480px] w-[480px] rounded-full bg-red-100/70 blur-3xl" />
					<div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
						<div className="max-w-3xl">
							<span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-[#a61b35]">
								<HeartHandshake className="h-4 w-4" />
								{t('A simpler way to connect')}
							</span>
							<h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-6xl">
								{t('Bring blood donors and hospitals')}{' '}
								<span className="text-[#a61b35]">{t('together.')}</span>
							</h1>
							<p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
								{t(
									"Create a donor account, browse blood requests, or sign in as hospital staff to manage your hospital's requests.",
								)}
							</p>
							<div className="mt-8 flex flex-col gap-3 sm:flex-row">
								<Link
									href="/donor/register"
									className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#a61b35] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#8f162c]"
								>
									{t('Become a donor')}{' '}
									<ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
								</Link>
								<Link
									href="/donor/login"
									className="flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-bold text-slate-700 hover:bg-slate-50"
								>
									{t('Donor sign in')}
								</Link>
							</div>
						</div>
					</div>
				</section>

				<section className="border-y border-slate-200 bg-white py-14">
					<div className="mx-auto grid max-w-7xl gap-5 px-5 sm:px-8 md:grid-cols-3">
						{[
							{
								icon: UserRound,
								title: t('Donor accounts'),
								description: t(
									'Register or sign in and review your account details.',
								),
								href: '/donor/register',
								link: t('Create donor account'),
							},
							{
								icon: ClipboardList,
								title: t('Blood requests'),
								description: t(
									'View open requests for your recorded blood group.',
								),
								href: '/donor/login',
								link: t('Donor portal'),
							},
							{
								icon: Hospital,
								title: t('Hospital workspace'),
								description: t(
									'Create and track blood requests for your hospital.',
								),
								href: '/hospital/login',
								link: t('Staff sign in'),
							},
						].map(({ icon: Icon, title, description, href, link }) => (
							<article
								key={href + title}
								className="rounded-2xl border border-slate-200 bg-[#f8f9ff] p-5"
							>
								<span className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#a61b35]">
									<Icon className="h-5 w-5" />
								</span>
								<h2 className="mt-4 text-base font-bold">{title}</h2>
								<p className="mt-2 text-sm leading-6 text-slate-600">
									{description}
								</p>
								<Link
									href={href}
									className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#a61b35]"
								>
									{link}
									<ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
								</Link>
							</article>
						))}
					</div>
					<p className="mx-auto mt-8 max-w-7xl px-5 text-xs leading-5 text-slate-500 sm:px-8">
						{t(
							'Request matching uses blood group compatibility and separately fetched donors. Staff can also manage inventory, status transitions, donations, and verifier reviews through the API.',
						)}
					</p>
				</section>
			</main>
		</div>
	);
}
