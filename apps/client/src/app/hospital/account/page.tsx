'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { getHospital, updateHospital } from '@/lib/hospitals/api';
import type { Hospital } from '@/lib/bloodconnect';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { useI18n } from '@/components/shared/LanguageProvider';

export default function AccountPage() {
	const { user } = useAuth();
	const { t } = useI18n();
	const isHospitalAdmin = user?.role === 'HOSPITAL_ADMIN';
	const [hospital, setHospital] = useState<Hospital | null>(null);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [saved, setSaved] = useState(false);

	useEffect(() => {
		if (!user?.hospitalId) return;
		getHospital(user.hospitalId)
			.then(setHospital)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load hospital profile.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.hospitalId]);

	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user?.hospitalId || !isHospitalAdmin) return;
		setError('');
		setSaved(false);
		setBusy(true);
		const formData = new FormData(event.currentTarget);
		try {
			await updateHospital(user.hospitalId, {
				name: String(formData.get('name') ?? ''),
				city: String(formData.get('city') ?? ''),
				contactPhone: String(formData.get('contactPhone') ?? ''),
			});
			setHospital({
				id: user.hospitalId,
				name: String(formData.get('name') ?? ''),
				city: String(formData.get('city') ?? ''),
				contactPhone: String(formData.get('contactPhone') ?? ''),
			});
			setSaved(true);
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not update hospital profile.',
			);
		} finally {
			setBusy(false);
		}
	}

	if (loading) return <LoadingState label={t('Loading hospital profile...')} />;
	return (
		<div className="max-w-3xl space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					{t('Hospital profile')}
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					{t('Organization details used when creating blood requests')}
				</p>
				{!isHospitalAdmin && (
					<p className="mt-1 text-xs text-slate-500">
						{t('Only hospital administrators can edit these details.')}
					</p>
				)}
			</div>
			{error && <ErrorState message={error} />}
			{saved && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
				>
					{t('Hospital details updated.')}
				</div>
			)}
			{hospital && (
				<form
					onSubmit={save}
					className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
				>
					<label className="block text-xs font-bold text-slate-700">
						{t('Hospital name')}
						<input
							name="name"
							required
							disabled={!isHospitalAdmin}
							defaultValue={hospital.name}
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
						/>
					</label>
					<label className="block text-xs font-bold text-slate-700">
						{t('City')}
						<input
							name="city"
							required
							disabled={!isHospitalAdmin}
							defaultValue={hospital.city}
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
						/>
					</label>
					<label className="block text-xs font-bold text-slate-700">
						{t('Contact phone')}
						<input
							dir="ltr"
							name="contactPhone"
							required
							disabled={!isHospitalAdmin}
							defaultValue={hospital.contactPhone}
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
						/>
					</label>
					<button
						disabled={busy || !isHospitalAdmin}
						className="min-h-11 rounded-xl bg-[#a61b35] px-5 text-xs font-bold text-white disabled:opacity-60"
					>
						{busy ? t('Saving...') : t('Save profile')}
					</button>
				</form>
			)}
		</div>
	);
}
