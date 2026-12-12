'use client';

import { useState, type FormEvent } from 'react';
import { createBloodRequest } from '@/lib/requests/api';
import type { BloodComponent, BloodGroup } from '@/lib/bloodconnect';
import { ErrorState } from '@/components/shared/ApiState';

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

export function RequestForm({
	hospitalId,
	onCreated,
	onCancel,
}: {
	hospitalId: string;
	onCreated: () => void;
	onCancel: () => void;
}) {
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError('');
		setBusy(true);
		const formData = new FormData(event.currentTarget);
		const deadline = String(formData.get('requiredBy') ?? '');

		try {
			await createBloodRequest({
				patientName: String(formData.get('patientName') ?? ''),
				bloodGroup: String(formData.get('bloodGroup') ?? ''),
				component: bloodComponents.find(
					(item) => item === String(formData.get('component') ?? ''),
				)!,
				units: Number(formData.get('units')),
				hospitalId,
				requiredBy: deadline ? new Date(deadline).toISOString() : null,
			});
			onCreated();
		} catch (caught) {
			setError(
				caught instanceof Error ? caught.message : 'Could not create request.',
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<form
			onSubmit={submit}
			className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
		>
			<div>
				<h3 className="text-base font-bold">Create blood request</h3>
				<p className="mt-1 text-xs text-slate-500">
					The API will create a request in the pending state.
				</p>
			</div>
			{error && <ErrorState message={error} />}
			<div className="grid gap-4 sm:grid-cols-2">
				<label className="text-xs font-bold text-slate-700 sm:col-span-2">
					Patient name
					<input
						name="patientName"
						required
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
				<label className="text-xs font-bold text-slate-700">
					Blood group
					<select
						name="bloodGroup"
						required
						defaultValue=""
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
					>
						<option
							value=""
							disabled
						>
							Select blood group
						</option>
						{bloodGroups.map((group) => (
							<option
								key={group}
								value={group}
							>
								{group.replace('_POSITIVE', '+').replace('_NEGATIVE', '-')}
							</option>
						))}
					</select>
				</label>
				<label className="text-xs font-bold text-slate-700">
					Component
					<select
						name="component"
						required
						defaultValue=""
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal"
					>
						<option value="" disabled>
							Select component
						</option>
						{bloodComponents.map((component) => (
							<option key={component} value={component}>
								{component
									.toLowerCase()
									.split('_')
									.map((word) => word[0].toUpperCase() + word.slice(1))
									.join(' ')}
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
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
				<label className="text-xs font-bold text-slate-700">
					Required by (optional)
					<input
						name="requiredBy"
						type="datetime-local"
						className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-normal"
					/>
				</label>
			</div>
			<div className="flex justify-end gap-2">
				<button
					type="button"
					onClick={onCancel}
					className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700"
				>
					Cancel
				</button>
				<button
					disabled={busy}
					className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
				>
					{busy ? 'Creating...' : 'Create request'}
				</button>
			</div>
		</form>
	);
}
