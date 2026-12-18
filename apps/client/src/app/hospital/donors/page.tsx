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
	const [notice, setNotice] = useState('');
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
		setNotice('');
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
			setNotice(
				`${donor.firstName} ${donor.lastName} was suspended${
					result.cancelledDonations
						? `, and ${result.cancelledDonations} scheduled donation${
								result.cancelledDonations === 1 ? ' was' : 's were'
							} cancelled`
						: ''
				}.`,
			);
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

	if (loading) return <LoadingState label="Loading donors..." />;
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
					Donor management
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					Review pending registrations and view all other donors
				</p>
			</div>
			{error && !verifyingDonor && <ErrorState message={error} />}
			{notice && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
				>
					{notice}
				</div>
			)}
			<div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
				<label className="text-xs font-bold text-slate-700">
					Search donors
					<input
						type="search"
						value={searchQuery}
						onChange={(event) => setSearchQuery(event.currentTarget.value)}
						placeholder="Name, email, phone, blood group or status"
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
				<label className="text-xs font-bold text-slate-700">
					Sort donors
					<select
						value={sortBy}
						onChange={(event) =>
							setSortBy(event.currentTarget.value as DonorSortOption)
						}
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
					>
						<option value="updated-newest">Last updated (newest)</option>
						<option value="updated-oldest">Last updated (oldest)</option>
						<option value="status-ascending">Status (A–Z)</option>
						<option value="status-descending">Status (Z–A)</option>
					</select>
				</label>
			</div>
			<section className="space-y-3">
				<div>
					<h3 className="text-base font-bold">Pending registrations</h3>
					<p className="text-xs text-slate-500">
						{pendingDonors.length} donor{pendingDonors.length === 1 ? '' : 's'}{' '}
						awaiting review
					</p>
				</div>
				{pendingDonors.length ? (
					<div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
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
											{formatBloodGroup(donor.bloodGroup)} · {donor.email}
											{donor.contactPhone ? ` · ${donor.contactPhone}` : ''}
										</p>
										<p className="mt-1 text-xs text-slate-500">
											Updated {new Date(donor.updatedAt).toLocaleString()}
										</p>
									</div>
									<span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold text-amber-700">
										{formatEnumLabel(donor.verificationStatus)}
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
											Verify
										</button>
										<button
											disabled={busy === donor.id}
											onClick={() => review(donor, 'REJECTED')}
											className="min-h-11 rounded-xl border border-red-200 px-4 text-xs font-bold text-red-700 disabled:opacity-60"
										>
											Reject
										</button>
									</div>
								) : (
									<p className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
										Only medical verifiers or hospital administrators can review
										donor registrations.
									</p>
								)}
							</article>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{query
							? 'No pending donors match your search.'
							: 'No donor registrations are waiting for review.'}
					</div>
				)}
			</section>
			<section className="space-y-3">
				<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
					<div>
						<h3 className="text-base font-bold">Other donors</h3>
						<p className="text-xs text-slate-500">
							{filteredOtherDonors.length} donor
							{filteredOtherDonors.length === 1 ? '' : 's'}
						</p>
					</div>
					<label className="text-xs font-bold text-slate-700">
						Filter by status
						<select
							value={otherDonorFilter}
							onChange={(event) =>
								setOtherDonorFilter(
									event.currentTarget.value as OtherDonorFilter,
								)
							}
							className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
						>
							<option value="all">All statuses</option>
							<option value="VERIFIED">Verified</option>
							<option value="REJECTED">Rejected</option>
						</select>
					</label>
				</div>
				{filteredOtherDonors.length ? (
					<div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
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
										{formatBloodGroup(donor.bloodGroup)} · {donor.email}
										{donor.contactPhone ? ` · ${donor.contactPhone}` : ''}
									</p>
									<p className="mt-1 text-xs text-slate-500">
										Updated {new Date(donor.updatedAt).toLocaleString()}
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
											Account {formatEnumLabel(donor.status).toLowerCase()}
										</span>
									)}
									<span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-700">
										{formatEnumLabel(donor.verificationStatus)}
									</span>
									{canReactivate(donor) && (
										<button
											type="button"
											disabled={busy === donor.id}
											onClick={() => reactivate(donor)}
											className="min-h-9 rounded-xl border border-emerald-200 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
										>
											{busy === donor.id ? 'Reactivating...' : 'Reactivate'}
										</button>
									)}
									{canSuspend(donor) && (
										<button
											type="button"
											disabled={busy === donor.id}
											onClick={() => openSuspendModal(donor)}
											className="min-h-9 rounded-xl border border-red-200 px-3 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
										>
											Suspend
										</button>
									)}
								</div>
							</article>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{query
							? 'No other donors match your search.'
							: otherDonorFilter === 'all'
								? 'No other donors to show.'
								: `No ${formatEnumLabel(otherDonorFilter).toLowerCase()} donors to show.`}
					</div>
				)}
			</section>
			{suspendingDonor && (
				<Modal
					title={`Suspend ${suspendingDonor.firstName} ${suspendingDonor.lastName}?`}
					description="The donor is signed out everywhere and can no longer sign in. Their scheduled donations are cancelled. Only a hospital administrator can lift the suspension."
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
							Cancel
						</button>
						<button
							type="button"
							disabled={busy === suspendingDonor.id}
							onClick={confirmSuspend}
							className="min-h-10 rounded-xl bg-red-600 px-4 text-xs font-bold text-white disabled:opacity-60"
						>
							{busy === suspendingDonor.id ? 'Suspending...' : 'Suspend donor'}
						</button>
					</div>
				</Modal>
			)}
			{verifyingDonor && (
				<Modal
					title={`Verify ${verifyingDonor.firstName} ${verifyingDonor.lastName}`}
					description="Confirm or update the donor's blood group before verification."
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
							Blood group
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
								<option value="">Unknown</option>
								{bloodGroups.map((group) => (
									<option
										key={group}
										value={group}
									>
										{formatBloodGroup(group)}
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
								Cancel
							</button>
							<button
								disabled={busy === verifyingDonor.id}
								className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-60"
							>
								{busy === verifyingDonor.id
									? 'Verifying...'
									: 'Save and verify'}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
}
