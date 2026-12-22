import type { Request, Response } from 'express';
import { JWT_ALGORITHM } from '../config/env.js';
import { prismaClient as prisma } from '../lib/prisma.js';
import { sendServerError } from '../utils/http-errors.js';
import validator from 'validator';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {
	AccountStatus,
	BloodGroup,
	DonationStatus,
	VerificationStatus,
} from '../generated/prisma/enums.js';
import type {
	AccountStatus as AccountStatusType,
	BloodGroup as BloodGroupType,
} from '../generated/prisma/enums.js';
import type { AuthLocals } from '../middlewares/auth.middleware.js';

const isBloodGroup = (value: unknown): value is BloodGroupType =>
	Object.values(BloodGroup).some((bloodGroup) => bloodGroup === value);

/** The Prisma error code (e.g. P2002 unique violation, P2025 not found), if any. */
const prismaErrorCode = (err: unknown): string | undefined =>
	typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
		? err.code
		: undefined;

type DonorRecord = NonNullable<
	Awaited<ReturnType<typeof prisma.donor.findUnique>>
>;

/** Signs a donor JWT and builds the public user object returned on sign-in. */
const issueDonorSession = (donorUser: DonorRecord, jwtSecret: string) => {
	const token = jwt.sign(
		{
			id: donorUser.id,
			email: donorUser.email,
			type: 'donor',
		},
		jwtSecret,
		{
			algorithm: JWT_ALGORITHM,
			expiresIn: '1 hour',
		},
	);
	const user = {
		id: donorUser.id,
		firstName: donorUser.firstName,
		lastName: donorUser.lastName,
		email: donorUser.email,
		contactPhone: donorUser.contactPhone,
		status: donorUser.status,
		verificationStatus: donorUser.verificationStatus,
		bloodGroup: donorUser.bloodGroup,
		lastDonated: donorUser.lastDonated,
	};
	return { user, token };
};

/**
 * Changes a donor's account status. When the account stops being ACTIVE
 * (suspended or inactive), the donor's SCHEDULED donations are cancelled in the
 * same transaction. Returns null when the donor does not exist.
 */
const changeDonorAccountStatus = (id: string, status: AccountStatusType) =>
	prisma.$transaction(async (tx) => {
		const exists = await tx.donor.findUnique({
			where: { id },
			select: { id: true },
		});
		if (!exists) return null;

		const donor = await tx.donor.update({
			where: { id },
			data: { status },
			omit: { passwordHash: true },
		});
		let cancelledDonations = 0;
		if (status !== AccountStatus.ACTIVE) {
			const cancelled = await tx.donation.updateMany({
				where: { donorId: id, status: DonationStatus.SCHEDULED },
				data: { status: DonationStatus.CANCELLED, cancelledAt: new Date() },
			});
			cancelledDonations = cancelled.count;
		}
		return { donor, cancelledDonations };
	});

const scheduledDonationsNote = (count: number) =>
	count === 0
		? ''
		: `; ${count} scheduled donation${count === 1 ? ' was' : 's were'} cancelled`;

/***************************************************************************/
export const tempMethod = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	// const { id } = req.params;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS

	try {
		// // SERVER TRY/CATCH(500) BLOCK
		// const dbQuery = prisma
		res.status(200).json({ ok: true, message: 'done successfully!' });
	} catch (err) {
		sendServerError(res, err, 'Something went Wrong!!');
	}
};
/***************************************************************************/
export const getAllDonors = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	// const { id } = req.params;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS

	try {
		// // SERVER TRY/CATCH(500) BLOCK
		const donors = await prisma.donor.findMany({
			omit: {
				passwordHash: true,
			},
		});
		res.status(200).json({
			ok: true,
			message: 'done successfully!',
			data: donors,
		});
	} catch (err) {
		sendServerError(res, err, 'Something went Wrong!!');
	}
};
/***************************************************************************/
export const getDonorById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { id } = req.params as { id: string };

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!id) {
		res.status(404).json({
			ok: false,
			message: 'id was not found!!',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const donors = await prisma.donor.findUnique({
			where: { id },
			omit: {
				passwordHash: true,
			},
		});
		res.status(200).json({
			ok: true,
			message: 'done successfully!',
			data: donors,
		});
	} catch (err) {
		sendServerError(res, err, 'Something went Wrong!!');
	}
};
/***************************************************************************/
export const createDonor = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { firstName, lastName, email, contactPhone, bloodGroup, password } =
		req.body;

	if (
		typeof firstName !== 'string' ||
		!firstName ||
		typeof lastName !== 'string' ||
		!lastName ||
		typeof email !== 'string' ||
		!validator.isEmail(email) ||
		typeof contactPhone !== 'string' ||
		!contactPhone ||
		typeof password !== 'string' ||
		!password
	) {
		res.status(400).json({
			ok: false,
			message: 'Enter valid donor details and a valid email address.',
		});
		return;
	}
	// Optional; anything given must be a real blood group (or empty/null).
	const normalizedBloodGroup =
		bloodGroup === undefined || bloodGroup === null || bloodGroup === ''
			? null
			: bloodGroup;
	if (normalizedBloodGroup !== null && !isBloodGroup(normalizedBloodGroup)) {
		res.status(400).json({
			ok: false,
			message: 'bloodGroup must be a valid blood group or empty.',
		});
		return;
	}
	const passwordHash = await bcrypt.hash(password, 12);
	// SERVER TRY/CATCH(500) BLOCK
	try {
		const newDonor = await prisma.donor.create({
			data: {
				email,
				lastName,
				firstName,
				bloodGroup: normalizedBloodGroup,
				contactPhone,
				passwordHash,
			},
			omit: {
				passwordHash: true,
			},
		});
		res.status(200).json({
			ok: true,
			message: 'done successfully!',
			data: newDonor,
		});
	} catch (err) {
		if (prismaErrorCode(err) === 'P2002') {
			res.status(409).json({ ok: false, message: 'That email is already registered.' });
			return;
		}
		sendServerError(res, err, 'Something went Wrong!!');
	}
};
/***************************************************************************/
export const loginDoner = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUEST VARIABLES
	const { email, password } = req.body;
	const jwtSecret = process.env.JWT_SECRET;

	// NON-SERVER LOGIC
	if (!jwtSecret) {
		res.status(500).json({
			ok: false,
			message: 'Authentication is not set up!',
		});
		return;
	}
	////////////////////////////////////////////////////
	if (typeof email !== 'string' || typeof password !== 'string') {
		res.status(400).json({
			ok: false,
			message: 'Make sure you entered the email and password!!',
		});
		///////
		return;
	}

	// SERVER-WISE LOGIC
	try {
		const donorUser = await prisma.donor.findUnique({ where: { email } });
		// Same answer for an unknown email and a wrong password, so the
		// endpoint can't be used to find out which emails are registered.
		if (!donorUser || !(await bcrypt.compare(password, donorUser.passwordHash))) {
			res.status(401).json({ ok: false, message: 'Wrong email or password' });
			return;
		}
		if (donorUser.status === AccountStatus.INACTIVE) {
			// The client uses `code` to offer reactivation (POST /donors/reactivate).
			res.status(403).json({
				ok: false,
				code: 'ACCOUNT_INACTIVE',
				message: 'This account is deactivated; reactivate it to sign in',
			});
			return;
		}
		if (donorUser.status !== AccountStatus.ACTIVE) {
			res.status(403).json({
				ok: false,
				code: 'ACCOUNT_SUSPENDED',
				message:
					'This account was suspended by the hospital; contact a hospital administrator',
			});
			return;
		}
		///////////////////////////
		res.status(200).json({
			ok: true,
			message: 'Donor logged in successfully!',
			data: issueDonorSession(donorUser, jwtSecret),
		});
	} catch (err) {
		sendServerError(res, err, 'Could not sign in, please try again');
	}
};
/***************************************************************************/
// Fields a donor may change on their own profile. Everything else
// (email, password, status, verificationStatus, lastDonated, ...) is ignored.
const EDITABLE_DONOR_FIELDS = [
	'firstName',
	'lastName',
	'contactPhone',
	'bloodGroup',
] as const;

export const editDonor = async (req: Request, res: Response): Promise<void> => {
	const { id } = req.params as { id: string };
	const body = req.body as Record<string, unknown> | undefined;

	if (!id || !validator.isUUID(id)) {
		res.status(400).json({ ok: false, message: 'A valid donor id is required' });
		return;
	}
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		res.status(400).json({ ok: false, message: 'A JSON object body is required' });
		return;
	}

	// Build the update from the whitelist only.
	const data: {
		firstName?: string;
		lastName?: string;
		contactPhone?: string;
		bloodGroup?: BloodGroupType | null;
	} = {};
	for (const field of ['firstName', 'lastName', 'contactPhone'] as const) {
		if (!Object.hasOwn(body, field)) continue;
		const value = body[field];
		if (typeof value !== 'string' || !value.trim()) {
			res.status(400).json({
				ok: false,
				message: `${field} must be a non-empty string`,
			});
			return;
		}
		data[field] = value.trim();
	}
	if (Object.hasOwn(body, 'bloodGroup')) {
		const value = body.bloodGroup === '' ? null : body.bloodGroup;
		if (value !== null && !isBloodGroup(value)) {
			res.status(400).json({
				ok: false,
				message: 'bloodGroup must be a valid blood group or null',
			});
			return;
		}
		data.bloodGroup = value;
	}
	if (!EDITABLE_DONOR_FIELDS.some((field) => Object.hasOwn(data, field))) {
		res.status(400).json({
			ok: false,
			message: `Provide at least one of: ${EDITABLE_DONOR_FIELDS.join(', ')}`,
		});
		return;
	}

	try {
		const current = await prisma.donor.findUnique({
			where: { id },
			select: { bloodGroup: true, verificationStatus: true },
		});
		if (!current) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		// Once a verifier has confirmed the blood group, only staff can change it
		// (through PATCH /donors/:id/verification-status).
		if (
			data.bloodGroup !== undefined
			&& data.bloodGroup !== current.bloodGroup
			&& current.verificationStatus === VerificationStatus.VERIFIED
		) {
			res.status(409).json({
				ok: false,
				message:
					'Your blood group has been verified and can only be changed by hospital staff',
			});
			return;
		}

		const updated = await prisma.donor.update({
			where: { id },
			data,
			omit: { passwordHash: true },
		});
		res.status(200).json({
			ok: true,
			message: 'Donor profile updated successfully',
			data: updated,
		});
	} catch (err) {
		console.error('[donors] could not update donor', err);
		res.status(500).json({ ok: false, message: 'Could not update the donor profile' });
	}
};

const getDonorIdParam = (req: Request, res: Response): string | null => {
	const { id } = req.params as { id: string };
	if (!id || !validator.isUUID(id)) {
		res.status(400).json({ ok: false, message: 'A valid donor id is required' });
		return null;
	}
	return id;
};

// DELETE /donors/:id (admin) — donors are never hard-deleted (their donation
// history must stay intact); the account is suspended instead, and the donor's
// scheduled donations are cancelled.
export const suspendDonor = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id = getDonorIdParam(req, res);
	if (!id) return;

	try {
		const donor = await prisma.donor.findUnique({
			where: { id },
			select: { status: true },
		});
		if (!donor) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		if (donor.status === AccountStatus.SUSPENDED) {
			res.status(409).json({ ok: false, message: 'Donor is already suspended' });
			return;
		}

		const result = await changeDonorAccountStatus(id, AccountStatus.SUSPENDED);
		if (!result) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		res.status(200).json({
			ok: true,
			message: `Donor account suspended${scheduledDonationsNote(result.cancelledDonations)}`,
			data: result,
		});
	} catch (err) {
		console.error('[donors] could not suspend donor', err);
		res.status(500).json({ ok: false, message: 'Could not suspend the donor' });
	}
};

// PATCH /donors/:id/deactivate (the donor themself) — sets the account to
// INACTIVE and cancels scheduled donations. The donor can reactivate later with
// POST /donors/reactivate; staff can reactivate with PATCH /donors/:id/reactivate.
export const deactivateDonor = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id = getDonorIdParam(req, res);
	if (!id) return;

	try {
		// `auth` only lets ACTIVE accounts through, so the donor is active here.
		const result = await changeDonorAccountStatus(id, AccountStatus.INACTIVE);
		if (!result) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		res.status(200).json({
			ok: true,
			message: `Your account has been deactivated${scheduledDonationsNote(result.cancelledDonations)}`,
			data: result,
		});
	} catch (err) {
		console.error('[donors] could not deactivate donor', err);
		res.status(500).json({ ok: false, message: 'Could not deactivate the account' });
	}
};

// PATCH /donors/:id/reactivate (staff) — any staff member can reactivate an
// INACTIVE donor; lifting a suspension needs a hospital admin, because only
// admins can suspend.
export const reactivateDonor = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = getDonorIdParam(req, res);
	if (!id) return;

	try {
		const [donor, staff] = await Promise.all([
			prisma.donor.findUnique({ where: { id }, select: { status: true } }),
			prisma.staffMember.findUnique({
				where: { id: res.locals.session.id },
				select: { role: true },
			}),
		]);
		if (!donor) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		if (donor.status === AccountStatus.ACTIVE) {
			res.status(409).json({ ok: false, message: 'Donor account is already active' });
			return;
		}
		if (
			donor.status === AccountStatus.SUSPENDED
			&& staff?.role !== 'HOSPITAL_ADMIN'
		) {
			res.status(403).json({
				ok: false,
				message: 'Only a hospital administrator can lift a suspension',
			});
			return;
		}

		const result = await changeDonorAccountStatus(id, AccountStatus.ACTIVE);
		if (!result) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		res.status(200).json({
			ok: true,
			message: 'Donor account reactivated',
			data: result.donor,
		});
	} catch (err) {
		console.error('[donors] could not reactivate donor', err);
		res.status(500).json({ ok: false, message: 'Could not reactivate the donor' });
	}
};

// POST /donors/reactivate (public, { email, password }) — lets a donor who
// deactivated their own account turn it back on. An inactive donor cannot get a
// token, so the credentials are checked here instead. A suspended account can
// only be reactivated by a hospital administrator. On success the donor is
// signed in (same response as POST /donors/login).
export const reactivateOwnDonorAccount = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const { email, password } = (req.body ?? {}) as Record<string, unknown>;
	const jwtSecret = process.env.JWT_SECRET;
	if (!jwtSecret) {
		res.status(500).json({ ok: false, message: 'Authentication is not set up' });
		return;
	}
	if (typeof email !== 'string' || typeof password !== 'string') {
		res.status(400).json({ ok: false, message: 'Email and password are required' });
		return;
	}

	try {
		const donorUser = await prisma.donor.findUnique({ where: { email } });
		// Same answer for an unknown email and a wrong password.
		if (!donorUser || !(await bcrypt.compare(password, donorUser.passwordHash))) {
			res.status(401).json({ ok: false, message: 'Wrong email or password' });
			return;
		}
		if (donorUser.status === AccountStatus.ACTIVE) {
			res.status(409).json({
				ok: false,
				message: 'This account is already active; sign in instead',
			});
			return;
		}
		if (donorUser.status === AccountStatus.SUSPENDED) {
			res.status(403).json({
				ok: false,
				message:
					'This account was suspended by the hospital; contact a hospital administrator',
			});
			return;
		}

		const reactivated = await prisma.donor.update({
			where: { id: donorUser.id },
			data: { status: AccountStatus.ACTIVE },
		});
		res.status(200).json({
			ok: true,
			message: 'Your account has been reactivated',
			data: issueDonorSession(reactivated, jwtSecret),
		});
	} catch (err) {
		console.error('[donors] could not reactivate own account', err);
		res.status(500).json({ ok: false, message: 'Could not reactivate the account' });
	}
};

export const updateDonorVerificationStatus = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const { id } = req.params as { id: string };
	const body = req.body as Record<string, unknown> | undefined;
	const status = body?.status;
	let bloodGroup: BloodGroupType | null | undefined;
	if (body && Object.hasOwn(body, 'bloodGroup')) {
		if (body.bloodGroup === null) {
			bloodGroup = null;
		} else if (isBloodGroup(body.bloodGroup)) {
			bloodGroup = body.bloodGroup;
		} else {
			res.status(400).json({
				ok: false,
				message: 'bloodGroup must be a valid blood group or null.',
			});
			return;
		}
	}
	const session = res.locals.session as
		| { id: string; type: 'staffMember' | 'donor' }
		| undefined;

	if (!id) {
		res.status(404).json({
			ok: false,
			message: 'Id was not found!',
		});
		return;
	}

	if (
		status !== VerificationStatus.VERIFIED
		&& status !== VerificationStatus.REJECTED
	) {
		res.status(400).json({
			ok: false,
			message: 'Status must be VERIFIED or REJECTED.',
		});
		return;
	}

	if (!session || session.type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can review donor registrations.',
		});
		return;
	}

	const staff = await prisma.staffMember.findUnique({
		where: { id: session.id },
		select: { role: true },
	});

	if (
		!staff
		|| (staff.role !== 'MEDICAL_VERIFIER' && staff.role !== 'HOSPITAL_ADMIN')
	) {
		res.status(403).json({
			ok: false,
			message: 'Only medical verifiers or hospital administrators can review registrations.',
		});
		return;
	}

	try {
		const donor = await prisma.donor.update({
			where: { id },
			data: {
				verificationStatus: status,
				...(bloodGroup !== undefined ? { bloodGroup } : {}),
			},
			omit: { passwordHash: true },
		});
		res.status(200).json({
			ok: true,
			message: 'Donor verification status updated successfully!',
			data: donor,
		});
	} catch (err) {
		// P2025: no donor with this id. P2023/P2007: the id isn't a valid UUID.
		if (['P2025', 'P2023', 'P2007'].includes(prismaErrorCode(err) ?? '')) {
			res.status(404).json({ ok: false, message: 'Donor not found' });
			return;
		}
		sendServerError(res, err, 'Something went wrong!');
	}
};
