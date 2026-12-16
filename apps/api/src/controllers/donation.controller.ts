import type { Request, Response } from 'express';
import validator from 'validator';
import { BloodComponent, DonationStatus } from '../generated/prisma/enums.js';
import type {
	BloodComponent as BloodComponentType,
	DonationStatus as DonationStatusType,
} from '../generated/prisma/enums.js';
import { prismaClient as prisma } from '../lib/prisma.js';
import type { AuthLocals, JwtPayload } from '../middlewares/auth.middleware.js';
import { isBloodGroupCompatible } from '../utils/blood-compatibility.js';
import {
	DONATION_ELIGIBILITY_INTERVAL_DAYS,
	getNextEligibleDonationDate,
	isEligibleToDonate,
} from '../utils/donor-eligibility.js';

const donationInclude = {
	donor: {
		select: {
			id: true,
			firstName: true,
			lastName: true,
			bloodGroup: true,
		},
	},
	hospital: {
		select: {
			id: true,
			name: true,
		},
	},
	bloodRequest: {
		select: {
			id: true,
			status: true,
		},
	},
} as const;

const isBloodComponent = (value: unknown): value is BloodComponentType =>
	Object.values(BloodComponent).some((component) => component === value);

const getDonationStatusTimestamp = (
	status: DonationStatusType,
	changedAt: Date,
) => {
	switch (status) {
		case 'SCHEDULED':
			return { scheduledAt: changedAt };
		case 'COLLECTED':
			return { collectedAt: changedAt };
		case 'VERIFIED':
			return { verifiedAt: changedAt };
		case 'REJECTED':
			return { rejectedAt: changedAt };
		case 'EXPIRED':
			return { expiredAt: changedAt };
	}
};

const isUuid = (value: unknown): value is string =>
	typeof value === 'string' && validator.isUUID(value);

class DonationConflictError extends Error {}

const getSession = (
	res: Response<unknown, AuthLocals>,
): JwtPayload | undefined => res.locals.session;

const getStaffForSession = async (session: JwtPayload) => {
	if (session.type !== 'staffMember') return null;
	return prisma.staffMember.findUnique({ where: { id: session.id } });
};

const getDonationForSession = async (id: string, session: JwtPayload) => {
	if (session.type === 'donor') {
		return prisma.donation.findFirst({
			where: { id, donorId: session.id },
			include: donationInclude,
		});
	}

	const staff = await getStaffForSession(session);
	if (!staff) return null;

	return prisma.donation.findFirst({
		where: { id, hospitalId: staff.hospitalId },
		include: donationInclude,
	});
};

export const getAllDonations = async (
	_req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const session = getSession(res);
	if (!session) {
		res.status(401).json({ ok: false, message: 'Unauthorized' });
		return;
	}
	try {
		let where: { donorId: string } | { hospitalId: string };
		if (session.type === 'donor') {
			where = { donorId: session.id };
		} else {
			const staff = await getStaffForSession(session);
			if (!staff) {
				res.status(401).json({ ok: false, message: 'Unauthorized' });
				return;
			}
			where = { hospitalId: staff.hospitalId };
		}

		const donations = await prisma.donation.findMany({
			where,
			include: donationInclude,
			orderBy: { createdAt: 'desc' },
		});
		res.status(200).json({
			ok: true,
			message: 'Donations retrieved successfully',
			data: donations,
		});
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'Could not retrieve donations';
		res.status(500).json({ ok: false, message });
	}
};

export const getDonationById = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = req.params.id instanceof Array ? req.params.id[0] : req.params.id;
	const session = getSession(res);
	if (!session) {
		res.status(401).json({ ok: false, message: 'Unauthorized' });
		return;
	}
	if (!id || !isUuid(id)) {
		res
			.status(400)
			.json({ ok: false, message: 'A valid donation id is required' });
		return;
	}

	try {
		const donation = await getDonationForSession(id, session);
		if (!donation) {
			res.status(404).json({ ok: false, message: 'Donation not found' });
			return;
		}
		res.status(200).json({
			ok: true,
			message: 'Donation retrieved successfully',
			data: donation,
		});
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'Could not retrieve donation';
		res.status(500).json({ ok: false, message });
	}
};

export const createDonation = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const session = getSession(res);
	if (!session) {
		res.status(401).json({ ok: false, message: 'Unauthorized' });
		return;
	}

	try {
		const staff = await getStaffForSession(session);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can record donations',
			});
			return;
		}

		const body = req.body as {
			donorId?: unknown;
			requestId?: unknown;
			component?: unknown;
			units?: unknown;
			expiresAt?: unknown;
		};
		if (!isUuid(body?.donorId)) {
			res.status(400).json({
				ok: false,
				message: 'A valid donorId is required',
			});
			return;
		}
		if (!Number.isInteger(body.units) || Number(body.units) < 1) {
			res.status(400).json({
				ok: false,
				message: 'units must be a positive integer',
			});
			return;
		}
		if (!isBloodComponent(body.component)) {
			res.status(400).json({
				ok: false,
				message: 'A valid component is required',
			});
			return;
		}
		if (
			typeof body.expiresAt !== 'string'
			|| !validator.isISO8601(body.expiresAt, { strict: true })
		) {
			res.status(400).json({
				ok: false,
				message: 'expiresAt is required and must be a valid ISO 8601 date-time',
			});
			return;
		}
		const expiresAt = new Date(body.expiresAt);
		if (expiresAt <= new Date()) {
			res.status(400).json({
				ok: false,
				message: 'expiresAt must be in the future',
			});
			return;
		}

		const donor = await prisma.donor.findUnique({
			where: { id: body.donorId },
			select: {
				id: true,
				status: true,
				bloodGroup: true,
				verificationStatus: true,
				lastDonated: true,
			},
		});
		if (!donor) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		if (
			donor.status !== 'ACTIVE'
			|| !donor.bloodGroup
			|| donor.verificationStatus !== 'VERIFIED'
		) {
			res.status(409).json({
				ok: false,
				message: 'The donor must be active and have a verified blood group before donation',
			});
			return;
		}
		if (!isEligibleToDonate(donor.lastDonated)) {
			const nextEligible = getNextEligibleDonationDate(donor.lastDonated);
			res.status(409).json({
				ok: false,
				message: `Donors must wait ${DONATION_ELIGIBILITY_INTERVAL_DAYS} days between donations; this donor can donate again from ${nextEligible?.toISOString().slice(0, 10)}`,
			});
			return;
		}

		let requestId: string | null = null;
		if (body.requestId !== undefined && body.requestId !== null) {
			if (!isUuid(body.requestId)) {
				res.status(400).json({ ok: false, message: 'Invalid requestId' });
				return;
			}
			const bloodRequest = await prisma.bloodRequest.findUnique({
				where: { id: body.requestId },
				select: {
					id: true,
					hospitalId: true,
					bloodGroup: true,
					component: true,
					status: true,
				},
			});
			if (
				!bloodRequest
				|| bloodRequest.hospitalId !== staff.hospitalId
				|| bloodRequest.component !== body.component
				|| ['FULFILLED', 'CANCELLED'].includes(bloodRequest.status)
				|| !isBloodGroupCompatible(
					donor.bloodGroup,
					bloodRequest.bloodGroup,
					bloodRequest.component,
				)
			) {
				res.status(400).json({
					ok: false,
					message:
						'Request must be active, belong to this hospital, and be compatible with the donor and donation component',
				});
				return;
			}
			requestId = bloodRequest.id;
		}

		const donation = await prisma.donation.create({
			data: {
				donorId: donor.id,
				hospitalId: staff.hospitalId,
				requestId,
				bloodGroup: donor.bloodGroup,
				component: body.component,
				units: Number(body.units),
				status: DonationStatus.SCHEDULED,
				scheduledAt: new Date(),
				expiresAt,
			},
			include: donationInclude,
		});
		res.status(201).json({
			ok: true,
			message: 'Donation recorded as scheduled',
			data: donation,
		});
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'Could not record donation';
		res.status(500).json({ ok: false, message });
	}
};

export const editDonation = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = req.params.id instanceof Array ? req.params.id[0] : req.params.id;
	const session = getSession(res);
	if (!session) {
		res.status(401).json({ ok: false, message: 'Unauthorized' });
		return;
	}
	if (!id || !isUuid(id)) {
		res
			.status(400)
			.json({ ok: false, message: 'A valid donation id is required' });
		return;
	}

	try {
		const staff = await getStaffForSession(session);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can edit donation details',
			});
			return;
		}

		const donation = await prisma.donation.findFirst({
			where: { id, hospitalId: staff.hospitalId },
		});
		if (!donation) {
			res.status(404).json({ ok: false, message: 'Donation not found' });
			return;
		}
		if (
			donation.status !== DonationStatus.SCHEDULED
			&& donation.status !== DonationStatus.COLLECTED
		) {
			res.status(409).json({
				ok: false,
				message: 'Only scheduled or collected donations can be edited',
			});
			return;
		}

		const body = req.body as {
			requestId?: unknown;
			component?: unknown;
			units?: unknown;
			expiresAt?: unknown;
		};
		if (!body || typeof body !== 'object' || Array.isArray(body)) {
			res
				.status(400)
				.json({ ok: false, message: 'A JSON object body is required' });
			return;
		}
		const data: {
			requestId?: string | null;
			component?: BloodComponentType;
			units?: number;
			expiresAt?: Date | null;
		} = {};

		if (Object.hasOwn(body, 'requestId')) {
			if (body.requestId === null) {
				data.requestId = null;
			} else if (isUuid(body.requestId)) {
				const bloodRequest = await prisma.bloodRequest.findUnique({
					where: { id: body.requestId },
					select: {
						id: true,
						hospitalId: true,
						bloodGroup: true,
						component: true,
						status: true,
					},
				});
				if (
					!bloodRequest
					|| bloodRequest.hospitalId !== staff.hospitalId
					|| ['FULFILLED', 'CANCELLED'].includes(bloodRequest.status)
				) {
					res.status(400).json({
						ok: false,
						message:
							'Request must be active and belong to this hospital',
					});
					return;
				}
				data.requestId = bloodRequest.id;
			} else {
				res.status(400).json({ ok: false, message: 'Invalid requestId' });
				return;
			}
		}

		if (Object.hasOwn(body, 'component')) {
			if (!isBloodComponent(body.component)) {
				res.status(400).json({ ok: false, message: 'Invalid component' });
				return;
			}
			data.component = body.component;
		}
		if (Object.hasOwn(body, 'units')) {
			if (!Number.isInteger(body.units) || Number(body.units) <= 0) {
				res.status(400).json({
					ok: false,
					message: 'units must be a positive integer',
				});
				return;
			}
			data.units = Number(body.units);
		}
		if (Object.hasOwn(body, 'expiresAt')) {
			if (body.expiresAt === null) {
				data.expiresAt = null;
			} else if (
				typeof body.expiresAt === 'string'
				&& !Number.isNaN(Date.parse(body.expiresAt))
			) {
				data.expiresAt = new Date(body.expiresAt);
			} else {
				res.status(400).json({
					ok: false,
					message: 'expiresAt must be a valid date or null',
				});
				return;
			}
		}
		const resultingRequestId = Object.hasOwn(body, 'requestId')
			? data.requestId ?? null
			: donation.requestId;
		const resultingComponent = data.component ?? donation.component;
		const requestIdWasProvided = Object.hasOwn(body, 'requestId');
		if (resultingRequestId) {
			const bloodRequest = await prisma.bloodRequest.findUnique({
				where: { id: resultingRequestId },
				select: {
					id: true,
					hospitalId: true,
					bloodGroup: true,
					component: true,
					status: true,
				},
			});
			if (
				!bloodRequest
				|| bloodRequest.hospitalId !== staff.hospitalId
				|| (requestIdWasProvided
					&& ['FULFILLED', 'CANCELLED'].includes(bloodRequest.status))
				|| bloodRequest.component !== resultingComponent
				|| !isBloodGroupCompatible(
					donation.bloodGroup,
					bloodRequest.bloodGroup,
					resultingComponent,
				)
			) {
				res.status(400).json({
					ok: false,
					message:
						'The linked request must be active, use the donation component, and be compatible with the donation blood group',
				});
				return;
			}
		}
		if (Object.keys(data).length === 0) {
			res.status(400).json({
				ok: false,
				message: 'No editable donation fields provided',
			});
			return;
		}

		const updated = await prisma.donation.updateMany({
			where: {
				id,
				hospitalId: staff.hospitalId,
				status: donation.status,
			},
			data,
		});
		if (updated.count !== 1) {
			res.status(409).json({
				ok: false,
				message: 'Donation changed while the update was being processed',
			});
			return;
		}

		const updatedDonation = await prisma.donation.findUnique({
			where: { id },
			include: donationInclude,
		});
		res.status(200).json({
			ok: true,
			message: 'Donation updated successfully',
			data: updatedDonation,
		});
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'Could not update donation';
		res.status(500).json({ ok: false, message });
	}
};

export const updateDonationStatus = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = req.params.id instanceof Array ? req.params.id[0] : req.params.id;
	const session = getSession(res);
	const nextStatus = (req.body as { status?: unknown } | undefined)?.status;
	if (!session) {
		res.status(401).json({ ok: false, message: 'Unauthorized' });
		return;
	}
	if (!id || !isUuid(id)) {
		res
			.status(400)
			.json({ ok: false, message: 'A valid donation id is required' });
		return;
	}
	if (
		nextStatus !== DonationStatus.COLLECTED
		&& nextStatus !== DonationStatus.VERIFIED
		&& nextStatus !== DonationStatus.REJECTED
		&& nextStatus !== DonationStatus.EXPIRED
	) {
		res.status(400).json({
			ok: false,
			message: 'status must be COLLECTED, VERIFIED, REJECTED, or EXPIRED',
		});
		return;
	}

	try {
		const staff = await getStaffForSession(session);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can update donation status',
			});
			return;
		}

		const donation = await prisma.donation.findFirst({
			where: { id, hospitalId: staff.hospitalId },
		});
		if (!donation) {
			res.status(404).json({ ok: false, message: 'Donation not found' });
			return;
		}

		const requiresVerifier =
			nextStatus === DonationStatus.VERIFIED
			|| nextStatus === DonationStatus.REJECTED
			|| nextStatus === DonationStatus.EXPIRED;
		if (
			requiresVerifier
			&& staff.role !== 'MEDICAL_VERIFIER'
			&& staff.role !== 'HOSPITAL_ADMIN'
		) {
			res.status(403).json({
				ok: false,
				message:
					'A medical verifier or hospital administrator must verify or reject donations',
			});
			return;
		}

		const allowed =
			(donation.status === DonationStatus.SCHEDULED
				&& (nextStatus === DonationStatus.COLLECTED
					|| nextStatus === DonationStatus.REJECTED))
			//
			|| (donation.status === DonationStatus.COLLECTED
				&& (nextStatus === DonationStatus.VERIFIED
					|| nextStatus === DonationStatus.REJECTED
					|| nextStatus === DonationStatus.EXPIRED));
		if (!allowed) {
			res.status(409).json({
				ok: false,
				message: `Cannot change donation from ${donation.status} to ${nextStatus}`,
			});
			return;
		}
		const updatedDonation = await prisma.$transaction(async (tx) => {
			const changedAt = new Date();
			const changed = await tx.donation.updateMany({
				where: {
					id,
					hospitalId: staff.hospitalId,
					status: donation.status,
				},
				data: {
					status: nextStatus,
					...getDonationStatusTimestamp(nextStatus, changedAt),
					...(nextStatus === DonationStatus.COLLECTED
						? { donatedAt: changedAt }
						: {}),
				},
			});
			if (changed.count !== 1) {
				throw new DonationConflictError(
					'Donation status changed; reload and try again',
				);
			}

			const currentDonation = await tx.donation.findUniqueOrThrow({
				where: { id },
			});
			if (nextStatus === DonationStatus.COLLECTED) {
				await tx.donor.update({
					where: { id: currentDonation.donorId },
					data: { lastDonated: changedAt },
				});
			}
			if (
				nextStatus === DonationStatus.VERIFIED
				&& (!currentDonation.expiresAt
					|| currentDonation.expiresAt <= new Date())
			) {
				throw new DonationConflictError(
					'Set a future expiration date before verifying this donation',
				);
			}
			if (
				nextStatus === DonationStatus.EXPIRED
				&& (!currentDonation.expiresAt
					|| currentDonation.expiresAt > new Date())
			) {
				throw new DonationConflictError(
					'Only donations past their expiration date can be marked expired',
				);
			}

			if (nextStatus === DonationStatus.VERIFIED) {
				const hospital = await tx.hospital.findUnique({
					where: { id: staff.hospitalId },
					select: { inventoryId: true },
				});
				if (!hospital) {
					throw new Error('Hospital is not available');
				}
				await tx.inventoryStock.update({
					where: {
						inventoryId_bloodGroup_component: {
							inventoryId: hospital.inventoryId,
							bloodGroup: currentDonation.bloodGroup,
							component: currentDonation.component,
						},
					},
					data: { availableUnits: { increment: currentDonation.units } },
				});
			}

			return tx.donation.findUniqueOrThrow({
				where: { id },
				include: donationInclude,
			});
		});

		res.status(200).json({
			ok: true,
			message:
				nextStatus === DonationStatus.VERIFIED
					? 'Donation verified and added to hospital inventory'
					: `Donation marked ${nextStatus.toLowerCase()}`,
			data: updatedDonation,
		});
	} catch (err) {
		const message =
			err instanceof Error ? err.message : 'Could not update donation status';
		const statusCode = err instanceof DonationConflictError ? 409 : 500;
		res.status(statusCode).json({ ok: false, message });
	}
};
