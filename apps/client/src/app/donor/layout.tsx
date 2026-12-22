'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DashboardShell } from '@/components/shared/DashboardShell';
import { PortalGuard } from '@/components/shared/PortalGuard';
import { useI18n } from '@/components/shared/LanguageProvider';

export default function DonorLayout({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { t } = useI18n();
	if (pathname === '/donor/register' || pathname === '/donor/login') {
		return <>{children}</>;
	}
	return (
		<DashboardShell
			variant="donor"
			title={t('Donor Portal')}
			subtitle={t('Donor workspace')}
		>
			<PortalGuard portal="donor">{children}</PortalGuard>
		</DashboardShell>
	);
}
