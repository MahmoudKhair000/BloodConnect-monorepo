import type { Request, Response } from 'express';
import { prismaClient as prisma } from '../lib/prisma.js';
import validator from 'validator';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { BloodGroup, VerificationStatus } from '../generated/prisma/enums.js';
import type { BloodGroup as BloodGroupType } from '../generated/prisma/enums.js';

const isBloodGroup = (value: unknown): value is BloodGroupType =>
	Object.values(BloodGroup).some((bloodGroup) => bloodGroup === value);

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
		const errMsg =
			err instanceof Error ? err.message : 'Something went Wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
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
		const errMsg =
			err instanceof Error ? err.message : 'Something went Wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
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
		const errMsg =
			err instanceof Error ? err.message : 'Something went Wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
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
	const passwordHash = await bcrypt.hash(password, 12);
	// SERVER TRY/CATCH(500) BLOCK
	try {
		const newDonor = await prisma.donor.create({
			data: {
				email,
				lastName,
				firstName,
				bloodGroup,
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
		const errMsg =
			err instanceof Error ? err.message : 'Something went Wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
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
		res.status(402).json({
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
		if (!donorUser) {
			res.status(404).json({
				ok: false,
				message: 'Donor user was not found !!',
			});
			return;
		}
		////////
		const isValid = await bcrypt.compare(password, donorUser.passwordHash);
		if (!isValid) {
			res.status(402).json({
				ok: false,
				message: 'Wrong password!',
			});
			///////
			return;
		}
		///////////////////////////
		const token = jwt.sign(
			{
				id: donorUser.id,
				email: donorUser.email,
				type: 'donor',
			},
			jwtSecret,
			{
				expiresIn: '1 hour',
			},
		);
		const safeDonor = {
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
		res.status(200).json({
			ok: true,
			message: 'Donor logged in successfully!',
			data: {
				user: safeDonor,
				token,
			},
		});
	} catch (err) {
		console.error(err);
		const errMsg = err instanceof Error ? err.message : 'Something went wrong!';
		res.status(500).json({
			ok: false,
			message: errMsg,
		});
	}
};
/***************************************************************************/
export const editDonor = async (req: Request, res: Response): Promise<void> => {
	// REQUSET VARIABLES
	const donorUpdate = req.body;
	const { id } = req.params as { id: string };

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!id) {
		res.status(404).json({
			ok: false,
			message: 'Id was not found !!',
		});
		return;
	}

	try {
		// // SERVER TRY/CATCH(500) BLOCK
		const newDonor = await prisma.donor.update({
			where: { id },
			data: donorUpdate,
		});
		res.status(200).json({
			ok: true,
			message: 'done successfully!',
			data: newDonor,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went Wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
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
		});
		res.status(200).json({
			ok: true,
			message: 'Donor verification status updated successfully!',
			data: donor,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};
