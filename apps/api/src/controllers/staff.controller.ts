import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { prismaClient as prisma } from '../lib/prisma.js';

/* Reading staff members */
export const getAllStaff = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// SERVER TRY/CATCH(500) BLOCK
	try {
		const staff = await prisma.staffMember.findMany({
			omit: { passwordHash: true, role: true },
		});
		/////////
		if (!staff || staff.length === 0) {
			res.status(404).json({
				ok: false,
				message: 'No staff were found!!',
			});
			///////
			return;
		}
		/////////
		res.status(200).json({
			ok: true,
			message: 'Staff retreived successfully!!',
			data: staff,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const getHospitalStaff = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET  VARIABLES
	const { hid: hospitalId } = req.params;
	if (!hospitalId || typeof hospitalId !== 'string') {
		res.status(400).json({
			ok: false,
			message: 'Hospital Id was not provided!!',
		});
		return;
	}
	// SERVER TRY/CATCH(500) BLOCK
	try {
		const staff = await prisma.staffMember.findMany({
			where: { hospitalId },
			omit: { passwordHash: true },
		});

		if (!staff || staff.length === 0) {
			res.status(404).json({
				ok: false,
				message: 'No staff were found!!',
			});
			return;
		}

		res.status(200).json({
			ok: true,
			message: 'Staff retreived successfully!!',
			data: staff,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const getStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { id } = req.params;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!id || typeof id !== 'string') {
		res.status(400).json({
			ok: false,
			message: 'Staff member id was not found',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const staffMember = await prisma.staffMember.findUnique({
			where: { id },
			omit: { passwordHash: true },
		});
		/////////
		if (!staffMember) {
			res.status(404).json({
				ok: false,
				message: 'Staff member was not found!!',
			});
			///////
			return;
		}
		/////////
		res.status(200).json({
			ok: true,
			message: 'Staff member retreived successfully!!',
			data: staffMember,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

/* Account sign in and up, and edit */
export const addStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { firstName, lastName, role, email, password, hospitalId } = req.body;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (role === 'HOSPITAL_ADMIN') {
		res.status(402).json({
			ok: false,
			message: 'You are not allowed to add this admin role!!',
		});
		///////
		return;
	}
	if (!firstName || !lastName || !email || !password || !hospitalId) {
		res.status(401).json({
			ok: false,
			message: 'Make sure all inputs are included!!',
		});
		///////
		return;
	}

	if (typeof hospitalId !== 'string' || !validator.isUUID(hospitalId)) {
		res.status(400).json({
			ok: false,
			message: 'A valid hospital Id is required!!',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const hospital = await prisma.hospital.findUnique({
			where: { id: hospitalId },
			select: { id: true },
		});
		if (!hospital) {
			res.status(404).json({
				ok: false,
				message: 'Hospital was not found!!',
			});
			return;
		}

		const passwordHash = await bcrypt.hash(password, 12);
		const staffMember = await prisma.staffMember.create({
			data: {
				firstName,
				lastName,
				email,
				role,
				passwordHash,
				hospitalId,
			},
		});
		/////////////
		res.status(200).json({
			ok: true,
			message: 'Staff member created successfully!!',
			data: staffMember,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const loginStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { email, password } = req.body as { email: string; password: string };
	const jwtSecret = process.env.JWT_SECRET;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!jwtSecret) {
		res.status(500).json({
			ok: false,
			message: 'Authentication is not set up!!',
		});
		return;
	}

	if (!email || !password) {
		res.status(402).json({
			ok: false,
			message: 'Make sure email and password are included!!',
		});
		///////
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const user = await prisma.staffMember.findUnique({ where: { email } });
		if (!user) {
			res.status(404).json({
				ok: true,
				message: 'No staff member with that email was found!!',
			});
			///////
			return;
		}

		const isValid = await bcrypt.compare(password, user.passwordHash);
		if (!isValid) {
			res.status(402).json({
				ok: false,
				message: 'Wrong password!!',
			});
			return;
		}

		const token = jwt.sign(
			{ id: user.id, email: user.email, type: 'staffMember' },
			jwtSecret,
			{ expiresIn: '3 hours' },
		);

		const safeUser = {
			id: user.id,
			firstName: user.firstName,
			lastName: user.lastName,
			email: user.email,
			hospitalId: user.hospitalId,
			role: user.role,
			status: user.status,
		};
		res.status(200).json({
			ok: true,
			message: 'Staff member signed in successfully!!',
			token,
			user: safeUser,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const editStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { id } = req.params as { id: string };
	const update = req.body;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if ('role' in update || 'hospitalId' in update) {
		res.status(403).json({
			ok: false,
			message: 'Role could not be updated through this endpoint!!',
		});
		return;
	}

	if (!id) {
		res.status(402).json({
			ok: false,
			message: 'id was not found!!',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const staffMember = await prisma.staffMember.update({
			where: { id },
			data: update,
		});

		res.status(200).json({
			ok: true,
			message: 'Staff member was updated successfully!!',
			data: staffMember,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

/* Account role */
const staffRoles = {
	admin: 'HOSPITAL_ADMIN',
	verifier: 'MEDICAL_VERIFIER',
	coordinator: 'COORDINATOR',
} as const;

export const updateStaffRole = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
	const role = Array.isArray(req.params.role)
		? req.params.role[0]
		: req.params.role;
	if (!id || !role || !Object.hasOwn(staffRoles, role)) {
		res.status(400).json({
			ok: false,
			message: 'A valid staff member id and role are required',
		});
		return;
	}
	const selectedRole = staffRoles[role as keyof typeof staffRoles];

	try {
		const staffMember = await prisma.staffMember.update({
			where: { id },
			data: { role: selectedRole },
		});
		res.status(200).json({
			ok: true,
			message: 'Staff role changed successfully!!',
			data: staffMember,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

/* Account status */
const staffStatusActions = {
	activate: 'ACTIVE',
	inactivate: 'INACTIVE',
	suspend: 'SUSPENDED',
} as const;

export const updateStaffStatus = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id = Array.isArray(req.params.id) //
		? req.params.id[0]
		: req.params.id;

	const action = Array.isArray(req.params.action) //
		? req.params.action[0]
		: req.params.action;

	if (!id || !action || !Object.hasOwn(staffStatusActions, action)) {
		res.status(400).json({
			ok: false,
			message: 'A valid staff member id and status action are required',
		});
		return;
	}
	const status = staffStatusActions[action as keyof typeof staffStatusActions];

	try {
		const staffMember = await prisma.staffMember.update({
			where: { id },
			data: { status },
		});
		res.status(200).json({
			ok: true,
			message: `Staff member account ${action}d successfully!!`,
			data: staffMember,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};
