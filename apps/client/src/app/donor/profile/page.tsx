'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
	deactivateOwnDonorAccount,
	getDonor,
	updateDonor,
} from '@/lib/donors/api';
import { Modal } from '@/components/ui/Modal';
import type { BloodGroup, Donor } from '@/lib/bloodconnect';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { formatBloodGroup, formatEnumLabel } from '@/lib/bloodconnect';

export default function ProfilePage() {
	const { user, logout } = useAuth();
	const router = useRouter();
	const [confirmingDeactivation, setConfirmingDeactivation] = useState(false);
	const [deactivating, setDeactivating] = useState(false);
	const [deactivationError, setDeactivationError] = useState('');
	const [donor, setDonor] = useState<Donor | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [saved, setSaved] = useState(false);
	const bloodGroupLocked = donor?.verificationStatus === 'VERIFIED';

	useEffect(() => {
		if (!user?.id) return;
		getDonor(user.id)
			.then(setDonor)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load donor profile.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.id]);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user?.id) return;
		const form = new FormData(event.currentTarget);
		setBusy(true);
		setSaved(false);
		setError('');
		try {
			const updated = await updateDonor(user.id, {
				firstName: String(form.get('firstName') ?? ''),
				lastName: String(form.get('lastName') ?? ''),
				contactPhone: String(form.get('contactPhone') ?? ''),
				// A verified blood group is locked; only staff can change it.
				...(bloodGroupLocked
					? {}
					: { bloodGroup: String(form.get('bloodGroup') ?? '') || null }),
			});
			setDonor(updated);
			setSaved(true);
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not update donor profile.',
			);
		} finally {
			setBusy(false);
		}
	}

	async function deactivate() {
		if (!user?.id) return;
		setDeactivating(true);
		setDeactivationError('');
		try {
			await deactivateOwnDonorAccount(user.id);
			// The account can no longer use the API: end the session.
			await logout();
			router.replace('/donor/login');
		} catch (caught) {
			setDeactivationError(
				caught instanceof Error
					? caught.message
					: 'Could not deactivate your account.',
			);
			setDeactivating(false);
		}
	}

	if (loading) return <LoadingState label="Loading donor profile..." />;
	return (
		<div className="max-w-3xl space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">Donor profile</h2>
				<p className="mt-1 text-sm text-slate-500">
					Account details from your donor record
				</p>
			</div>
			{error && <ErrorState message={error} />}
			{donor && (
				<form
					onSubmit={save}
					className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
				>
					{saved && (
						<div
							role="status"
							className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
						>
							Profile updated.
						</div>
					)}
					<div className="grid gap-5 sm:grid-cols-2">
						<label className="text-xs font-bold text-slate-700">
							First name
							<input
								name="firstName"
								required
								defaultValue={donor.firstName}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							/>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Last name
							<input
								name="lastName"
								required
								defaultValue={donor.lastName}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							/>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Email
							<input
								value={donor.email}
								readOnly
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
							/>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Phone
							<input
								name="contactPhone"
								required
								defaultValue={donor.contactPhone}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							/>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Blood group
							<select
								name="bloodGroup"
								defaultValue={donor.bloodGroup ?? ''}
								disabled={bloodGroupLocked}
								aria-describedby={
									bloodGroupLocked ? 'blood-group-locked-hint' : undefined
								}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500"
							>
								<option value="">Unknown</option>
								{[
									'A_POSITIVE',
									'A_NEGATIVE',
									'B_POSITIVE',
									'B_NEGATIVE',
									'AB_POSITIVE',
									'AB_NEGATIVE',
									'O_POSITIVE',
									'O_NEGATIVE',
								].map((group) => (
									<option
										key={group}
										value={group}
									>
										{formatBloodGroup(group as BloodGroup)}
									</option>
								))}
							</select>
							{bloodGroupLocked && (
								<span
									id="blood-group-locked-hint"
									className="mt-1.5 block text-[11px] font-medium text-slate-500"
								>
									Verified by hospital staff. Contact the hospital to change it.
								</span>
							)}
						</label>
						<div>
							<div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
								Account status
							</div>
							<div className="mt-2 text-sm font-semibold">
								{formatEnumLabel(donor.status)}
							</div>
							<div className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
								Verification
							</div>
							<div className="mt-1 text-sm font-semibold">
								{formatEnumLabel(donor.verificationStatus)}
							</div>
						</div>
					</div>
					<button
						disabled={busy}
						className="min-h-11 rounded-xl bg-[#a61b35] px-5 text-xs font-bold text-white disabled:opacity-60"
					>
						{busy ? 'Saving...' : 'Save profile'}
					</button>
				</form>
			)}
			{donor && (
				<section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
					<h3 className="text-sm font-bold">Deactivate account</h3>
					<p className="mt-1 text-xs leading-5 text-slate-500">
						Pause your donor account. Hospitals will stop matching you, and any
						scheduled donations will be cancelled. You can reactivate it any time
						by signing in again.
					</p>
					<button
						type="button"
						onClick={() => {
							setDeactivationError('');
							setConfirmingDeactivation(true);
						}}
						className="mt-4 min-h-11 rounded-xl border border-red-200 px-4 text-xs font-bold text-red-700 hover:bg-red-50"
					>
						Deactivate my account
					</button>
				</section>
			)}
			{confirmingDeactivation && (
				<Modal
					title="Deactivate your account?"
					description="You will be signed out. Your scheduled donations will be cancelled and are not restored when you reactivate."
					onClose={() => setConfirmingDeactivation(false)}
					closeDisabled={deactivating}
				>
					{deactivationError && (
						<div className="mt-4">
							<ErrorState message={deactivationError} />
						</div>
					)}
					<div className="mt-5 flex justify-end gap-2">
						<button
							type="button"
							disabled={deactivating}
							onClick={() => setConfirmingDeactivation(false)}
							className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
						>
							Keep my account
						</button>
						<button
							type="button"
							disabled={deactivating}
							onClick={deactivate}
							className="min-h-10 rounded-xl bg-red-700 px-4 text-xs font-bold text-white disabled:opacity-60"
						>
							{deactivating ? 'Deactivating...' : 'Deactivate'}
						</button>
					</div>
				</Modal>
			)}
		</div>
	);
}
