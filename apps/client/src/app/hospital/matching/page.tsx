'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { useBloodRequests } from '@/components/shared/useBloodRequests';
import { Modal } from '@/components/ui/Modal';
import { createDonation } from '@/lib/donations/api';
import { listDonors } from '@/lib/donors/api';
import { getHospitalInventory } from '@/lib/hospitals/api';
import { useI18n } from '@/components/shared/LanguageProvider';
import {
	isBloodGroupCompatible,
	type BloodRequest,
	type Donor,
	type HospitalInventory,
} from '@/lib/bloodconnect';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function MatchingPage() {
	const { user } = useAuth();
	const { t, message, bloodGroup, enumLabel, ltr, donationWaitLabel } =
		useI18n();
	const { requests, loading, error } = useBloodRequests({
		hospitalId: user?.hospitalId,
		enabled: Boolean(user?.hospitalId),
	});
	const [inventoryResult, setInventoryResult] = useState<{
		hospitalId: string;
		inventory: HospitalInventory | null;
		loading: boolean;
		error: string;
	}>({
		hospitalId: '',
		inventory: null,
		loading: true,
		error: '',
	});
	const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(
		null,
	);
	const [matchingDonors, setMatchingDonors] = useState<Donor[]>([]);
	const [donorsLoading, setDonorsLoading] = useState(false);
	const [donorsError, setDonorsError] = useState('');
	const [selectedDonorId, setSelectedDonorId] = useState('');
	const [donationUnits, setDonationUnits] = useState('1');
	const [expiresAt, setExpiresAt] = useState('');
	const [donationError, setDonationError] = useState('');
	const [creatingDonation, setCreatingDonation] = useState(false);
	const [successMessage, setSuccessMessage] = useState('');

	useEffect(() => {
		if (!user?.hospitalId) return;

		let active = true;
		const hospitalId = user.hospitalId;

		getHospitalInventory(hospitalId)
			.then((nextInventory) => {
				if (active) {
					setInventoryResult({
						hospitalId,
						inventory: nextInventory,
						loading: false,
						error: '',
					});
				}
			})
			.catch((caught: unknown) => {
				if (active) {
					setInventoryResult({
						hospitalId,
						inventory: null,
						loading: false,
						error:
							caught instanceof Error
								? caught.message
								: 'Could not load hospital inventory.',
					});
				}
			});

		return () => {
			active = false;
		};
	}, [user?.hospitalId]);

	const selectedRequestId = selectedRequest?.id;
	const selectedRequestBloodGroup = selectedRequest?.bloodGroup;
	const selectedRequestComponent = selectedRequest?.component;

	useEffect(() => {
		if (
			!selectedRequestId
			|| !selectedRequestBloodGroup
			|| !selectedRequestComponent
		) {
			return;
		}

		let active = true;

		listDonors()
			.then((donors) => {
				if (active) {
					setMatchingDonors(
						donors.filter(
							(donor) =>
								donor.status === 'ACTIVE'
								&& donor.verificationStatus === 'VERIFIED'
								&& donor.bloodGroup !== null
								&& isBloodGroupCompatible(
									donor.bloodGroup,
									selectedRequestBloodGroup,
									selectedRequestComponent,
								),
						),
					);
				}
			})
			.catch((caught: unknown) => {
				if (active) {
					setDonorsError(
						caught instanceof Error
							? caught.message
							: 'Could not load matching donors.',
					);
				}
			})
			.finally(() => {
				if (active) setDonorsLoading(false);
			});

		return () => {
			active = false;
		};
	}, [
		selectedRequestId,
		selectedRequestBloodGroup,
		selectedRequestComponent,
	]);

	const inventoryMatchesHospital =
		Boolean(user?.hospitalId)
		&& inventoryResult.hospitalId === user?.hospitalId;
	const inventory = inventoryMatchesHospital ? inventoryResult.inventory : null;
	const inventoryLoading = Boolean(user?.hospitalId)
		&& (!inventoryMatchesHospital || inventoryResult.loading);
	const inventoryError = inventoryMatchesHospital ? inventoryResult.error : '';

	const matchingRequests = inventory
		? requests.filter((request) => {
				if (request.status !== 'PENDING') return false;

				const matchingUnits = inventory.stocks
					.filter(
						(stock) =>
							stock.component === request.component
							&& isBloodGroupCompatible(
								stock.bloodGroup,
								request.bloodGroup,
								request.component,
							),
					)
					.reduce((total, stock) => total + stock.availableUnits, 0);

				return matchingUnits < request.units;
			})
		: [];
	const selectedDonor = matchingDonors.find(
		(donor) => donor.id === selectedDonorId,
	);

	function openMatchingDonors(request: BloodRequest) {
		setSelectedDonorId('');
		setDonationUnits('1');
		setExpiresAt('');
		setDonationError('');
		setMatchingDonors([]);
		setDonorsLoading(true);
		setDonorsError('');
		setSuccessMessage('');
		setSelectedRequest(request);
	}

	async function scheduleDonation(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!selectedRequest || !selectedDonor) return;

		const units = Number(donationUnits);
		const expirationDate = new Date(expiresAt);
		if (
			!Number.isInteger(units)
			|| units < 1
			|| !expiresAt
			|| Number.isNaN(expirationDate.getTime())
		) {
			setDonationError(
				'Enter a positive whole number of units and choose an expiration date.',
			);
			return;
		}
		if (expirationDate <= new Date()) {
			setDonationError('Expiration date must be in the future.');
			return;
		}

		setCreatingDonation(true);
		setDonationError('');
		try {
			await createDonation({
				donorId: selectedDonor.id,
				requestId: selectedRequest.id,
				component: selectedRequest.component,
				units,
				expiresAt: expirationDate.toISOString(),
			});
			setSuccessMessage('Scheduled donation created and linked to the request.');
			setSelectedRequest(null);
		} catch (caught) {
			setDonationError(
				caught instanceof Error
					? caught.message
					: 'Could not create the scheduled donation.',
			);
		} finally {
			setCreatingDonation(false);
		}
	}

	if (loading || inventoryLoading) {
		return <LoadingState label={t('Loading requests and inventory...')} />;
	}

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					{t('Request candidates')}
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					{t('Pending requests with insufficient matching inventory')}
				</p>
			</div>
			{error && <ErrorState message={error} />}
			{inventoryError && <ErrorState message={inventoryError} />}
			{successMessage && (
				<p
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
				>
					{message(successMessage)}
				</p>
			)}
			<div className="space-y-3">
				{matchingRequests.map((request) => (
					<article
						key={request.id}
						className="rounded-2xl border border-slate-200 bg-white p-5"
					>
						<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
							<div>
								<h3 className="text-sm font-bold">{request.patientName}</h3>
								<p className="mt-1 text-xs text-slate-500">
									{bloodGroup(request.bloodGroup)} ·{' '}
									{enumLabel(request.component)} ·{' '}
									{request.units === 1
										? t('{count} unit', { count: request.units })
										: t('{count} units', { count: request.units })}{' '}
									· {enumLabel(request.status)}
								</p>
							</div>
							<button
								type="button"
								onClick={() => openMatchingDonors(request)}
								className="min-h-11 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white"
							>
								{t('Find matching donors')}
							</button>
						</div>
					</article>
				))}
				{!matchingRequests.length && !error && !inventoryError && (
					<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
						{t('No pending requests with insufficient matching inventory.')}
					</div>
				)}
			</div>
			<p className="text-xs leading-5 text-slate-500">
				{t(
					'Select a request to view active, verified donors with a matching blood group and schedule a donation linked to that request.',
				)}
			</p>
			{selectedRequest && (
				<Modal
					title={t('Matching donors for {name}', {
						name: selectedRequest.patientName,
					})}
					description={`${bloodGroup(selectedRequest.bloodGroup)} · ${enumLabel(selectedRequest.component)} · ${t('{count} requested units', { count: selectedRequest.units })}`}
					onClose={() => setSelectedRequest(null)}
					closeDisabled={creatingDonation}
					size="wide"
				>
					{donorsLoading && (
						<div className="mt-5">
							<LoadingState label={t('Loading matching donors...')} />
						</div>
					)}
					{donorsError && (
						<div className="mt-5">
							<ErrorState message={donorsError} />
						</div>
					)}
					{!donorsLoading && !donorsError && (
						<>
							{matchingDonors.length ? (
								<ul className="mt-5 grid gap-3 sm:grid-cols-2">
									{matchingDonors.map((donor) => (
										<li
											key={donor.id}
											className={`rounded-xl border p-4 ${
												selectedDonorId === donor.id
													? 'border-emerald-500 bg-emerald-50'
													: 'border-slate-200'
											}`}
										>
											<div className="flex items-start justify-between gap-3">
												<div className="min-w-0">
													<h3 className="truncate text-sm font-bold">
														{donor.firstName} {donor.lastName}
													</h3>
													<p dir="ltr" className="mt-1 break-all text-start text-xs text-slate-500">
														{donor.email}
													</p>
													{donor.contactPhone && (
														<p className="mt-1 text-xs text-slate-500">
															{ltr(donor.contactPhone)}
														</p>
													)}
													<p className="mt-1 text-xs text-slate-500">
														{bloodGroup(donor.bloodGroup)}
													</p>
													{donationWaitLabel(donor) && (
														<p className="mt-1 text-xs font-semibold text-amber-700">
															{donationWaitLabel(donor)}
														</p>
													)}
												</div>
												<StatusBadge
													label={enumLabel(donor.verificationStatus)}
													tone="success"
												/>
											</div>
											<button
												type="button"
												disabled={donationWaitLabel(donor) !== null}
												onClick={() => {
													setSelectedDonorId(donor.id);
													setDonationError('');
												}}
												className="mt-3 min-h-10 rounded-lg border border-emerald-700 px-3 text-xs font-bold text-emerald-800 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
											>
												{donationWaitLabel(donor)
													? t('Not eligible yet')
													: selectedDonorId === donor.id
														? t('Selected')
														: t('Select donor')}
											</button>
										</li>
									))}
								</ul>
							) : (
								<p className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
									{t("No active, verified donors match this request's blood group.")}
								</p>
							)}
						</>
					)}
					{selectedDonor && (
						<form
							onSubmit={scheduleDonation}
							className="mt-5 space-y-4 border-t border-slate-100 pt-5"
						>
							<h3 className="text-sm font-bold">
								{t('Schedule donation for {name}', {
									name: `${selectedDonor.firstName} ${selectedDonor.lastName}`,
								})}
							</h3>
							{donationError && <ErrorState message={donationError} />}
							<div className="grid gap-3 sm:grid-cols-2">
								<label className="text-xs font-bold text-slate-700">
									{t('Units')}
									<input
										type="number"
										min="1"
										step="1"
										required
										value={donationUnits}
										onChange={(event) =>
											setDonationUnits(event.currentTarget.value)
										}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
									/>
								</label>
								<label className="text-xs font-bold text-slate-700">
									{t('Expires at')}
									<input
										type="datetime-local"
										required
										value={expiresAt}
										onChange={(event) =>
											setExpiresAt(event.currentTarget.value)
										}
										className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
									/>
								</label>
							</div>
							<div className="flex justify-end">
								<button
									type="submit"
									disabled={creatingDonation}
									className="min-h-11 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white disabled:opacity-60"
								>
									{creatingDonation
										? t('Creating...')
										: t('Create scheduled donation')}
								</button>
							</div>
						</form>
					)}
				</Modal>
			)}
		</div>
	);
}
