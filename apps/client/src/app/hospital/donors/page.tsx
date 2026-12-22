'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { Modal } from '@/components/ui/Modal';
import {
	listDonors,
	reactivateDonor,
	suspendDonor,
	updateDonorVerificationStatus,
} from '@/lib/donors/api';
import { useI18n } from '@/components/shared/LanguageProvider';
import {
	formatBloodGroup,
	formatEnumLabel,
	type BloodGroup,
	type Donor,
} from '@/lib/bloodconnect';

const bloodGroups: BloodGroup[] = [
	'A_POSITIVE',
	'A_NEGATIVE',
	'B_POSITIVE',
	'B_NEGATIVE',
	'AB_POSITIVE',
	'AB_NEGATIVE',
	'O_POSITIVE',
	'O_NEGATIVE',
];

type DonorSortOption =
	| 'updated-newest'
	| 'updated-oldest'
	| 'status-ascending'
	| 'status-descending';

type OtherDonorFilter = 'all' | 'VERIFIED' | 'REJECTED';

export default function DonorsPage() {
	const { user } = useAuth();
	const { t, enumLabel, dateTime, ltr, bloodGroup: groupLabel } = useI18n();
	const [donors, setDonors] = useState<Donor[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState('');
	const [error, setError] = useState('');
	const [searchQuery, setSearchQuery] = useState('');
	const [sortBy, setSortBy] = useState<DonorSortOption>('updated-newest');
	const [otherDonorFilter, setOtherDonorFilter] =
		useState<OtherDonorFilter>('all');
	const [verifyingDonor, setVerifyingDonor] = useState<Donor | null>(null);
	const [suspendingDonor, setSuspendingDonor] = useState<Donor | null>(null);
	const [suspendError, setSuspendError] = useState('');
	const [notice, setNotice] = useState<{
		name: string;
		cancelledDonations: number;
	} | null>(null);
	const [selectedBloodGroup, setSelectedBloodGroup] = useState<BloodGroup | ''>(
		'',
	);

	async function load() {
		setLoading(true);
		setError('');
		try {
			setDonors(await listDonors());
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not load donor registrations.',
			);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		listDonors()
			.then(setDonors)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load donor registrations.',
				),
			)
			.finally(() => setLoading(false));
	}, []);

	async function review(donor: Donor, status: 'REJECTED') {
		setBusy(donor.id);
		setError('');
		try {
			await updateDonorVerificationStatus(donor.id, status);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not complete registration review.',
			);
		} finally {
			setBusy('');
		}
	}

	async function reactivate(donor: Donor) {
		setBusy(donor.id);
		setError('');
		try {
			await reactivateDonor(donor.id);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not reactivate the donor.',
			);
		} finally {
			setBusy('');
		}
	}

	// Only hospital admins can suspend (the API enforces the same rule).
	const canSuspend = (donor: Donor) =>
		user?.role === 'HOSPITAL_ADMIN' && donor.status !== 'SUSPENDED';

	function openSuspendModal(donor: Donor) {
		setSuspendError('');
		setNotice(null);
		setSuspendingDonor(donor);
	}

	async function confirmSuspend() {
		if (!suspendingDonor) return;
		const donor = suspendingDonor;
		setBusy(donor.id);
		setSuspendError('');
		try {
			const result = await suspendDonor(donor.id);
			setSuspendingDonor(null);
			setNotice({
				name: `${donor.firstName} ${donor.lastName}`,
				cancelledDonations: result.cancelledDonations,
			});
			await load();
		} catch (caught) {
			setSuspendError(
				caught instanceof Error
					? caught.message
					: 'Could not suspend the donor.',
			);
		} finally {
			setBusy('');
		}
	}

	// Any staff member can reactivate an inactive donor; lifting a
	// suspension needs a hospital admin (the API enforces the same rule).
	const canReactivate = (donor: Donor) =>
		donor.status === 'INACTIVE'
		|| (donor.status === 'SUSPENDED' && user?.role === 'HOSPITAL_ADMIN');

	function openVerificationModal(donor: Donor) {
		setError('');
		setVerifyingDonor(donor);
		setSelectedBloodGroup(donor.bloodGroup ?? '');
	}

	async function verifyDonor(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!verifyingDonor) return;

		setBusy(verifyingDonor.id);
		setError('');
		try {
			const bloodGroup = selectedBloodGroup || null;
			await updateDonorVerificationStatus(
				verifyingDonor.id,
				'VERIFIED',
				bloodGroup,
			);
			setVerifyingDonor(null);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not complete donor verification.',
			);
		} finally {
			setBusy('');
		}
	}

	if (loading) return <LoadingState label={t('Loading donors...')} />;
	const query = searchQuery.trim().toLowerCase();
	const matchingDonors = donors.filter((donor) =>
		[
			donor.firstName,
			donor.lastName,
			donor.email,
			donor.contactPhone,
			formatBloodGroup(donor.bloodGroup),
			formatEnumLabel(donor.verificationStatus),
			formatEnumLabel(donor.status),
			// Also match the labels as shown in the current language.
			enumLabel(donor.verificationStatus),
			enumLabel(donor.status),
		].some((value) => value.toLowerCase().includes(query)),
	);
	const sortDonors = (items: Donor[]) =>
		[...items].sort((first, second) => {
			if (sortBy === 'updated-newest' || sortBy === 'updated-oldest') {
				const difference =
					new Date(first.updatedAt).getTime()
					- new Date(second.updatedAt).getTime();
				return sortBy === 'updated-newest' ? -difference : difference;
			}

			const difference = first.verificationStatus.localeCompare(
				second.verificationStatus,
			);
			return sortBy === 'status-ascending' ? difference : -difference;
		});
	const pendingDonors = sortDonors(
		matchingDonors.filter((donor) => donor.verificationStatus === 'PENDING'),
	);
	const otherDonors = sortDonors(matchingDonors);
	const filteredOtherDonors = otherDonors.filter(
		(donor) =>
			otherDonorFilter === 'all'
			|| donor.verificationStatus === otherDonorFilter,
	);

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					{t('Donor management')}
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					{t('Review pending registrations and view all other donors')}
				</p>
			</div>
			{error && !verifyingDonor && <ErrorState message={error} />}
			{notice && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
				>
					{notice.cancelledDonations === 0
						? t('{name} was suspended.', { name: notice.name })
						: notice.cancelledDonations === 1
							? t('{name} was suspended, and 1 scheduled donation was cancelled.', {
									name: notice.name,
								})
							: t(
									'{name} was suspended, and {count} scheduled donations were cancelled.',
									{ name: notice.name, count: notice.cancelledDonations },
								)}
				</div>
			)}
			<div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
				<label className="text-xs font-bold text-slate-700">
					{t('Search donors')}
					<input
						type="search"
						value={searchQuery}
						onChange={(event) => setSearchQuery(event.currentTarget.value)}
						placeholder={t('Name, email, phone, blood group or status')}
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
				<label className="text-xs font-bold text-slate-700">
					{t('Sort donors')}
					<select
						value={sortBy}
						onChange={(event) =>
							setSortBy(event.currentTarget.value as DonorSortOption)
						}
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
					>
						<option value="updated-newest">{t('Last updated (newest)')}</option>
						<option value="updated-oldest">{t('Last updated (oldest)')}</option>
						<option value="status-ascending">{t('Status (A–Z)')}</option>
						<option value="status-descending">{t('Status (Z–A)')}</option>
					</select>
				</label>
			</div>
			<section className="space-y-3">
				<div>
					<h3 className="text-base font-bold">{t('Pending registrations')}</h3>
					<p className="text-xs text-slate-500">
						{pendingDonors.length === 1
							? t('1 donor awaiting review')
							: t('{count} donors awaiting review', { count: pendingDonors.length })}
					</p>
				</div>
				{pendingDonors.length ? (
					<div className="max-h-[70vh] space-y-3 overflow-y-auto pe-1">
						{pendingDonors.map((donor) => (
							<article
								key={donor.id}
								className="rounded-2xl border border-slate-200 bg-white p-5"
							>
								<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
									<div>
										<h3 className="text-sm font-bold">
											{donor.firstName} {donor.lastName}
										</h3>
										<p className="mt-1 text-xs text-slate-500">
											{groupLabel(donor.bloodGroup)} · {ltr(donor.email)}
											{donor.contactPhone ? ` · ${ltr(donor.contactPhone)}` : ''}
										</p>
										<p className="mt-1 text-xs text-slate-500">
											{t('Updated {date}', { date: dateTime(donor.updatedAt) })}
										</p>
									</div>
									<span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold text-amber-700">
										{enumLabel(donor.verificationStatus)}
									</span>
								</div>
								{user?.role === 'MEDICAL_VERIFIER'
								|| user?.role === 'HOSPITAL_ADMIN' ? (
									<div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
										<button
											disabled={busy === donor.id}
											onClick={() => openVerificationModal(donor)}
											className="min-h-11 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-60"
										>
											{t('Verify')}
										</button>
										<button
											disabled={busy === donor.id}
											onClick={() => review(donor, 'REJECTED')}
											className="min-h-11 rounded-xl border border-red-200 px-4 text-xs font-bold text-red-700 disabled:opacity-60"
										>
											{t('Reject')}
										</button>
									</div>
								) : (
									<p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
										{t(
											'Only medical verifiers or hospital administrators can review donor registrations.',
										)}
									</p>
								)}
							</article>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{query
							? t('No pending donors match your search.')
							: t('No donor registrations are waiting for review.')}
					</div>
				)}
			</section>
			<section className="space-y-3">
				<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
					<div>
						<h3 className="text-base font-bold">{t('Other donors')}</h3>
						<p className="text-xs text-slate-500">
							{filteredOtherDonors.length === 1
								? t('1 donor')
								: t('{count} donors', { count: filteredOtherDonors.length })}
						</p>
					</div>
					<label className="text-xs font-bold text-slate-700">
						{t('Filter by status')}
						<select
							value={otherDonorFilter}
							onChange={(event) =>
								setOtherDonorFilter(
									event.currentTarget.value as OtherDonorFilter,
								)
							}
							className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
						>
							<option value="all">{t('All statuses')}</option>
							<option value="VERIFIED">{enumLabel('VERIFIED')}</option>
							<option value="REJECTED">{enumLabel('REJECTED')}</option>
						</select>
					</label>
				</div>
				{filteredOtherDonors.length ? (
					<div className="max-h-[70vh] space-y-3 overflow-y-auto pe-1">
						{filteredOtherDonors.map((donor) => (
							<article
								key={donor.id}
								className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
							>
								<div>
									<h4 className="text-sm font-bold">
										{donor.firstName} {donor.lastName}
									</h4>
									<p className="mt-1 text-xs text-slate-500">
										{groupLabel(donor.bloodGroup)} · {ltr(donor.email)}
										{donor.contactPhone ? ` · ${ltr(donor.contactPhone)}` : ''}
									</p>
									<p className="mt-1 text-xs text-slate-500">
										{t('Updated {date}', { date: dateTime(donor.updatedAt) })}
									</p>
								</div>
								<div className="flex flex-wrap items-center gap-2">
									{donor.status !== 'ACTIVE' && (
										<span
											className={`w-fit rounded-full px-3 py-1 text-[10px] font-bold ${
												donor.status === 'SUSPENDED'
													? 'bg-red-50 text-red-700'
													: 'bg-amber-50 text-amber-700'
											}`}
										>
											{donor.status === 'SUSPENDED'
												? t('Account suspended')
												: t('Account inactive')}
										</span>
									)}
									<span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-700">
										{enumLabel(donor.verificationStatus)}
									</span>
									{canReactivate(donor) && (
										<button
											type="button"
											disabled={busy === donor.id}
											onClick={() => reactivate(donor)}
											className="min-h-9 rounded-xl border border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
										>
											{busy === donor.id ? t('Reactivating...') : t('Reactivate')}
										</button>
									)}
									{canSuspend(donor) && (
										<button
											type="button"
											disabled={busy === donor.id}
											onClick={() => openSuspendModal(donor)}
											className="min-h-9 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
										>
											{t('Suspend')}
										</button>
									)}
								</div>
							</article>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{query
							? t('No other donors match your search.')
							: otherDonorFilter === 'all'
								? t('No other donors to show.')
								: otherDonorFilter === 'VERIFIED'
									? t('No verified donors to show.')
									: t('No rejected donors to show.')}
					</div>
				)}
			</section>
			{suspendingDonor && (
				<Modal
					title={t('Suspend {name}?', {
						name: `${suspendingDonor.firstName} ${suspendingDonor.lastName}`,
					})}
					description={t(
						'The donor is signed out everywhere and can no longer sign in. Their scheduled donations are cancelled. Only a hospital administrator can lift the suspension.',
					)}
					onClose={() => setSuspendingDonor(null)}
					closeDisabled={busy === suspendingDonor.id}
				>
					{suspendError && (
						<div className="mt-4">
							<ErrorState message={suspendError} />
						</div>
					)}
					<div className="mt-5 flex justify-end gap-2">
						<button
							type="button"
							disabled={busy === suspendingDonor.id}
							onClick={() => setSuspendingDonor(null)}
							className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
						>
							{t('Cancel')}
						</button>
						<button
							type="button"
							disabled={busy === suspendingDonor.id}
							onClick={confirmSuspend}
							className="min-h-10 rounded-xl bg-red-600 px-4 text-xs font-bold text-white disabled:opacity-60"
						>
							{busy === suspendingDonor.id ? t('Suspending...') : t('Suspend donor')}
						</button>
					</div>
				</Modal>
			)}
			{verifyingDonor && (
				<Modal
					title={t('Verify {name}', {
						name: `${verifyingDonor.firstName} ${verifyingDonor.lastName}`,
					})}
					description={t("Confirm or update the donor's blood group before verification.")}
					onClose={() => setVerifyingDonor(null)}
					closeDisabled={busy === verifyingDonor.id}
				>
					{error && (
						<div className="mt-4">
							<ErrorState message={error} />
						</div>
					)}
					<form
						onSubmit={verifyDonor}
						className="mt-5 space-y-5"
					>
						<label className="block text-xs font-bold text-slate-700">
							{t('Blood group')}
							<select
								value={selectedBloodGroup}
								onChange={(event) => {
									const group = bloodGroups.find(
										(candidate) => candidate === event.target.value,
									);
									setSelectedBloodGroup(group ?? '');
								}}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
							>
								<option value="">{t('Unknown')}</option>
								{bloodGroups.map((group) => (
									<option
										key={group}
										value={group}
									>
										{groupLabel(group)}
									</option>
								))}
							</select>
						</label>
						<div className="flex justify-end gap-2">
							<button
								type="button"
								disabled={busy === verifyingDonor.id}
								onClick={() => setVerifyingDonor(null)}
								className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
							>
								{t('Cancel')}
							</button>
							<button
								disabled={busy === verifyingDonor.id}
								className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-60"
							>
								{busy === verifyingDonor.id
									? t('Verifying...')
									: t('Save and verify')}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
}
