export type BloodGroup =
	| 'A_POSITIVE'
	| 'A_NEGATIVE'
	| 'B_POSITIVE'
	| 'B_NEGATIVE'
	| 'AB_POSITIVE'
	| 'AB_NEGATIVE'
	| 'O_POSITIVE'
	| 'O_NEGATIVE';
export type BloodRequestStatus = 'PENDING' | 'FULFILLED' | 'CANCELLED';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type StaffRole = 'COORDINATOR' | 'MEDICAL_VERIFIER' | 'HOSPITAL_ADMIN';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type BloodComponent =
	| 'WHOLE_BLOOD'
	| 'RED_CELLS'
	| 'PLATELETS'
	| 'PLASMA';

type ABOGroup = 'A' | 'B' | 'AB' | 'O';

/** Recipient blood group -> compatible red-cell donor blood groups. */
export const redCellBloodGroupMatches: Record<BloodGroup, BloodGroup[]> = {
	AB_POSITIVE: [
		'A_POSITIVE',
		'A_NEGATIVE',
		'B_POSITIVE',
		'B_NEGATIVE',
		'AB_POSITIVE',
		'AB_NEGATIVE',
		'O_POSITIVE',
		'O_NEGATIVE',
	],
	AB_NEGATIVE: ['AB_NEGATIVE', 'A_NEGATIVE', 'B_NEGATIVE', 'O_NEGATIVE'],

	A_POSITIVE: ['O_NEGATIVE', 'O_POSITIVE', 'A_NEGATIVE', 'A_POSITIVE'],
	A_NEGATIVE: ['O_NEGATIVE', 'A_NEGATIVE'],

	B_POSITIVE: ['O_NEGATIVE', 'O_POSITIVE', 'B_NEGATIVE', 'B_POSITIVE'],
	B_NEGATIVE: ['O_NEGATIVE', 'B_NEGATIVE'],

	O_POSITIVE: ['O_NEGATIVE', 'O_POSITIVE'],
	O_NEGATIVE: ['O_NEGATIVE'],
};

const aboGroupByBloodGroup: Record<BloodGroup, ABOGroup> = {
	A_POSITIVE: 'A',
	A_NEGATIVE: 'A',
	B_POSITIVE: 'B',
	B_NEGATIVE: 'B',
	AB_POSITIVE: 'AB',
	AB_NEGATIVE: 'AB',
	O_POSITIVE: 'O',
	O_NEGATIVE: 'O',
};

const plasmaDonorsByRecipient: Record<ABOGroup, ABOGroup[]> = {
	A: ['A', 'AB'],
	B: ['B', 'AB'],
	AB: ['AB'],
	O: ['O', 'A', 'B', 'AB'],
};

/** Applies conservative ABO/Rh compatibility rules for the requested component. */
export function isBloodGroupCompatible(
	donorGroup: BloodGroup,
	recipientGroup: BloodGroup,
	component: BloodComponent,
): boolean {
	switch (component) {
		case 'RED_CELLS':
			return redCellBloodGroupMatches[recipientGroup].includes(donorGroup);
		case 'PLASMA':
			return plasmaDonorsByRecipient[
				aboGroupByBloodGroup[recipientGroup]
			].includes(aboGroupByBloodGroup[donorGroup]);
		case 'WHOLE_BLOOD':
		case 'PLATELETS':
			return donorGroup === recipientGroup;
	}
}

export type DonationStatus =
	| 'SCHEDULED'
	| 'COLLECTED'
	| 'VERIFIED'
	| 'REJECTED'
	| 'EXPIRED'
	| 'CANCELLED';
export type InventoryOperation = 'ADD' | 'REMOVE' | 'RESERVE' | 'RELEASE';

export type Donor = {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	contactPhone: string;
	status: AccountStatus;
	verificationStatus: VerificationStatus;
	bloodGroup: BloodGroup | null;
	/** Set when a donation is verified; drives the 56-day rule. */
	lastDonated?: string | null;
	updatedAt: string;
};

export type StaffMember = {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	hospitalId: string;
	role: StaffRole;
	status: AccountStatus;
};

export type Hospital = {
	id: string;
	name: string;
	city: string;
	contactPhone: string;
};

export type BloodRequest = {
	id: string;
	/** Always present for staff. The API omits it for donors (they see `Request <id>` instead). */
	patientName: string;
	bloodGroup: BloodGroup;
	component: BloodComponent;
	units: number;
	hospitalId: string;
	requiredBy: string | null;
	status: BloodRequestStatus;
	createdAt: string;
	updatedAt: string;
	hospital?: Hospital;
	pendingAt: string | null;
	fulfilledAt: string | null;
	cancelledAt: string | null;
};

export type InventoryStock = {
	id: string;
	bloodGroup: BloodGroup;
	component: BloodComponent;
	availableUnits: number;
	reservedUnits: number;
};

export type HospitalInventory = {
	id: string;
	hospitalId: string;
	stocks: InventoryStock[];
};

export type Donation = {
	id: string;
	donorId: string;
	hospitalId: string;
	requestId: string | null;
	bloodGroup: BloodGroup;
	component: BloodComponent;
	units: number;
	expiresAt: string | null;
	status: DonationStatus;
	scheduledAt: string | null;
	collectedAt: string | null;
	verifiedAt: string | null;
	rejectedAt: string | null;
	expiredAt: string | null;
	cancelledAt: string | null;
	createdAt: string;
	updatedAt: string;
	donor?: Pick<Donor, 'id' | 'firstName' | 'lastName' | 'bloodGroup'>;
	hospital?: Pick<Hospital, 'id' | 'name'>;
	bloodRequest?: { id: string; status: BloodRequestStatus } | null;
};

/** Minimum days between two donations (the API enforces the same rule). */
export const DONATION_INTERVAL_DAYS = 56;

/**
 * The date a donor may donate again, or null when they can donate now
 * (never donated, or donated at least 56 days ago).
 */
export function getDonorNextEligibleDate(
	donor: Pick<Donor, 'lastDonated'>,
	now: Date = new Date(),
): Date | null {
	if (!donor.lastDonated) return null;
	const next = new Date(donor.lastDonated);
	next.setDate(next.getDate() + DONATION_INTERVAL_DAYS);
	return next > now ? next : null;
}

/** "Donated recently · eligible again on <date>" label, or null when eligible. */
export function formatDonationWaitLabel(donor: Pick<Donor, 'lastDonated'>) {
	const next = getDonorNextEligibleDate(donor);
	return next
		? `Donated recently · eligible again on ${next.toLocaleDateString()}`
		: null;
}

export function formatBloodGroup(group: BloodGroup | null | undefined) {
	if (!group) return 'Not provided';
	return group.replace('_POSITIVE', '+').replace('_NEGATIVE', '-');
}

export function formatEnumLabel(value: string) {
	return value
		.toLowerCase()
		.split('_')
		.map((word) => word[0].toUpperCase() + word.slice(1))
		.join(' ');
}
