'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { getHospital } from '@/lib/hospitals/api';
import type { Hospital } from '@/lib/bloodconnect';
import { useAuth } from '@/components/shared/AuthProvider';
import { BloodRequestTable } from '@/components/shared/BloodRequestTable';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { RequestForm } from '@/components/shared/RequestForm';
import { useBloodRequests } from '@/components/shared/useBloodRequests';
import { MetricCard } from '@/components/ui/MetricCard';

export default function HospitalDashboard() {
	const { user } = useAuth();
	const [hospital, setHospital] = useState<Hospital | null>(null);
	const [hospitalError, setHospitalError] = useState('');
	const [showForm, setShowForm] = useState(false);
	const { requests, loading, error, reload } = useBloodRequests({
		hospitalId: user?.hospitalId,
		enabled: Boolean(user?.hospitalId),
	});

	useEffect(() => {
		if (!user?.hospitalId) return;
		getHospital(user.hospitalId)
			.then(setHospital)
			.catch((caught: unknown) => {
				setHospitalError(
					caught instanceof Error
						? caught.message
						: 'Could not load hospital details.',
				);
			});
	}, [user?.hospitalId]);

	if (loading)
		return <LoadingState label="Loading your hospital requests..." />;
	const pending = requests.filter(
		(request) => request.status === 'PENDING',
	).length;
	const fulfilled = requests.filter(
		(request) => request.status === 'FULFILLED',
	).length;
	const cancelled = requests.filter(
		(request) => request.status === 'CANCELLED',
	).length;

	return (
		<div className="space-y-6">
			{hospitalError && <ErrorState message={hospitalError} />}
			<section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
				<div>
					<div className="text-[11px] font-bold uppercase tracking-wider text-[#a61b35]">
						Hospital workspace
					</div>
					<h2 className="mt-1 text-xl font-extrabold tracking-tight">
						{hospital?.name ?? 'Blood requests'}
					</h2>
					<p className="mt-1 text-sm text-slate-500">
						{hospital
							? `${hospital.city} · ${hospital.contactPhone}`
							: 'Requests associated with your staff account'}
					</p>
				</div>
				<button
					type="button"
					onClick={() => setShowForm((open) => !open)}
					className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white"
				>
					<Plus className="h-4 w-4" />
					New request
				</button>
			</section>

			{showForm && user?.hospitalId && (
				<RequestForm
					hospitalId={user.hospitalId}
					onCancel={() => setShowForm(false)}
					onCreated={() => {
						setShowForm(false);
						reload();
					}}
				/>
			)}
			{error && <ErrorState message={error} />}

			{!error && (
				<section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<MetricCard
						label="All requests"
						value={String(requests.length)}
						detail="For this hospital"
						tone="neutral"
					/>
					<MetricCard
						label="Pending"
						value={String(pending)}
						detail="Open for eligible donors"
						tone="warning"
					/>
					<MetricCard
						label="Fulfilled"
						value={String(fulfilled)}
						detail="Verified donations complete"
						tone="success"
					/>
					<MetricCard
						label="Cancelled"
						value={String(cancelled)}
						detail="Closed without fulfillment"
						tone="neutral"
					/>
				</section>
			)}

			{!error && (
				<section className="space-y-3">
					<div>
						<h3 className="text-sm font-bold">Recent blood requests</h3>
						<p className="mt-1 text-xs text-slate-500">
							Live data from the requests API
						</p>
					</div>
					<BloodRequestTable
						requests={requests.slice(0, 5)}
						emptyMessage="No blood requests have been created for this hospital yet."
					/>
				</section>
			)}
		</div>
	);
}
