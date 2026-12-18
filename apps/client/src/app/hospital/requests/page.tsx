'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { RequestForm } from '@/components/shared/RequestForm';
import { useBloodRequests } from '@/components/shared/useBloodRequests';
import { Modal } from '@/components/ui/Modal';
import {
	createDonation as createDonationRecord,
	listDonations,
	updateDonation,
	updateDonationStatus,
} from '@/lib/donations/api';
import { listDonors } from '@/lib/donors/api';
import { getHospitalInventory } from '@/lib/hospitals/api';
import {
	updateBloodRequest,
	updateBloodRequestStatus,
} from '@/lib/requests/api';
import {
	formatBloodGroup,
	formatDonationWaitLabel,
	formatEnumLabel,
	isBloodGroupCompatible,
	type BloodComponent,
	type BloodGroup,
	type BloodRequest,
	type BloodRequestStatus,
	type Donation,
	type DonationStatus,
	type Donor,
	type HospitalInventory,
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

const bloodComponents: BloodComponent[] = [
	'WHOLE_BLOOD',
	'RED_CELLS',
	'PLATELETS',
	'PLASMA',
];

type RequestSortOption =
	| 'updated-newest'
	| 'updated-oldest'
	| 'required-soonest'
	| 'patient-name'
	| 'units-highest'
	| 'units-lowest';

const requestSortOptions: { value: RequestSortOption; label: string }[] = [
	{ value: 'updated-newest', label: 'Last updated (newest)' },
	{ value: 'updated-oldest', label: 'Last updated (oldest)' },
	{ value: 'required-soonest', label: 'Required by (soonest)' },
	{ value: 'patient-name', label: 'Patient name (A-Z)' },
	{ value: 'units-highest', label: 'Units (highest)' },
	{ value: 'units-lowest', label: 'Units (lowest)' },
];

function sortRequests(
	requests: BloodRequest[],
	sortBy: RequestSortOption,
): BloodRequest[] {
	return [...requests].sort((first, second) => {
		if (sortBy === 'required-soonest') {
			if (!first.requiredBy && !second.requiredBy) return 0;
			if (!first.requiredBy) return 1;
			if (!second.requiredBy) return -1;
			return (
				new Date(first.requiredBy).getTime()
				- new Date(second.requiredBy).getTime()
			);
		}
		if (sortBy === 'patient-name') {
			return first.patientName.localeCompare(second.patientName);
		}
		if (sortBy === 'units-highest') {
			return second.units - first.units;
		}
		if (sortBy === 'units-lowest') {
			return first.units - second.units;
		}
		const difference =
			new Date(first.updatedAt).getTime()
			- new Date(second.updatedAt).getTime();
		return sortBy === 'updated-newest' ? -difference : difference;
	});
}

export default function RequestsPage() {
	const { user } = useAuth();
	const { requests, loading, error, reload } = useBloodRequests({
		hospitalId: user?.hospitalId,
		enabled: Boolean(user?.hospitalId),
	});
	const [showCreateForm, setShowCreateForm] = useState(false);
	const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(
		null,
	);
	const [donations, setDonations] = useState<Donation[]>([]);
	const [donationsLoading, setDonationsLoading] = useState(false);
	const [donationsError, setDonationsError] = useState('');
	const [inventory, setInventory] = useState<HospitalInventory | null>(null);
	const [inventoryLoading, setInventoryLoading] = useState(false);
	const [inventoryError, setInventoryError] = useState('');
	const [actionError, setActionError] = useState('');
	const [busy, setBusy] = useState('');
	const [editingRequest, setEditingRequest] = useState(false);
	const [editingDonationId, setEditingDonationId] = useState('');
	const [showAddDonation, setShowAddDonation] = useState(false);
	const [donors, setDonors] = useState<Donor[]>([]);
	const [donorsLoading, setDonorsLoading] = useState(false);
	const [donorsError, setDonorsError] = useState('');
	type ClosedRequestFilter = 'all' | 'FULFILLED' | 'CANCELLED';
	const [closedRequestFilter, setClosedRequestFilter] =
		useState<ClosedRequestFilter>('all');
	const [pendingSortBy, setPendingSortBy] =
		useState<RequestSortOption>('updated-newest');
	const [closedSortBy, setClosedSortBy] =
		useState<RequestSortOption>('updated-newest');
	const donationLoadId = useRef(0);

	function openRequest(request: BloodRequest) {
		const loadId = ++donationLoadId.current;
		setSelectedRequest(request);
		setActionError('');
		setEditingRequest(false);
		setEditingDonationId('');
		setShowAddDonation(false);
		setDonations([]);
		setDonationsLoading(true);
		setDonationsError('');
		setInventory(null);
		setInventoryLoading(true);
		setInventoryError('');
		void listDonations()
			.then((items) => {
				if (loadId === donationLoadId.current) {
					setDonations(
						items.filter((donation) => donation.requestId === request.id),
					);
				}
			})
			.catch((caught: unknown) => {
				if (loadId === donationLoadId.current) {
					setDonationsError(
						caught instanceof Error
							? caught.message
							: 'Could not load donations for this request.',
					);
				}
			})
			.finally(() => {
				if (loadId === donationLoadId.current) setDonationsLoading(false);
			});
		void getHospitalInventory(request.hospitalId)
			.then((items) => {
				if (loadId === donationLoadId.current) setInventory(items);
			})
			.catch((caught: unknown) => {
				if (loadId === donationLoadId.current) {
					setInventoryError(
						caught instanceof Error
							? caught.message
							: 'Could not load hospital inventory.',
					);
				}
			})
			.finally(() => {
				if (loadId === donationLoadId.current) setInventoryLoading(false);
			});
	}

	function closeRequest() {
		donationLoadId.current += 1;
		setSelectedRequest(null);
	}

	const inventoryAvailableUnits = selectedRequest
		? (inventory?.stocks ?? [])
				.filter(
					(stock) =>
						isBloodGroupCompatible(
							stock.bloodGroup,
							selectedRequest.bloodGroup,
							selectedRequest.component,
						)
						&& stock.component === selectedRequest.component,
				)
				.reduce((total, stock) => total + stock.availableUnits, 0)
		: 0;
	const isFulfilled = selectedRequest?.status === 'FULFILLED';
	const coveredUnits = isFulfilled
		? selectedRequest.units
		: inventoryAvailableUnits;
	const progress = selectedRequest
		? isFulfilled
			? 100
			: Math.min(100, (coveredUnits / selectedRequest.units) * 100)
		: 0;
	const canFulfill =
		selectedRequest?.status === 'PENDING'
		&& !inventoryLoading
		&& !inventoryError
		&& inventoryAvailableUnits >= selectedRequest.units;
	const eligibleDonors = selectedRequest
		? donors.filter(
				(donor) =>
					donor.status === 'ACTIVE'
					&& donor.verificationStatus === 'VERIFIED'
					&& donor.bloodGroup !== null
					&& isBloodGroupCompatible(
						donor.bloodGroup,
						selectedRequest.bloodGroup,
						selectedRequest.component,
					),
			)
		: [];

	async function beginAddDonation() {
		setShowAddDonation(true);
		setDonorsError('');
		if (donors.length || donorsLoading) return;

		setDonorsLoading(true);
		try {
			setDonors(await listDonors());
		} catch (caught) {
			setDonorsError(
				caught instanceof Error ? caught.message : 'Could not load donors.',
			);
		} finally {
			setDonorsLoading(false);
		}
	}

	async function addDonation(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedRequest || selectedRequest.status !== 'PENDING') return;
		const form = new FormData(event.currentTarget);
		const donorId = String(form.get('donorId') ?? '');
		const component = bloodComponents.find(
			(item) => item === String(form.get('component') ?? ''),
		);
		const units = Number(form.get('units'));
		const expiresAt = String(form.get('expiresAt') ?? '');
		if (
			!donorId
			|| !component
			|| !expiresAt
			|| !Number.isInteger(units)
			|| units < 1
		) {
			setActionError(
				'Select a donor and component, enter a positive whole number of units, and choose an expiration date.',
			);
			return;
		}
		const expirationDate = new Date(expiresAt);
		if (
			Number.isNaN(expirationDate.getTime())
			|| expirationDate <= new Date()
		) {
			setActionError('Expiration date must be in the future.');
			return;
		}
		setBusy('add-donation');
		setActionError('');
		try {
			const donation = await createDonationRecord({
				donorId,
				requestId: selectedRequest.id,
				component,
				units,
				expiresAt: expirationDate.toISOString(),
			});
			setDonations((current) => [donation, ...current]);
			setShowAddDonation(false);
		} catch (caught) {
			setActionError(
				caught instanceof Error ? caught.message : 'Could not add donation.',
			);
		} finally {
			setBusy('');
		}
	}

	async function changeRequestStatus(status: BloodRequestStatus) {
		if (!selectedRequest) return;
		setBusy('request');
		setActionError('');
		try {
			const updated = await updateBloodRequestStatus(
				selectedRequest.id,
				status,
			);
			setSelectedRequest(updated);
			reload();
			if (status === 'FULFILLED') {
				try {
					setInventory(await getHospitalInventory(selectedRequest.hospitalId));
					setInventoryError('');
				} catch (caught) {
					setInventoryError(
						`Request fulfilled, but inventory could not be refreshed: ${
							caught instanceof Error
								? caught.message
								: 'unknown inventory refresh error'
						}`,
					);
				}
			}
		} catch (caught) {
			setActionError(
				caught instanceof Error ? caught.message : 'Could not update request.',
			);
		} finally {
			setBusy('');
		}
	}

	async function saveRequest(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedRequest) return;
		const form = new FormData(event.currentTarget);
		const deadline = String(form.get('requiredBy') ?? '');
		const component = bloodComponents.find(
			(item) => item === String(form.get('component') ?? ''),
		);
		if (!component) {
			setActionError('Select a blood component.');
			return;
		}
		setBusy('request');
		setActionError('');
		try {
			const updated = await updateBloodRequest(selectedRequest.id, {
				patientName: String(form.get('patientName') ?? ''),
				bloodGroup: String(form.get('bloodGroup') ?? ''),
				component,
				units: Number(form.get('units')),
				requiredBy: deadline ? new Date(deadline).toISOString() : null,
			});
			setSelectedRequest(updated);
			setEditingRequest(false);
			reload();
		} catch (caught) {
			setActionError(
				caught instanceof Error ? caught.message : 'Could not edit request.',
			);
		} finally {
			setBusy('');
		}
	}

	async function saveDonation(
		event: FormEvent<HTMLFormElement>,
		donation: Donation,
	) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const expiresAt = String(form.get('expiresAt') ?? '');
		setBusy(donation.id);
		setActionError('');
		try {
			const updated = await updateDonation(donation.id, {
				component: String(form.get('component') ?? donation.component),
				units: Number(form.get('units')),
				expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
			});
			setDonations((current) =>
				current.map((item) => (item.id === updated.id ? updated : item)),
			);
			setEditingDonationId('');
		} catch (caught) {
			setActionError(
				caught instanceof Error ? caught.message : 'Could not edit donation.',
			);
		} finally {
			setBusy('');
		}
	}

	async function changeDonationStatus(
		donation: Donation,
		status: DonationStatus,
	) {
		setBusy(donation.id);
		setActionError('');
		try {
			const updated = await updateDonationStatus(donation.id, status);
			setDonations((current) =>
				current.map((item) => (item.id === updated.id ? updated : item)),
			);
			if (status === 'VERIFIED' && selectedRequest) {
				try {
					setInventory(await getHospitalInventory(selectedRequest.hospitalId));
					setInventoryError('');
				} catch (caught) {
					setInventoryError(
						`Donation verified, but inventory could not be refreshed: ${
							caught instanceof Error
								? caught.message
								: 'unknown inventory refresh error'
						}`,
					);
				}
			}
		} catch (caught) {
			setActionError(
				caught instanceof Error
					? caught.message
					: 'Could not update donation status.',
			);
		} finally {
			setBusy('');
		}
	}

	if (loading) return <LoadingState label="Loading blood requests..." />;
	const pendingRequests = requests.filter(
		(request) => request.status === 'PENDING',
	);
	const closedRequests = requests.filter(
		(request) =>
			request.status === 'FULFILLED' || request.status === 'CANCELLED',
	);
	const filteredClosedRequests = closedRequests.filter(
		(request) =>
			closedRequestFilter === 'all'
			|| request.status === closedRequestFilter,
	);
	const sortedPendingRequests = sortRequests(
		pendingRequests,
		pendingSortBy,
	);
	const sortedClosedRequests = sortRequests(
		filteredClosedRequests,
		closedSortBy,
	);
	return (
		<div className="space-y-5">
			<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
				<div>
					<h2 className="text-xl font-extrabold tracking-tight">
						Blood requests
					</h2>
					<p className="mt-1 text-sm text-slate-500">
						Requests recorded for your hospital
					</p>
					<p className="mt-2 text-xs text-slate-500">
						Requests stay pending while donations are collected and verified.
						Fulfillment requires available matching inventory; verified
						donations are added to stock.
					</p>
				</div>
				<button
					type="button"
					disabled={!user?.hospitalId}
					onClick={() => setShowCreateForm(true)}
					className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
				>
					<Plus className="h-4 w-4" />
					New request
				</button>
			</div>
			{error && <ErrorState message={error} />}
			{showCreateForm && user?.hospitalId && (
				<Modal
					title="New blood request"
					description="Enter the patient’s blood group, component, and required units."
					onClose={() => setShowCreateForm(false)}
				>
					<div className="mt-5">
						<RequestForm
							hospitalId={user.hospitalId}
							onCancel={() => setShowCreateForm(false)}
							onCreated={() => {
								setShowCreateForm(false);
								reload();
							}}
						/>
					</div>
				</Modal>
			)}
			<section className="space-y-3">
				<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
					<div>
						<h3 className="text-base font-bold">Pending requests</h3>
						<p className="text-xs text-slate-500">
							{pendingRequests.length} request
							{pendingRequests.length === 1 ? '' : 's'} awaiting fulfillment
						</p>
					</div>
					<label className="text-xs font-bold text-slate-700">
						Sort pending requests
						<select
							value={pendingSortBy}
							onChange={(event) =>
								setPendingSortBy(
									event.currentTarget.value as RequestSortOption,
								)
							}
							className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
						>
							{requestSortOptions.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</label>
				</div>
				{pendingRequests.length ? (
					<div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
						<table className="w-full min-w-[760px] text-left">
							<thead>
								<tr className="border-b border-slate-100 bg-[#f8f9ff]">
									{[
										'Patient',
										'Blood group',
										'Component',
										'Units',
										'Required by',
										'Status',
										'Actions',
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
								{sortedPendingRequests.map((request) => (
									<tr
										key={request.id}
										className="border-b border-slate-100 last:border-0"
									>
										<td className="px-5 py-4 text-xs font-bold">
											{request.patientName}
										</td>
										<td className="px-5 py-4 text-xs">
											{formatBloodGroup(request.bloodGroup)}
										</td>
										<td className="px-5 py-4 text-xs">
											{formatEnumLabel(request.component)}
										</td>
										<td className="px-5 py-4 text-xs">{request.units}</td>
										<td className="px-5 py-4 text-xs">
											{request.requiredBy
												? new Date(request.requiredBy).toLocaleString()
												: 'No deadline'}
										</td>
										<td className="px-5 py-4 text-xs font-semibold">
											{formatEnumLabel(request.status)}
										</td>
										<td className="px-5 py-4">
											<button
												type="button"
												onClick={() => openRequest(request)}
												className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold"
											>
												Manage
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						No pending requests to show.
					</div>
				)}
			</section>
			<section className="space-y-3">
				<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
					<div>
						<h3 className="text-base font-bold">Fulfilled and cancelled requests</h3>
						<p className="text-xs text-slate-500">
							{filteredClosedRequests.length} request
							{filteredClosedRequests.length === 1 ? '' : 's'}
						</p>
					</div>
					<div className="flex flex-col gap-2 sm:flex-row">
						<label className="text-xs font-bold text-slate-700">
							Filter by status
							<select
								value={closedRequestFilter}
								onChange={(event) =>
									setClosedRequestFilter(
										event.currentTarget.value as ClosedRequestFilter,
									)
								}
								className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
							>
								<option value="all">All closed statuses</option>
								<option value="FULFILLED">Fulfilled</option>
								<option value="CANCELLED">Cancelled</option>
							</select>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Sort closed requests
							<select
								value={closedSortBy}
								onChange={(event) =>
									setClosedSortBy(
										event.currentTarget.value as RequestSortOption,
									)
								}
								className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-auto"
							>
								{requestSortOptions.map((option) => (
									<option key={option.value} value={option.value}>
										{option.label}
									</option>
								))}
							</select>
						</label>
					</div>
				</div>
				{sortedClosedRequests.length ? (
					<div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
						<table className="w-full min-w-[760px] text-left">
							<thead>
								<tr className="border-b border-slate-100 bg-[#f8f9ff]">
									{[
										'Patient',
										'Blood group',
										'Component',
										'Units',
										'Required by',
										'Status',
										'Actions',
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
								{sortedClosedRequests.map((request) => (
									<tr
										key={request.id}
										className="border-b border-slate-100 last:border-0"
									>
										<td className="px-5 py-4 text-xs font-bold">
											{request.patientName}
										</td>
										<td className="px-5 py-4 text-xs">
											{formatBloodGroup(request.bloodGroup)}
										</td>
										<td className="px-5 py-4 text-xs">
											{formatEnumLabel(request.component)}
										</td>
										<td className="px-5 py-4 text-xs">{request.units}</td>
										<td className="px-5 py-4 text-xs">
											{request.requiredBy
												? new Date(request.requiredBy).toLocaleString()
												: 'No deadline'}
										</td>
										<td className="px-5 py-4 text-xs font-semibold">
											{formatEnumLabel(request.status)}
										</td>
										<td className="px-5 py-4">
											<button
												type="button"
												onClick={() => openRequest(request)}
												className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold"
											>
												View
											</button>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{closedRequestFilter === 'all'
							? 'No fulfilled or cancelled requests to show.'
							: `No ${formatEnumLabel(closedRequestFilter).toLowerCase()} requests to show.`}
					</div>
				)}
			</section>

			{selectedRequest && (
				<Modal
					title={`Manage request · ${selectedRequest.patientName}`}
					description={`${formatBloodGroup(selectedRequest.bloodGroup)} · ${formatEnumLabel(selectedRequest.component)} · ${selectedRequest.units} requested units`}
					size="wide"
					closeOnBackdrop={false}
					closeDisabled={Boolean(busy)}
					onClose={closeRequest}
				>
					<div className="mt-6 space-y-6">
						{actionError && <ErrorState message={actionError} />}
						<section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
							<div className="flex flex-wrap items-end justify-between gap-2">
								<div>
									<h3 className="text-sm font-bold">
										{isFulfilled ? 'Request fulfilled' : 'Fulfillment coverage'}
									</h3>
									{isFulfilled ? (
										<p className="mt-1 text-xs text-slate-600">
											Fulfilled at{' '}
											{new Date(
												selectedRequest.fulfilledAt ?? selectedRequest.updatedAt,
											).toLocaleString()}
										</p>
									) : (
										<p className="mt-1 text-xs text-slate-600">
											{inventoryAvailableUnits} matching inventory units of{' '}
											{selectedRequest.units} required
										</p>
									)}
								</div>
								<span className="text-sm font-bold text-slate-800">
									{Math.round(progress)}% {isFulfilled ? 'fulfilled' : 'covered'}
								</span>
							</div>
							{!isFulfilled && inventoryLoading && (
								<p className="mt-2 text-xs text-slate-500">
									Loading matching inventory...
								</p>
							)}
							{!isFulfilled && inventoryError && (
								<div className="mt-3">
									<ErrorState message={inventoryError} />
								</div>
							)}
							{!isFulfilled && !inventoryLoading && !inventoryError && (
								<p className="mt-2 text-xs text-slate-500">
									{inventoryAvailableUnits} available{' '}
									{formatEnumLabel(selectedRequest.component)} units in matching
									stock. Verified donations are included in inventory, and the
									requested units will be deducted when fulfilled.
								</p>
							)}
							<div
								role="progressbar"
								aria-label={
									isFulfilled ? 'Request fulfillment' : 'Fulfillment coverage'
								}
								aria-valuemin={0}
								aria-valuemax={selectedRequest.units}
								aria-valuenow={Math.min(coveredUnits, selectedRequest.units)}
								className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200"
							>
								<div
									className="h-full rounded-full bg-emerald-500 transition-[width]"
									style={{ width: `${progress}%` }}
								/>
							</div>
						</section>

						{selectedRequest.status === 'PENDING' && (
							<div className="flex flex-wrap gap-2">
								<button
									type="button"
									onClick={() => setEditingRequest((editing) => !editing)}
									className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold"
								>
									{editingRequest ? 'Stop editing request' : 'Edit request'}
								</button>
								<button
									type="button"
									disabled={!canFulfill || busy === 'request'}
									onClick={() => changeRequestStatus('FULFILLED')}
									title={
										canFulfill
											? undefined
											: 'Matching available inventory must cover the requested units'
									}
									className="min-h-10 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
								>
									{busy === 'request' ? 'Updating...' : 'Mark fulfilled'}
								</button>
								<button
									type="button"
									disabled={busy === 'request'}
									onClick={() => changeRequestStatus('CANCELLED')}
									className="min-h-10 rounded-xl border border-red-200 px-4 text-xs font-bold text-red-700 disabled:opacity-60"
								>
									Cancel request
								</button>
							</div>
						)}

						{editingRequest && selectedRequest.status === 'PENDING' && (
							<form
								onSubmit={saveRequest}
								className="grid gap-4 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2"
							>
								<label className="text-xs font-bold text-slate-700 sm:col-span-2">
									Patient name
									<input
										name="patientName"
										required
										defaultValue={selectedRequest.patientName}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
									/>
								</label>
								<label className="text-xs font-bold text-slate-700">
									Blood group
									<select
										name="bloodGroup"
										defaultValue={selectedRequest.bloodGroup}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
									>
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
								<label className="text-xs font-bold text-slate-700">
									Component
									<select
										name="component"
										required
										defaultValue={selectedRequest.component}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
									>
										{bloodComponents.map((component) => (
											<option key={component} value={component}>
												{formatEnumLabel(component)}
											</option>
										))}
									</select>
								</label>
								<label className="text-xs font-bold text-slate-700">
									Units
									<input
										name="units"
										type="number"
										min="1"
										step="1"
										required
										defaultValue={selectedRequest.units}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
									/>
								</label>
								<label className="text-xs font-bold text-slate-700 sm:col-span-2">
									Required by
									<input
										name="requiredBy"
										type="datetime-local"
										defaultValue={
											selectedRequest.requiredBy
												? new Date(selectedRequest.requiredBy)
														.toISOString()
														.slice(0, 16)
												: ''
										}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
									/>
								</label>
								<div className="flex justify-end sm:col-span-2">
									<button
										disabled={busy === 'request'}
										className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
									>
										{busy === 'request' ? 'Saving...' : 'Save request'}
									</button>
								</div>
							</form>
						)}

						<section>
							<div className="flex items-center justify-between gap-3">
								<div>
									<h3 className="text-sm font-bold">Linked donations</h3>
									<p className="mt-1 text-xs text-slate-500">
										Collect and verify donations here to update request
										progress.
									</p>
								</div>
								<span className="text-xs font-semibold text-slate-500">
									{donations.length} total
								</span>
							</div>
							{selectedRequest.status === 'PENDING' && (
								<button
									type="button"
									disabled={donorsLoading || donationsLoading}
									onClick={
										showAddDonation
											? () => setShowAddDonation(false)
											: beginAddDonation
									}
									className="mt-4 min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
								>
									{showAddDonation ? 'Close form' : 'Add donation'}
								</button>
							)}
							{showAddDonation && selectedRequest.status === 'PENDING' && (
								<form
									onSubmit={addDonation}
									className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_1.2fr_auto]"
								>
									{donorsError ? (
										<div className="sm:col-span-2">
											<ErrorState message={donorsError} />
										</div>
									) : donorsLoading ? (
										<div className="text-sm text-slate-500 sm:col-span-2">
											Loading eligible donors...
										</div>
									) : eligibleDonors.length ? (
										<>
											<label className="text-xs font-bold text-slate-700">
												Verified donor
												<select
													name="donorId"
													required
													defaultValue=""
													className="mt-2 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
												>
													<option
														value=""
														disabled
													>
														Select an eligible donor
													</option>
													{eligibleDonors.map((donor) => (
														<option
															key={donor.id}
															value={donor.id}
															disabled={formatDonationWaitLabel(donor) !== null}
														>
															{donor.firstName} {donor.lastName} ·{' '}
															{formatDonationWaitLabel(donor)
																?? donor.contactPhone}
														</option>
													))}
												</select>
												<span className="mt-1 block font-normal text-slate-500">
													Creates a scheduled donation linked to this
													request.
												</span>
											</label>
											<label className="text-xs font-bold text-slate-700">
												Component
												<input
													type="hidden"
													name="component"
													value={selectedRequest.component}
												/>
												<span className="mt-2 flex min-h-10 items-center rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm font-normal">
													{formatEnumLabel(selectedRequest.component)}
												</span>
											</label>
											<label className="text-xs font-bold text-slate-700">
												Units
												<input
													name="units"
													type="number"
													min="1"
													step="1"
													required
													defaultValue={1}
													className="mt-2 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
												/>
											</label>
											<label className="text-xs font-bold text-slate-700">
												Expires at
												<input
													name="expiresAt"
													type="datetime-local"
													required
													className="mt-2 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
												/>
											</label>
										</>
									) : (
										<p className="text-sm text-slate-500 sm:col-span-2">
											No active verified donors with a matching blood group are
											available.
										</p>
									)}
									{!donorsError
										&& !donorsLoading
										&& eligibleDonors.length > 0 && (
											<button
												disabled={busy === 'add-donation'}
												className="min-h-10 self-end rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-60"
											>
												{busy === 'add-donation'
													? 'Adding...'
													: 'Schedule donation'}
											</button>
										)}
								</form>
							)}
							{donationsError && (
								<div className="mt-3">
									<ErrorState message={donationsError} />
								</div>
							)}
							{donationsLoading ? (
								<div className="mt-4">
									<LoadingState label="Loading linked donations..." />
								</div>
							) : donations.length ? (
								<div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
									<table className="w-full min-w-[800px] text-left">
										<thead>
											<tr className="border-b border-slate-100 bg-[#f8f9ff]">
												{[
													'Donor',
													'Component',
													'Units',
													'Status',
													'Expires',
													'Actions',
												].map((label) => (
													<th
														key={label}
														className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500"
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
													<td className="px-3 py-3 text-xs font-semibold">
														{donation.donor
															? `${donation.donor.firstName} ${donation.donor.lastName}`
															: donation.donorId.slice(0, 8)}
													</td>
													<td className="px-3 py-3 text-xs">
														{formatEnumLabel(donation.component)}
													</td>
													<td className="px-3 py-3 text-xs">
														{donation.units}
													</td>
													<td className="px-3 py-3 text-xs font-semibold">
														{formatEnumLabel(donation.status)}
													</td>
													<td className="px-3 py-3 text-xs">
														{donation.expiresAt
															? new Date(
																	donation.expiresAt,
																).toLocaleDateString()
															: 'Not set'}
													</td>
													<td className="px-3 py-3">
														<div className="flex flex-wrap gap-1.5">
															{(donation.status === 'SCHEDULED'
																|| donation.status === 'COLLECTED') && (
																<button
																	type="button"
																	disabled={Boolean(busy)}
																	onClick={() =>
																		setEditingDonationId((current) =>
																			current === donation.id
																				? ''
																				: donation.id,
																		)
																	}
																	className="rounded-lg border border-slate-300 px-2 py-1.5 text-[10px] font-bold disabled:opacity-50"
																>
																	{editingDonationId === donation.id
																		? 'Close edit'
																		: 'Edit'}
																</button>
															)}
															{donation.status === 'SCHEDULED' && (
																<button
																	type="button"
																	disabled={Boolean(busy)}
																	onClick={() =>
																		changeDonationStatus(donation, 'COLLECTED')
																	}
																	className="rounded-lg border border-slate-300 px-2 py-1.5 text-[10px] font-bold disabled:opacity-50"
																>
																	Collect
																</button>
															)}
															{donation.status === 'COLLECTED'
																&& (user?.role === 'MEDICAL_VERIFIER'
																	|| user?.role === 'HOSPITAL_ADMIN') && (
																	<button
																		type="button"
																		disabled={Boolean(busy)}
																		onClick={() =>
																			changeDonationStatus(donation, 'VERIFIED')
																		}
																		className="rounded-lg bg-emerald-600 px-2 py-1.5 text-[10px] font-bold text-white disabled:opacity-50"
																	>
																		Verify
																	</button>
																)}
															{(donation.status === 'SCHEDULED'
																|| donation.status === 'COLLECTED')
																&& (user?.role === 'MEDICAL_VERIFIER'
																	|| user?.role === 'HOSPITAL_ADMIN') && (
																	<button
																		type="button"
																		disabled={Boolean(busy)}
																		onClick={() =>
																			changeDonationStatus(donation, 'REJECTED')
																		}
																		className="rounded-lg border border-red-200 px-2 py-1.5 text-[10px] font-bold text-red-700 disabled:opacity-50"
																	>
																		Reject
																	</button>
																)}
														</div>
														{editingDonationId === donation.id && (
															<form
																onSubmit={(event) =>
																	saveDonation(event, donation)
																}
																className="mt-3 grid min-w-[420px] gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-3"
															>
																<label className="text-[10px] font-bold text-slate-600">
																	Component
																	<select
																		name="component"
																		defaultValue={donation.component}
																		className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs"
																	>
																		{bloodComponents.map((component) => (
																			<option
																				key={component}
																				value={component}
																			>
																				{formatEnumLabel(component)}
																			</option>
																		))}
																	</select>
																</label>
																<label className="text-[10px] font-bold text-slate-600">
																	Units
																	<input
																		name="units"
																		type="number"
																		min="1"
																		step="1"
																		required
																		defaultValue={donation.units}
																		className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 px-2 text-xs"
																	/>
																</label>
																<label className="text-[10px] font-bold text-slate-600">
																	Expires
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
																		className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 px-2 text-xs"
																	/>
																</label>
																<button
																	disabled={Boolean(busy)}
																	className="min-h-9 rounded-lg bg-[#a61b35] px-3 text-[10px] font-bold text-white disabled:opacity-50 sm:col-span-3"
																>
																	{busy === donation.id
																		? 'Saving...'
																		: 'Save donation'}
																</button>
															</form>
														)}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							) : (
								<div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
									No donations are linked to this request yet.
								</div>
							)}
						</section>
					</div>
				</Modal>
			)}
		</div>
	);
}
