'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { listDonations } from '@/lib/donations/api';
import type { Donation } from '@/lib/bloodconnect';
import { useI18n } from '@/components/shared/LanguageProvider';

export default function HistoryPage() {
	const { user } = useAuth();
	const { t, bloodGroup, enumLabel, dateTime } = useI18n();
	const [donations, setDonations] = useState<Donation[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');

	useEffect(() => {
		if (!user?.id) return;
		listDonations()
			.then(setDonations)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load donation history.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.id]);

	if (loading) return <LoadingState label={t('Loading donation history...')} />;

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					{t('Donation history')}
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					{t('Donation records associated with your account')}
				</p>
			</div>
			{error && <ErrorState message={error} />}
			{donations.length ? (
				<div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
					<table className="w-full min-w-[650px] text-start">
						<thead>
							<tr className="border-b border-slate-100 bg-[#f8f9ff]">
								{[
									t('Hospital'),
									t('Blood group'),
									t('Component'),
									t('Units'),
									t('Status'),
									t('Date'),
								].map((label) => (
									<th
										key={label}
										className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500"
									>
										{label}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{donations.map((donation) => (
								<tr
									key={donation.id}
									className="border-b border-slate-100 last:border-0"
								>
									<td className="px-5 py-4 text-xs font-bold">
										{donation.hospital?.name ?? t('Hospital')}
									</td>
									<td className="px-5 py-4 text-xs">
										{bloodGroup(donation.bloodGroup)}
									</td>
									<td className="px-5 py-4 text-xs">
										{enumLabel(donation.component)}
									</td>
									<td className="px-5 py-4 text-xs">{donation.units}</td>
									<td className="px-5 py-4 text-xs font-semibold">
										{enumLabel(donation.status)}
									</td>
									<td className="px-5 py-4 text-xs text-slate-600">
										{dateTime(donation.createdAt)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : (
				<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
					{t('No donation records have been created for your account.')}
				</div>
			)}
		</div>
	);
}
