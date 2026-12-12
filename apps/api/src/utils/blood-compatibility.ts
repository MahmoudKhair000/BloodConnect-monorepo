import { BloodGroup } from '../generated/prisma/enums.js';
import type {
	BloodComponent as BloodComponentType,
	BloodGroup as BloodGroupType,
} from '../generated/prisma/enums.js';

type ABOGroup = 'A' | 'B' | 'AB' | 'O';

const aboGroupByBloodGroup: Record<BloodGroupType, ABOGroup> = {
	A_POSITIVE: 'A',
	A_NEGATIVE: 'A',
	B_POSITIVE: 'B',
	B_NEGATIVE: 'B',
	AB_POSITIVE: 'AB',
	AB_NEGATIVE: 'AB',
	O_POSITIVE: 'O',
	O_NEGATIVE: 'O',
};

/** Recipient blood group -> compatible red-cell donor blood groups. */
const redCellDonorsByRecipient: Record<
	BloodGroupType,
	readonly BloodGroupType[]
> = {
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

/** Recipient ABO group -> compatible plasma donor ABO groups. */
const plasmaDonorsByRecipient: Record<ABOGroup, readonly ABOGroup[]> = {
	A: ['A', 'AB'],
	B: ['B', 'AB'],
	AB: ['AB'],
	O: ['O', 'A', 'B', 'AB'],
};

export function isBloodGroupCompatible(
	donorGroup: BloodGroupType,
	recipientGroup: BloodGroupType,
	component: BloodComponentType,
): boolean {
	switch (component) {
		case 'RED_CELLS':
			return redCellDonorsByRecipient[recipientGroup].includes(donorGroup);
		case 'PLASMA':
			return plasmaDonorsByRecipient[aboGroupByBloodGroup[recipientGroup]]
				.includes(aboGroupByBloodGroup[donorGroup]);
		case 'WHOLE_BLOOD':
		case 'PLATELETS':
			return donorGroup === recipientGroup;
		default:
			return false;
	}
}

export function getCompatibleDonorBloodGroups(
	recipientGroup: BloodGroupType,
	component: BloodComponentType,
): BloodGroupType[] {
	return Object.values(BloodGroup).filter((donorGroup) =>
		isBloodGroupCompatible(donorGroup, recipientGroup, component),
	);
}
