'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { DashboardShell } from '@/components/shared/DashboardShell';
import { PortalGuard } from '@/components/shared/PortalGuard';
import { useI18n } from '@/components/shared/LanguageProvider';

export default function HospitalLayout({ children }: { children: ReactNode }) {
	const pathname = usePathname();
	const { t } = useI18n();
	if (pathname === '/hospital/login') return <>{children}</>;
	return (
		<DashboardShell
			variant="hospital"
			title={t('Hospital Operations')}
			subtitle={t('Staff workspace')}
		>
			<PortalGuard portal="staffMember">{children}</PortalGuard>
		</DashboardShell>
	);
}
