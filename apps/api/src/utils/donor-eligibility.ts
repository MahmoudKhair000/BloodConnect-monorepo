/** Minimum time between two donations by the same donor (56 days). */
export const DONATION_ELIGIBILITY_INTERVAL_DAYS = 56;

export const DONATION_ELIGIBILITY_INTERVAL_MS =
	DONATION_ELIGIBILITY_INTERVAL_DAYS * 24 * 60 * 60 * 1000;

/** The earliest date the donor may donate again, or null if they never donated. */
export function getNextEligibleDonationDate(
	lastDonated: Date | null,
): Date | null {
	return lastDonated
		? new Date(lastDonated.getTime() + DONATION_ELIGIBILITY_INTERVAL_MS)
		: null;
}

/** True when the donor has never donated, or donated at least 56 days ago. */
export function isEligibleToDonate(
	lastDonated: Date | null,
	now: Date = new Date(),
): boolean {
	const nextEligible = getNextEligibleDonationDate(lastDonated);
	return nextEligible === null || nextEligible <= now;
}
