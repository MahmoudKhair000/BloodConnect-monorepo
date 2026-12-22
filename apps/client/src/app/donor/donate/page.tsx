'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { useBloodRequests } from '@/components/shared/useBloodRequests';
import { listDonations } from '@/lib/donations/api';
import { acceptBloodRequest } from '@/lib/requests/api';
import { isBloodGroupCompatible, type Donation } from '@/lib/bloodconnect';
import { useI18n } from '@/components/shared/LanguageProvider';

export default function DonorRequestsPage() {
	const { user } = useAuth();
	const { t, message, bloodGroup, enumLabel, dateTime } = useI18n();
	const { requests, loading, error, reload } = useBloodRequests();
	const [busy, setBusy] = useState('');
	const [actionError, setActionError] = useState('');
	const [success, setSuccess] = useState('');
	const [scheduledRequestIds, setScheduledRequestIds] = useState<Set<string>>(
		new Set(),
	);
	const [donationsLoading, setDonationsLoading] = useState(true);
	const [donationsError, setDonationsError] = useState('');
	useEffect(() => {
		let active = true;
		listDonations()
			.then((donations: Donation[]) => {
				if (active) {
					setScheduledRequestIds(
						new Set(
							donations.flatMap((donation) =>
								donation.requestId ? [donation.requestId] : [],
							),
						),
					);
				}
			})
			.catch((caught: unknown) => {
				if (active) {
					setDonationsError(
						caught instanceof Error
							? caught.message
							: 'Could not load your scheduled donations.',
					);
				}
			})
			.finally(() => {
				if (active) setDonationsLoading(false);
			});
		return () => {
			active = false;
		};
	}, []);
	const matches = useMemo(
		() =>
			requests.filter(
				(request) =>
					user?.bloodGroup !== null
					&& user?.bloodGroup !== undefined
					&& isBloodGroupCompatible(
						user.bloodGroup,
						request.bloodGroup,
						request.component,
					)
					&& request.status === 'PENDING',
			),
		[requests, user],
	);

	async function accept(requestId: string) {
		setBusy(requestId);
		setActionError('');
		setSuccess('');
		try {
			const donation = await acceptBloodRequest(requestId);
			setScheduledRequestIds((current) =>
				new Set(current).add(donation.requestId ?? requestId),
			);
			setSuccess('Your donation has been scheduled.');
			reload();
		} catch (caught) {
			setActionError(
				caught instanceof Error
					? caught.message
					: 'Could not accept this request.',
			);
		} finally {
			setBusy('');
		}
	}

	if (loading || donationsLoading)
		return <LoadingState label={t('Loading matching requests...')} />;
	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					{t('Blood requests')}
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					{t('Open requests matching {group}', { group: bloodGroup(user?.bloodGroup) })}
				</p>
			</div>
			{error && <ErrorState message={error} />}
			{donationsError && <ErrorState message={donationsError} />}
			{actionError && <ErrorState message={actionError} />}
			{success && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
				>
					{message(success)}
				</div>
			)}
			{!user?.bloodGroup && (
				<div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
					{t('Add your blood group to your donor account to see matching requests.')}
				</div>
			)}
			{matches.length ? (
				<div className="grid gap-3">
					{matches.map((request) => (
						<article
							key={request.id}
							className="rounded-2xl border border-slate-200 bg-white p-5"
						>
							<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
								<div>
									<h3 className="text-sm font-bold">
										{t('Request {id}', { id: request.id.slice(0, 8) })}
									</h3>
									<p className="mt-1 text-xs text-slate-500">
										{bloodGroup(request.bloodGroup)} ·{' '}
										{t('{count} unit(s)', { count: request.units })} ·{' '}
										{enumLabel(request.status)}
									</p>
								</div>
								<p className="text-xs text-slate-500">
									{request.requiredBy
										? t('Needed by {date}', { date: dateTime(request.requiredBy) })
										: t('No deadline')}
								</p>
							</div>
							<div className="mt-4 border-t border-slate-100 pt-4">
								<button
									disabled={
										busy === request.id
										|| scheduledRequestIds.has(request.id)
										|| Boolean(donationsError)
									}
									onClick={() => accept(request.id)}
									className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold hover:border-[#a61b35] disabled:opacity-60"
								>
									{busy === request.id
										? t('Scheduling...')
										: scheduledRequestIds.has(request.id)
											? t('Donation scheduled')
											: t('Schedule donation')}
								</button>
							</div>
						</article>
					))}
				</div>
			) : (
				<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
					{t('There are no open requests for your blood group.')}
				</div>
			)}
		</div>
	);
}
