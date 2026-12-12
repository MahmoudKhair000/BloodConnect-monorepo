'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { loginDonor, loginStaff, registerDonor } from '@/lib/auth/api';
import { useAuth, type AuthUser } from '@/components/shared/AuthProvider';
import type { BloodGroup, StaffRole } from '@/lib/bloodconnect';
import { ErrorState } from '@/components/shared/ApiState';

type Props = {
	portal: 'donor' | 'staffMember';
	mode: 'login' | 'register';
};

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

export function AuthForm({ portal, mode }: Props) {
	const router = useRouter();
	const { login } = useAuth();
	const [error, setError] = useState('');
	const [success, setSuccess] = useState('');
	const [busy, setBusy] = useState(false);
	const isDonor = portal === 'donor';
	const isRegister = mode === 'register';

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError('');
		setSuccess('');
		setBusy(true);
		const formData = new FormData(event.currentTarget);
		const firstName = String(formData.get('firstName') ?? '');
		const lastName = String(formData.get('lastName') ?? '');
		const email = String(formData.get('email') ?? '');
		const password = String(formData.get('password') ?? '');

		try {
			if (isRegister) {
				await registerDonor({
					firstName,
					lastName,
					email,
					password,
					contactPhone: String(formData.get('contactPhone') ?? ''),
					bloodGroup: String(formData.get('bloodGroup') ?? '') || null,
				});
				setSuccess('Account created. You can now sign in.');
				return;
			}

			const response = isDonor
				? await loginDonor({ email, password })
				: await loginStaff({ email, password });
			const userData = response.user;
			const token = response.token;
			if (!userData || typeof token !== 'string') {
				throw new Error('The server did not return a user session.');
			}

			const sessionUser: AuthUser = {
				id: String(userData.id ?? ''),
				email: String(userData.email ?? email),
				type: isDonor ? 'donor' : 'staffMember',
				firstName: String(userData.firstName ?? ''),
				lastName: String(userData.lastName ?? ''),
				...(isDonor
					? {
							bloodGroup:
								(userData.bloodGroup as BloodGroup | null | undefined) ?? null,
						}
					: {
							hospitalId: String(userData.hospitalId ?? ''),
							role: userData.role as StaffRole,
						}),
			};

			if (!sessionUser.id) {
				throw new Error('The server returned a user without an account ID.');
			}

			login(token, sessionUser);
			router.replace(isDonor ? '/donor' : '/hospital/dashboard');
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'The request failed.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="mx-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
			<div className="mb-7">
				<div className="text-[11px] font-bold uppercase tracking-wider text-[#a61b35]">
					{isDonor ? 'Donor account' : 'Hospital staff'}
				</div>
				<h1 className="mt-2 text-2xl font-extrabold tracking-tight">
					{isRegister ? 'Create your donor account' : 'Welcome back'}
				</h1>
				<p className="mt-2 text-sm text-slate-500">
					{isRegister
						? 'Enter your contact details to join BloodConnect.'
						: `Sign in to your ${isDonor ? 'donor' : 'staff'} portal.`}
				</p>
			</div>

			{error && (
				<div className="mb-5">
					<ErrorState message={error} />
				</div>
			)}
			{success && (
				<div
					role="status"
					className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
				>
					{success}{' '}
					<Link
						href="/donor/login"
						className="font-bold underline"
					>
						Sign in
					</Link>
				</div>
			)}

			<form
				className="space-y-4"
				onSubmit={submit}
			>
				{isRegister && (
					<div className="grid gap-4 sm:grid-cols-2">
						<label className="text-xs font-bold text-slate-700">
							First name
							<input
								name="firstName"
								required
								autoComplete="given-name"
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
							/>
						</label>
						<label className="text-xs font-bold text-slate-700">
							Last name
							<input
								name="lastName"
								required
								autoComplete="family-name"
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
							/>
						</label>
					</div>
				)}
				<label className="block text-xs font-bold text-slate-700">
					Email address
					<input
						name="email"
						type="email"
						required
						autoComplete="email"
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
					/>
				</label>
				{isRegister && (
					<label className="block text-xs font-bold text-slate-700">
						Phone number
						<input
							name="contactPhone"
							type="tel"
							required
							autoComplete="tel"
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
						/>
					</label>
				)}
				{isRegister && (
					<label className="block text-xs font-bold text-slate-700">
						Blood group (optional)
						<select
							name="bloodGroup"
							defaultValue=""
							className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
						>
							<option value="">I don&apos;t know</option>
							{bloodGroups.map((group) => (
								<option
									value={group}
									key={group}
								>
									{group.replace('_POSITIVE', '+').replace('_NEGATIVE', '-')}
								</option>
							))}
						</select>
					</label>
				)}
				<label className="block text-xs font-bold text-slate-700">
					Password
					<input
						name="password"
						type="password"
						required
						minLength={8}
						autoComplete={isRegister ? 'new-password' : 'current-password'}
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal outline-none focus:border-[#a61b35]"
					/>
				</label>
				{isRegister && (
					<p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
						<ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
						Your password is sent securely to the API and is never stored in
						this browser.
					</p>
				)}
				<button
					disabled={busy}
					className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#a61b35] px-5 text-sm font-bold text-white transition hover:bg-[#8f162c] disabled:cursor-wait disabled:opacity-60"
				>
					{busy ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
					{!busy && <ArrowRight className="h-4 w-4" />}
				</button>
			</form>

			<div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
				{isRegister
					? 'Already registered? '
					: isDonor
						? 'New to BloodConnect? '
						: 'Are you a donor? '}
				<Link
					href={
						isRegister
							? '/donor/login'
							: isDonor
								? '/donor/register'
								: '/donor/login'
					}
					className="font-bold text-[#a61b35]"
				>
					{isRegister
						? 'Sign in'
						: isDonor
							? 'Create an account'
							: 'Donor sign in'}
				</Link>
			</div>
		</div>
	);
}
