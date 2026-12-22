'use client';

import Link from 'next/link';
import { useAuth } from '@/components/shared/AuthProvider';
import { LoadingState } from '@/components/shared/ApiState';
import { useI18n } from '@/components/shared/LanguageProvider';

export function PortalGuard({
	portal,
	children,
}: {
	portal: 'donor' | 'staffMember';
	children: React.ReactNode;
}) {
	const { user, ready } = useAuth();
	const { t } = useI18n();

	if (!ready) return <LoadingState label={t('Restoring your session...')} />;
	if (!user || user.type !== portal) {
		const href = portal === 'donor' ? '/donor/login' : '/hospital/login';
		return (
			<div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
				<h2 className="text-lg font-bold">{t('Sign in to continue')}</h2>
				<p className="mt-2 text-sm text-slate-500">
					{portal === 'donor'
						? t('This workspace requires an active donor account.')
						: t('This workspace requires an active hospital staff account.')}
				</p>
				<Link
					href={href}
					className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#a61b35] px-5 text-sm font-bold text-white"
				>
					{t('Continue to sign in')}
				</Link>
			</div>
		);
	}
	return children;
}
