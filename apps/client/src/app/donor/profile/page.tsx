'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { getDonor, updateDonor } from '@/lib/donors/api';
import type { BloodGroup, Donor } from '@/lib/bloodconnect';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { formatBloodGroup, formatEnumLabel } from '@/lib/bloodconnect';

export default function ProfilePage() {
	const { user } = useAuth();
	const [donor, setDonor] = useState<Donor | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [saved, setSaved] = useState(false);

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
				bloodGroup: String(form.get('bloodGroup') ?? '') || null,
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
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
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
		</div>
	);
}
