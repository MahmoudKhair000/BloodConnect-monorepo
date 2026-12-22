'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
	createStaff as createStaffMember,
	listHospitalStaff,
	updateStaffRole,
	updateStaffStatus,
} from '@/lib/staff/api';
import type { StaffMember, StaffRole } from '@/lib/bloodconnect';
import { useI18n } from '@/components/shared/LanguageProvider';
import { useAuth } from '@/components/shared/AuthProvider';
import {
	EmptyState,
	ErrorState,
	LoadingState,
} from '@/components/shared/ApiState';

export default function StaffPage() {
	const { user } = useAuth();
	const { t, message, enumLabel } = useI18n();
	const [staff, setStaff] = useState<StaffMember[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [busy, setBusy] = useState('');
	const [showForm, setShowForm] = useState(false);
	const [saved, setSaved] = useState('');

	async function load() {
		if (!user?.hospitalId) return;
		setLoading(true);
		setError('');
		try {
			setStaff(await listHospitalStaff(user.hospitalId));
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not load staff.',
			);
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		if (!user?.hospitalId) return;
		listHospitalStaff(user.hospitalId)
			.then(setStaff)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error ? caught.message : 'Could not load staff.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.hospitalId]);

	async function createStaff(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user?.hospitalId) return;
		const form = new FormData(event.currentTarget);
		setBusy('create');
		setError('');
		setSaved('');
		try {
			await createStaffMember({
				firstName: String(form.get('firstName') ?? ''),
				lastName: String(form.get('lastName') ?? ''),
				email: String(form.get('email') ?? ''),
				password: String(form.get('password') ?? ''),
				hospitalId: user.hospitalId,
				role: String(form.get('role') ?? 'COORDINATOR'),
			});
			setShowForm(false);
			setSaved('Staff member created.');
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not create staff.',
			);
		} finally {
			setBusy('');
		}
	}

	async function changeStatus(
		member: StaffMember,
		action: 'suspend' | 'activate' | 'inactivate',
	) {
		setBusy(member.id);
		setError('');
		try {
			await updateStaffStatus(member.id, action);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not update staff status.',
			);
		} finally {
			setBusy('');
		}
	}

	async function changeRole(member: StaffMember, role: StaffRole) {
		setBusy(member.id);
		setError('');
		try {
			await updateStaffRole(member.id, role);
			await load();
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: 'Could not update staff role.',
			);
		} finally {
			setBusy('');
		}
	}

	return (
		<div className="space-y-5">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-extrabold tracking-tight">
						{t('Hospital staff')}
					</h2>
					<p className="mt-1 text-sm text-slate-500">
						{t('Staff records associated with your hospital')}
					</p>
				</div>
				{user?.role === 'HOSPITAL_ADMIN' && (
					<button
						type="button"
						onClick={() => setShowForm((open) => !open)}
						className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white"
					>
						{t('Add staff')}
					</button>
				)}
			</div>
			{loading && <LoadingState label={t('Loading staff...')} />}
			{error && <ErrorState message={error} />}
			{saved && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
				>
					{message(saved)}
				</div>
			)}
			{showForm && (
				<form
					onSubmit={createStaff}
					className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
				>
					<label className="text-xs font-bold text-slate-700">
						{t('First name')}
						<input
							name="firstName"
							required
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
						/>
					</label>
					<label className="text-xs font-bold text-slate-700">
						{t('Last name')}
						<input
							name="lastName"
							required
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
						/>
					</label>
					<label className="text-xs font-bold text-slate-700">
						{t('Email')}
						<input
							name="email"
							type="email"
							dir="ltr"
							required
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
						/>
					</label>
					<label className="text-xs font-bold text-slate-700">
						{t('Password')}
						<input
							name="password"
							type="password"
							required
							minLength={8}
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
						/>
					</label>
					<label className="text-xs font-bold text-slate-700 sm:col-span-2">
						{t('Role')}
						<select
							name="role"
							defaultValue="COORDINATOR"
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
						>
							<option value="COORDINATOR">{t('Coordinator')}</option>
							<option value="MEDICAL_VERIFIER">
								{t('Medical verifier')}
							</option>
						</select>
					</label>
					<button
						disabled={busy === 'create'}
						className="min-h-11 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white sm:col-span-2"
					>
						{busy === 'create' ? t('Adding...') : t('Add staff member')}
					</button>
				</form>
			)}
			{!loading && !error && !staff.length && (
				<EmptyState message={t('No staff records were returned for this hospital.')} />
			)}
			{!!staff.length && (
				<div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
					<table className="w-full min-w-[600px] text-start">
						<thead>
							<tr className="border-b border-slate-100 bg-[#f8f9ff]">
								{[
									t('Name'),
									t('Email'),
									t('Role'),
									t('Status'),
									t('Actions'),
								].map((item) => (
									<th
										key={item}
										className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500"
									>
										{item}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{staff.map((member) => (
								<tr
									key={member.id}
									className="border-b border-slate-100 last:border-0"
								>
									<td className="px-5 py-4 text-xs font-bold">
										{member.firstName} {member.lastName}
									</td>
									<td dir="ltr" className="px-5 py-4 text-start text-xs text-slate-600">
										{member.email}
									</td>
									<td className="px-5 py-4 text-xs">
										{member.role ? enumLabel(member.role) : t('Unknown')}
									</td>
									<td className="px-5 py-4 text-xs text-slate-600">
										{enumLabel(member.status)}
									</td>
									<td className="px-5 py-4">
										{member.id === user?.id ? (
											// The API refuses changes to your own role or status (prevents lock-outs).
											<span className="text-[10px] font-semibold text-slate-500">
												{t('You')}
											</span>
										) : (
										<div className="flex flex-wrap gap-2">
											{user?.role === 'HOSPITAL_ADMIN'
												&& member.status !== 'ACTIVE' && (
													<button
														disabled={busy === member.id}
														onClick={() => changeStatus(member, 'activate')}
														className="rounded-lg border border-slate-300 px-2 py-1.5 text-[10px] font-bold"
													>
														{t('Activate')}
													</button>
												)}
											{user?.role === 'HOSPITAL_ADMIN'
												&& member.status === 'ACTIVE' && (
													<button
														disabled={busy === member.id}
														onClick={() => changeStatus(member, 'suspend')}
														className="rounded-lg border border-red-200 px-2 py-1.5 text-[10px] font-bold text-red-700"
													>
														{t('Suspend')}
													</button>
												)}
											{user?.role === 'HOSPITAL_ADMIN' && (
												<select
													aria-label={t('Role for {name}', { name: member.firstName })}
													value={member.role}
													onChange={(event) =>
														changeRole(member, event.target.value as StaffRole)
													}
													className="rounded-lg border border-slate-300 px-2 py-1.5 text-[10px]"
												>
													<option value="COORDINATOR">{t('Coordinator')}</option>
													<option value="MEDICAL_VERIFIER">
														{t('Medical verifier')}
													</option>
													<option value="HOSPITAL_ADMIN">
														{t('Hospital admin')}
													</option>
												</select>
											)}
										</div>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
