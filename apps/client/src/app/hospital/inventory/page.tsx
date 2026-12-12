'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/components/shared/AuthProvider';
import { ErrorState, LoadingState } from '@/components/shared/ApiState';
import { Modal } from '@/components/ui/Modal';
import {
	adjustHospitalInventory,
	getHospitalInventory,
} from '@/lib/hospitals/api';
import {
	formatBloodGroup,
	formatEnumLabel,
	type BloodComponent,
	type BloodGroup,
	type HospitalInventory,
	type InventoryOperation,
	type InventoryStock,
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
const components: BloodComponent[] = [
	'WHOLE_BLOOD',
	'RED_CELLS',
	'PLATELETS',
	'PLASMA',
];
const operations: InventoryOperation[] = [
	'ADD',
	'REMOVE',
	'RESERVE',
	'RELEASE',
];

export default function InventoryPage() {
	const { user } = useAuth();
	const [inventory, setInventory] = useState<HospitalInventory | null>(null);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [saved, setSaved] = useState('');
	const [selectedBloodGroup, setSelectedBloodGroup] = useState<BloodGroup | ''>(
		'',
	);
	const [selectedComponent, setSelectedComponent] = useState<
		BloodComponent | ''
	>('');
	const [selectedStock, setSelectedStock] = useState<InventoryStock | null>(
		null,
	);
	const [selectedOperation, setSelectedOperation] =
		useState<InventoryOperation>('ADD');

	useEffect(() => {
		if (!user?.hospitalId) return;
		getHospitalInventory(user.hospitalId)
			.then(setInventory)
			.catch((caught: unknown) =>
				setError(
					caught instanceof Error
						? caught.message
						: 'Could not load inventory.',
				),
			)
			.finally(() => setLoading(false));
	}, [user?.hospitalId]);

	async function adjust(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!user?.hospitalId || !selectedStock) return;
		const form = new FormData(event.currentTarget);
		setBusy(true);
		setError('');
		setSaved('');
		let adjustmentCompleted = false;
		try {
			await adjustHospitalInventory(user.hospitalId, {
				bloodGroup: selectedStock.bloodGroup,
				component: selectedStock.component,
				units: Number(form.get('units')),
				operation: selectedOperation,
			});
			adjustmentCompleted = true;
			const updated = await getHospitalInventory(user.hospitalId);
			setInventory(updated);
			setSaved('Inventory adjusted.');
			setSelectedStock(null);
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: 'Could not adjust inventory.';
			setError(
				adjustmentCompleted
					? `Inventory was adjusted, but the updated stock list could not be loaded: ${message}`
					: message,
			);
		} finally {
			setBusy(false);
		}
	}

	function openStockModal(stock: InventoryStock) {
		setError('');
		setSaved('');
		setSelectedStock(stock);
		setSelectedOperation('ADD');
	}

	if (loading) return <LoadingState label="Loading inventory..." />;

	const filteredStocks = (inventory?.stocks ?? []).filter(
		(stock) =>
			(!selectedBloodGroup || stock.bloodGroup === selectedBloodGroup)
			&& (!selectedComponent || stock.component === selectedComponent),
	);

	return (
		<div className="space-y-5">
			<div>
				<h2 className="text-xl font-extrabold tracking-tight">
					Blood inventory
				</h2>
				<p className="mt-1 text-sm text-slate-500">
					Available and reserved units by blood group and component
				</p>
			</div>
			{error && !selectedStock && <ErrorState message={error} />}
			{saved && (
				<div
					role="status"
					className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
				>
					{saved}
				</div>
			)}

			{inventory?.stocks?.length ? (
				<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
					<div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
						<label className="text-xs font-bold text-slate-700">
							Filter by blood group
							<select
								value={selectedBloodGroup}
								onChange={(event) => {
									const group = bloodGroups.find(
										(candidate) => candidate === event.target.value,
									);
									setSelectedBloodGroup(group ?? '');
								}}
								className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-52"
							>
								<option value="">All blood groups</option>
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
							Filter by component
							<select
								value={selectedComponent}
								onChange={(event) => {
									const component = components.find(
										(candidate) => candidate === event.target.value,
									);
									setSelectedComponent(component ?? '');
								}}
								className="ms-2 mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal sm:w-52"
							>
								<option value="">All components</option>
								{components.map((component) => (
									<option
										key={component}
										value={component}
									>
										{formatEnumLabel(component)}
									</option>
								))}
							</select>
						</label>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[650px] text-left">
							<thead>
								<tr className="border-b border-slate-100 bg-[#f8f9ff]">
									{[
										'Blood group',
										'Component',
										'Available',
										'Reserved',
										...(user?.role === 'HOSPITAL_ADMIN' ? ['Actions'] : []),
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
								{filteredStocks.length ? (
									filteredStocks.map((stock) => (
										<tr
											key={stock.id}
											className="border-b border-slate-100 last:border-0"
										>
											<td className="px-5 py-4 text-xs font-bold">
												{formatBloodGroup(stock.bloodGroup)}
											</td>
											<td className="px-5 py-4 text-xs text-slate-600">
												{formatEnumLabel(stock.component)}
											</td>
											<td className="px-5 py-4 text-xs font-semibold">
												{stock.availableUnits}
											</td>
											<td className="px-5 py-4 text-xs text-slate-600">
												{stock.reservedUnits}
											</td>
											{user?.role === 'HOSPITAL_ADMIN' && (
												<td className="px-5 py-4 text-xs">
													<button
														type="button"
														onClick={() => openStockModal(stock)}
														className="rounded-lg border border-slate-300 px-3 py-2 text-[11px] font-bold"
													>
														Manage
													</button>
												</td>
											)}
										</tr>
									))
								) : (
									<tr>
										<td
											colSpan={user?.role === 'HOSPITAL_ADMIN' ? 5 : 4}
											className="px-5 py-8 text-center text-sm text-slate-500"
										>
											No inventory rows match these filters.
										</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				</div>
			) : (
				<div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
					No inventory rows are available.
				</div>
			)}
			{selectedStock && (
				<Modal
					title={`Manage ${formatBloodGroup(selectedStock.bloodGroup)} ${formatEnumLabel(selectedStock.component)}`}
					description={`Available: ${selectedStock.availableUnits} unit(s) · Reserved: ${selectedStock.reservedUnits} unit(s)`}
					onClose={() => {
						setSelectedStock(null);
					}}
					closeDisabled={busy}
				>
					{error && (
						<div className="mt-4">
							<ErrorState message={error} />
						</div>
					)}
					<form
						onSubmit={adjust}
						className="mt-5 space-y-5"
					>
						<label className="block text-xs font-bold text-slate-700">
							Operation
							<select
								name="operation"
								value={selectedOperation}
								onChange={(event) => {
									const operation = operations.find(
										(candidate) => candidate === event.currentTarget.value,
									);
									if (operation) setSelectedOperation(operation);
								}}
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							>
								{operations.map((operation) => (
									<option
										key={operation}
										value={operation}
									>
										{formatEnumLabel(operation)}
									</option>
								))}
							</select>
						</label>
						<label className="block text-xs font-bold text-slate-700">
							Units
							<input
								name="units"
								type="number"
								min="1"
								max={
									selectedOperation === 'RELEASE'
										? selectedStock.reservedUnits
										: selectedOperation === 'REMOVE'
											  || selectedOperation === 'RESERVE'
											? selectedStock.availableUnits
											: undefined
								}
								step="1"
								required
								className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
							/>
						</label>
						<div className="flex justify-end gap-2">
							<button
								type="button"
								disabled={busy}
								onClick={() => setSelectedStock(null)}
								className="min-h-10 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 disabled:opacity-60"
							>
								Cancel
							</button>
							<button
								disabled={busy}
								className="min-h-10 rounded-xl bg-[#a61b35] px-4 text-xs font-bold text-white disabled:opacity-60"
							>
								{busy ? 'Saving...' : 'Save adjustment'}
							</button>
						</div>
					</form>
				</Modal>
			)}
		</div>
	);
}
