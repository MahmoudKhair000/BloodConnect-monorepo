'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { Modal } from '@/components/ui/Modal';
import {
	createDonation as createDonationRecord,
	listDonations,
	updateDonation,
	updateDonationStatus,
} from '@/lib/donations/api';
import { listDonors } from '@/lib/donors/api';
import { listBloodRequests } from '@/lib/requests/api';
import { useI18n } from '@/components/shared/LanguageProvider';
import type { MessageKey } from '@/i18n/translate';
import {
	formatBloodGroup,
	formatEnumLabel,
	isBloodGroupCompatible,
	type BloodRequest,
	type BloodComponent,
	type Donation,
	type DonationStatus,
	type Donor,
} from '@/lib/bloodconnect';

type DonationSortOption =
	| 'updated-newest'
	| 'updated-oldest'
	| 'expires-soonest'
	| 'expires-latest'
	| 'status-ascending'
	| 'status-descending';

type DonationGroupId =
	| 'scheduled'
	| 'collected'
	| 'verified-rejected'
	| 'expired';
type ClosedDonationFilter = 'all' | 'VERIFIED' | 'REJECTED';

const donationSortOptions: { value: DonationSortOption; label: MessageKey }[] = [
	{ value: 'updated-newest', label: 'Last updated (newest)' },
	{ value: 'updated-oldest', label: 'Last updated (oldest)' },
	{ value: 'expires-soonest', label: 'Expiration date (soonest)' },
	{ value: 'expires-latest', label: 'Expiration date (latest)' },
	{ value: 'status-ascending', label: 'Status (A–Z)' },
	{ value: 'status-descending', label: 'Status (Z–A)' },
];

function sortDonations(
	donations: Donation[],
	sortBy: DonationSortOption,
): Donation[] {
	return [...donations].sort((first, second) => {
		if (sortBy === 'updated-newest' || sortBy === 'updated-oldest') {
			const difference =
				new Date(first.updatedAt).getTime()
				- new Date(second.updatedAt).getTime();
			return sortBy === 'updated-newest' ? -difference : difference;
		}

		if (sortBy === 'expires-soonest' || sortBy === 'expires-latest') {
			if (!first.expiresAt || !second.expiresAt) {
				if (!first.expiresAt && !second.expiresAt) return 0;
				return first.expiresAt ? -1 : 1;
			}

			const difference =
				new Date(first.expiresAt).getTime()
				- new Date(second.expiresAt).getTime();
			return sortBy === 'expires-soonest' ? difference : -difference;
		}

		const difference = first.status.localeCompare(second.status);
		return sortBy === 'status-ascending' ? difference : -difference;
	});
}

export default function DonationsPage() {
	const { user } = useAuth();
	const { t, enumLabel, dateTime, ltr, bloodGroup, donationWaitLabel } =
		useI18n();
	const [donations, setDonations] = useState<Donation[]>([]);
	const [donors, setDonors] = useState<Donor[]>([]);
	const [requests, setRequests] = useState<BloodRequest[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState('');
	const [error, setError] = useState('');
	const [showForm, setShowForm] = useState(false);
	const [editingId, setEditingId] = useState('');
	const [selectedDonorId, setSelectedDonorId] = useState('');
	const [donorSearch, setDonorSearch] = useState('');
	const [searchQuery, setSearchQuery] = useState('');
	const [sectionSorts, setSectionSorts] = useState<
		Record<DonationGroupId, DonationSortOption>
	>({
		scheduled: 'updated-newest',
		collected: 'updated-newest',
		'verified-rejected': 'updated-newest',
		expired: 'updated-newest',
	});
	const [closedDonationFilter, setClosedDonationFilter] =
		useState<ClosedDonationFilter>('all');
	const components: BloodComponent[] = [
		'WHOLE_BLOOD',
		'RED_CELLS',
		'PLATELETS',
		'PLASMA',
	];
	const verifiedDonors = donors.filter(
		(donor) =>
			donor.status === 'ACTIVE'
			&& donor.verificationStatus === 'VERIFIED'
			&& donor.bloodGroup !== null,
	);
	const query = searchQuery.trim().toLowerCase();
	const matchingDonations = donations.filter((donation) =>
		[
			donation.donor?.firstName ?? '',
			donation.donor?.lastName ?? '',
			donation.donorId,
			formatBloodGroup(donation.bloodGroup),
			formatEnumLabel(donation.component),
			formatEnumLabel(donation.status),
			// Also match the labels as shown in the current language.
			enumLabel(donation.component),
			enumLabel(donation.status),
		].some((value) => value.toLowerCase().includes(query)),
	);
	const donationGroups = [
		{
			id: 'scheduled' as const,
			title: t('Scheduled donations'),
			noSearchMatches: t('No scheduled donations match your search.'),
			none: t('No scheduled donations for this hospital.'),
			donations: sortDonations(
				matchingDonations.filter(
					(donation) => donation.status === 'SCHEDULED',
				),
				sectionSorts.scheduled,
			),
		},
		{
			id: 'collected' as const,
			title: t('Collected donations'),
			noSearchMatches: t('No collected donations match your search.'),
			none: t('No collected donations for this hospital.'),
			donations: sortDonations(
				matchingDonations.filter(
					(donation) => donation.status === 'COLLECTED',
				),
				sectionSorts.collected,
			),
		},
		{
			id: 'verified-rejected' as const,
			title: t('Verified and rejected donations'),
			noSearchMatches: t('No verified and rejected donations match your search.'),
			none:
				closedDonationFilter === 'VERIFIED'
					? t('No verified donations for this hospital.')
					: closedDonationFilter === 'REJECTED'
						? t('No rejected donations for this hospital.')
						: t('No verified and rejected donations for this hospital.'),
			donations: sortDonations(
				matchingDonations.filter(
					(donation) =>
						(donation.status === 'VERIFIED'
							|| donation.status === 'REJECTED')
						&& (closedDonationFilter === 'all'
							|| donation.status === closedDonationFilter),
				),
				sectionSorts['verified-rejected'],
			),
		},
		{
			id: 'expired' as const,
			title: t('Expired and cancelled donations'),
			noSearchMatches: t('No expired and cancelled donations match your search.'),
			none: t('No expired and cancelled donations for this hospital.'),
			donations: sortDonations(
				matchingDonations.filter(
					(donation) =>
						donation.status === 'EXPIRED' || donation.status === 'CANCELLED',
				),
				sectionSorts.expired,
			),
		},
	];
	const filteredDonors = verifiedDonors.filter((donor) =>
		`${donor.firstName} ${donor.lastName}`
			.toLowerCase()
			.includes(donorSearch.trim().toLowerCase()),
	);
	const selectedDonor = donors.find((donor) => donor.id === selectedDonorId);
	const selectedDonorBloodGroup = selectedDonor?.bloodGroup;
	const eligibleRequests = requests.filter(
		(request) =>
			selectedDonorBloodGroup !== null
			&& selectedDonorBloodGroup !== undefined
			&& isBloodGroupCompatible(
				selectedDonorBloodGroup,
				request.bloodGroup,
				request.component,
			)
			&& request.status !== 'FULFILLED'
			&& request.status !== 'CANCELLED',
	);

	async function load() {
		setLoading(true);
		setError('');
		try {
			const [nextDonations, nextDonors, nextRequests] = await Promise.all([
				listDonations(),
				listDonors(),
				listBloodRequests(),
			]);
			setDonations(nextDonations);
			setDonors(nextDonors);
			setRequests(
				nextRequests.filter(
					(request) => request.hospitalId === user?.hospitalId,
				),
			);
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not load donations.',
			);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		if (!user?.hospitalId) return;
		Promise.all([listDonations(), listDonors(), listBloodRequests()])
			.then(([nextDonations, nextDonors, nextRequests]) => {
				setDonations(nextDonations);
				setDonors(nextDonors);
				setRequests(
					nextRequests.filter(
						(request) => request.hospitalId === user.hospitalId,
					),
				);
			})
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load donations.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.hospitalId]);

	async function createDonation(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const component = components.find(
			(item) => item === String(form.get('component') ?? ''),
		);
		const expiresAt = String(form.get('expiresAt') ?? '');
		const units = Number(form.get('units'));
		const requestId = String(form.get('requestId') ?? '') || null;
		if (
			!selectedDonorId
			|| !component
			|| !expiresAt
			|| !Number.isInteger(units)
			|| units < 1
		) {
			setError(
				'Select a verified donor and component, enter a positive whole number of units, and choose an expiration date.',
			);
			return;
		}
		const linkedRequest = requests.find((request) => request.id === requestId);
		if (linkedRequest && linkedRequest.component !== component) {
			setError(
				t('Select {component} for this linked request.', {
					component: enumLabel(linkedRequest.component),
				}),
			);
			return;
		}
		setBusy('create');
		setError('');
		try {
			await createDonationRecord({
				donorId: selectedDonorId,
				requestId,
				component,
				units,
				expiresAt: new Date(expiresAt).toISOString(),
			});
			setShowForm(false);
			setSelectedDonorId('');
			setDonorSearch('');
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not record donation.',
			);
		} finally {
			setBusy('');
		}
	}

	async function editDonation(
		event: FormEvent<HTMLFormElement>,
		donation: Donation,
	) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const expiresAt = String(form.get('expiresAt') ?? '');
		setBusy(donation.id);
		setError('');
		try {
			await updateDonation(donation.id, {
				component: String(form.get('component') ?? donation.component),
				units: Number(form.get('units')),
				expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
			});
			setEditingId('');
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not edit donation.',
			);
		} finally {
			setBusy('');
		}
	}

	async function advance(donation: Donation, status: DonationStatus) {
		setBusy(donation.id);
		setError('');
		try {
			await updateDonationStatus(donation.id, status);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not update donation.',
			);
		} finally {
			setBusy('');
		}
	}

	if (loading) return <LoadingState label={t('Loading donations...')} />;

	return (
		<div className="space-y-5">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-extrabold tracking-tight">
						{t('Donations')}
					</h2>
					<p className="mt-1 text-sm text-slate-500">
						{t('Schedule and process standalone or request-linked donations')}
					</p>
				</div>
				<button
					type="button"
					onClick={() => {
						setError('');
						setShowForm(true);
					}}
					className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white"
				>
					{t('Record donation')}
				</button>
			</div>
			{error && !showForm && <ErrorState message={error} />}
			<div className="rounded-2xl border border-slate-200 bg-white p-4">
				<label className="text-xs font-bold text-slate-700">
					{t('Search donations')}
					<input
						type="search"
						value={searchQuery}
						onChange={(event) => setSearchQuery(event.currentTarget.value)}
						placeholder={t('Donor, blood group, component or status')}
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
			</div>
			{showForm && (
				<Modal
					title={t('Record donation')}
					description={t(
						'Schedule a donation and optionally link it to an active blood request.',
					)}
					size="wide"
					closeDisabled={busy === 'create'}
					onClose={() => setShowForm(false)}
				>
					{error && (
						<div className="mt-4">
							<ErrorState message={error} />
						</div>
					)}
					<form
						onSubmit={createDonation}
						className="mt-5 grid gap-4 sm:grid-cols-2 sm:items-stretch"
					>
						<div className="flex min-h-0 flex-col sm:h-full">
							<label
								htmlFor="donorSearch"
								className="text-xs font-bold text-slate-700"
							>
								{t('Search verified donors by name')}
							</label>
							<input
								id="donorSearch"
								type="search"
								value={donorSearch}
								onChange={(event) => {
									setDonorSearch(event.currentTarget.value);
									setSelectedDonorId('');
								}}
								placeholder={t('Enter a donor name')}
								autoComplete="off"
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							/>
							<div className="mt-2 min-h-32 overflow-y-auto rounded-xl border border-slate-200 sm:min-h-0 sm:flex-1">
								{filteredDonors.length ? (
									filteredDonors.map((donor) => (
										<button
											key={donor.id}
											type="button"
											aria-pressed={selectedDonorId === donor.id}
											aria-label={`${t('Select {name}', { name: `${donor.firstName} ${donor.lastName}` })}, ${bloodGroup(donor.bloodGroup)}, ${donor.contactPhone}${donationWaitLabel(donor) ? `. ${donationWaitLabel(donor)}` : ''}`}
											disabled={donationWaitLabel(donor) !== null}
											onClick={() => {
												setSelectedDonorId(donor.id);
												setDonorSearch(`${donor.firstName} ${donor.lastName}`);
											}}
											className={`block w-full border-b border-slate-100 px-3 py-2 text-start last:border-b-0 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent ${
												selectedDonorId === donor.id ? 'bg-rose-50' : ''
											}`}
										>
											<span className="block text-sm font-semibold text-slate-800">
												{donor.firstName} {donor.lastName} ·{' '}
												{bloodGroup(donor.bloodGroup)}
											</span>
											<span className="mt-0.5 block text-xs font-normal text-slate-500">
												{ltr(donor.contactPhone)}
											</span>
											{donationWaitLabel(donor) && (
												<span className="mt-0.5 block text-xs font-semibold text-amber-700">
													{donationWaitLabel(donor)}
												</span>
											)}
										</button>
									))
								) : verifiedDonors.length ? (
									<p className="px-3 py-2 text-sm font-normal text-slate-500">
										{t('No donors match that name.')}
									</p>
								) : (
									<p className="px-3 py-2 text-sm font-normal text-slate-500">
										{t('No donors with a verified blood group are available.')}
									</p>
								)}
							</div>
						</div>
						<div className="space-y-4">
							<label className="text-xs font-bold text-slate-700">
								{t('Link to a blood request (optional)')}
								<select
									name="requestId"
									key={selectedDonorId}
									defaultValue=""
									disabled={!selectedDonor}
									className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
								>
									<option value="">
										{t('No linked request - general donation')}
									</option>
									{eligibleRequests.map((request) => (
										<option
											key={request.id}
											value={request.id}
										>
											{request.patientName} -{' '}
											{bloodGroup(request.bloodGroup)} ·{' '}
											{enumLabel(request.component)}
										</option>
									))}
								</select>
								<span className="mt-2 block font-normal text-slate-500">
									{t(
										'Leave this unlinked to record a scheduled donation that is not for a specific request. Request options are limited to active requests compatible with the selected donor for each component.',
									)}
								</span>
							</label>
							<label className="text-xs font-bold text-slate-700">
								{t('Component')}
								<select
									name="component"
									required
									defaultValue=""
									className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
								>
									<option
										value=""
										disabled
									>
										{t('Select a component')}
									</option>
									{components.map((component) => (
										<option
											key={component}
											value={component}
										>
											{enumLabel(component)}
										</option>
									))}
								</select>
							</label>
							<label className="text-xs font-bold text-slate-700">
								{t('Expires at')}
								<input
									name="expiresAt"
									type="datetime-local"
									required
									className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
								/>
							</label>
							<label className="text-xs font-bold text-slate-700">
								{t('Units')}
								<input
									name="units"
									type="number"
									min="1"
									step="1"
									required
									defaultValue={1}
									className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
								/>
							</label>
						</div>
						<div className="flex justify-end gap-2 sm:col-span-2">
							<button
								type="button"
								disabled={busy === 'create'}
								onClick={() => setShowForm(false)}
								className="min-h-11 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
							>
								{t('Cancel')}
							</button>
							<button
								disabled={busy === 'create'}
								className="min-h-11 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
							>
								{busy === 'create'
									? t('Recording...')
									: t('Record scheduled donation')}
							</button>
						</div>
					</form>
				</Modal>
			)}
			{donationGroups.map((group) => (
				<section
					key={group.id}
					className="space-y-3"
				>
					<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
						<div>
							<h3 className="text-base font-bold">{group.title}</h3>
							<p className="text-xs text-slate-500">
								{group.donations.length === 1
									? t('1 donation')
									: t('{count} donations', { count: group.donations.length })}
							</p>
						</div>
						<div className="flex flex-col gap-2 sm:flex-row">
							{group.id === 'verified-rejected' && (
								<label className="text-xs font-bold text-slate-700">
									{t('Filter by status')}
									<select
										value={closedDonationFilter}
										onChange={(event) =>
											setClosedDonationFilter(
												event.currentTarget.value as ClosedDonationFilter,
											)
										}
										className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
									>
										<option value="all">{t('All statuses')}</option>
										<option value="VERIFIED">{enumLabel('VERIFIED')}</option>
										<option value="REJECTED">{enumLabel('REJECTED')}</option>
									</select>
								</label>
							)}
							<label className="text-xs font-bold text-slate-700">
								{t('Sort donations')}
								<select
									value={sectionSorts[group.id]}
									onChange={(event) =>
										setSectionSorts((current) => ({
											...current,
											[group.id]: event.currentTarget
												.value as DonationSortOption,
										}))
									}
									className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
								>
									{donationSortOptions.map((option) => (
										<option key={option.value} value={option.value}>
											{t(option.label)}
										</option>
									))}
								</select>
							</label>
						</div>
					</div>
					{group.donations.length ? (
						<div className="max-h-[70vh] overflow-y-auto pe-1">
							<div
								className={
									group.id === 'expired'
										? 'grid gap-3'
										: 'grid gap-3 lg:grid-cols-2'
								}
							>
								{group.donations.map((donation) => (
									<article
										key={donation.id}
										className="rounded-2xl border border-slate-200 bg-white p-5"
									>
										<div className="flex items-start justify-between gap-3">
											<div>
												<h3 className="text-sm font-bold">
													{donation.donor
														? `${donation.donor.firstName} ${donation.donor.lastName}`
														: donation.donorId.slice(0, 8)}
												</h3>
												<p className="mt-1 text-xs text-slate-500">
													{bloodGroup(donation.bloodGroup)} ·{' '}
													{enumLabel(donation.component)} ·{' '}
													{t('{count} unit(s)', { count: donation.units })}
												</p>
											</div>
											<span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold">
												{enumLabel(donation.status)}
											</span>
										</div>
										<p className="mt-3 text-xs text-slate-500">
											{t('Expires: {date}', {
												date: donation.expiresAt
													? dateTime(donation.expiresAt)
													: t('Not set'),
											})}
										</p>
										<p className="mt-1 text-xs text-slate-500">
											{t('Updated {date}', { date: dateTime(donation.updatedAt) })}
										</p>
										{(donation.status === 'SCHEDULED'
											|| donation.status === 'COLLECTED') && (
											<div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
												<button
													disabled={busy === donation.id}
													onClick={() =>
														setEditingId((current) =>
															current === donation.id ? '' : donation.id,
														)
													}
													className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold"
												>
													{t('Edit')}
												</button>
												{donation.status === 'SCHEDULED' && (
													<button
														disabled={busy === donation.id}
														onClick={() => advance(donation, 'COLLECTED')}
														className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold"
													>
														{t('Collect')}
													</button>
												)}
												{donation.status === 'COLLECTED'
													&& (user?.role === 'MEDICAL_VERIFIER'
														|| user?.role === 'HOSPITAL_ADMIN') && (
														<button
															disabled={busy === donation.id}
															onClick={() => advance(donation, 'VERIFIED')}
															className="rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white"
														>
															{t('Verify')}
														</button>
													)}
												{(user?.role === 'MEDICAL_VERIFIER'
													|| user?.role === 'HOSPITAL_ADMIN') && (
													<button
														disabled={busy === donation.id}
														onClick={() => advance(donation, 'REJECTED')}
														className="rounded-lg border border-red-200 px-3 py-2 text-[11px] font-bold text-red-700"
													>
														{t('Reject')}
													</button>
												)}
											</div>
										)}
										{editingId === donation.id && (
											<form
												onSubmit={(event) => editDonation(event, donation)}
												className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3"
											>
												<label className="text-xs font-bold text-slate-700">
													{t('Component')}
													<select
														name="component"
														defaultValue={donation.component}
														className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-2 text-sm"
													>
														{components.map((component) => (
															<option
																key={component}
																value={component}
															>
																{enumLabel(component)}
															</option>
														))}
													</select>
												</label>
												<label className="text-xs font-bold text-slate-700">
													{t('Units')}
													<input
														name="units"
														type="number"
														min="1"
														step="1"
														required
														defaultValue={donation.units}
														className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
													/>
												</label>
												<label className="text-xs font-bold text-slate-700">
													{t('Expires at')}
													<input
														name="expiresAt"
														type="datetime-local"
														defaultValue={
															donation.expiresAt
																? new Date(donation.expiresAt)
																		.toISOString()
																		.slice(0, 16)
																: ''
														}
														className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-2 text-sm"
													/>
												</label>
												<div className="flex gap-2 sm:col-span-3">
													<button
														type="button"
														onClick={() => setEditingId('')}
														className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold"
													>
														{t('Cancel')}
													</button>
													<button
														disabled={busy === donation.id}
														className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white"
													>
														{t('Save changes')}
													</button>
												</div>
											</form>
										)}
									</article>
								))}
							</div>
						</div>
					) : (
						<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
							{query ? group.noSearchMatches : group.none}
						</div>
					)}
				</section>
			))}
		</div>
	);
}
