'use client';

import { useI18n } from '@/components/shared/LanguageProvider';
import { BrandGlyph } from '@/components/shared/BrandGlyph';

export function Brand({ compact = false }: { compact?: boolean }) {
	const { t } = useI18n();
	return (
		<div className="flex items-center gap-3">
			<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#a61b35] text-white shadow-sm">
				<BrandGlyph className="h-6 w-6" />
			</span>
			{!compact && (
				<div>
					<div className="text-lg font-extrabold leading-tight tracking-tight text-slate-950">
						BloodConnect
					</div>
					<div className="text-[11px] font-medium text-slate-500">
						{t('Saving lives together')}
					</div>
				</div>
			)}
		</div>
	);
}
