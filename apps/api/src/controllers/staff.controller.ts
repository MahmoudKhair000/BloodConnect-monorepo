import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { prismaClient as prisma } from '../lib/prisma.js';
import { sendServerError } from '../utils/http-errors.js';
import type { AuthLocals } from '../middlewares/auth.middleware.js';

/** Hospital of the signed-in staff member (the routes guarantee one exists). */
const getCallerHospitalId = async (res: Response) => {
	const session = (res.locals as Partial<AuthLocals>).session;
	if (!session?.id || session.type !== 'staffMember') return null;
	const caller = await prisma.staffMember.findUnique({
		where: { id: session.id },
		select: { hospitalId: true },
	});
	return caller?.hospitalId ?? null;
};

/** Prisma's unique-constraint error (e.g. an email that is already taken). */
const isUniqueViolation = (err: unknown) =>
	typeof err === 'object' && err !== null && 'code' in err && err.code === 'P2002';

/** Roles that can be given when creating a staff member (admin has its own route). */
const creatableStaffRoles = ['COORDINATOR', 'MEDICAL_VERIFIER'] as const;

/* Reading staff members */
export const getAllStaff = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// SERVER TRY/CATCH(500) BLOCK
	try {
		// Admins only see the staff of their own hospital.
		const hospitalId = await getCallerHospitalId(res);
		if (!hospitalId) {
			res.status(401).json({ ok: false, message: 'Unauthorized' });
			return;
		}
		const staff = await prisma.staffMember.findMany({
			where: { hospitalId },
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
		sendServerError(res, err, 'Something went wrong in server!!');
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
		sendServerError(res, err, 'Something went wrong in server!!');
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
		sendServerError(res, err, 'Something went wrong in server!!');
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
		res.status(403).json({
			ok: false,
			message: 'You are not allowed to add this admin role!!',
		});
		///////
		return;
	}
	if (!firstName || !lastName || !email || !password) {
		res.status(400).json({
			ok: false,
			message: 'Make sure all inputs are included!!',
		});
		///////
		return;
	}
	if (typeof email !== 'string' || !validator.isEmail(email)) {
		res.status(400).json({ ok: false, message: 'A valid email is required' });
		return;
	}
	if (!creatableStaffRoles.includes(role)) {
		res.status(400).json({
			ok: false,
			message: 'role must be COORDINATOR or MEDICAL_VERIFIER',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		// New staff always join the admin's own hospital. A different
		// hospitalId in the body is refused rather than silently ignored.
		const callerHospitalId = await getCallerHospitalId(res);
		if (!callerHospitalId) {
			res.status(401).json({ ok: false, message: 'Unauthorized' });
			return;
		}
		if (hospitalId !== undefined && hospitalId !== callerHospitalId) {
			res.status(403).json({
				ok: false,
				message: 'You can only add staff to your own hospital',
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
				hospitalId: callerHospitalId,
			},
			omit: { passwordHash: true },
		});
		/////////////
		res.status(200).json({
			ok: true,
			message: 'Staff member created successfully!!',
			data: staffMember,
		});
	} catch (err) {
		if (isUniqueViolation(err)) {
			res.status(409).json({ ok: false, message: 'That email is already in use' });
			return;
		}
		sendServerError(res, err, 'Something went wrong in server!!');
	}
};

export const loginStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { email, password } = (req.body ?? {}) as Record<string, unknown>;
	const jwtSecret = process.env.JWT_SECRET;

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!jwtSecret) {
		res.status(500).json({
			ok: false,
			message: 'Authentication is not set up!!',
		});
		return;
	}

	if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
		res.status(400).json({
			ok: false,
			message: 'Make sure email and password are included!!',
		});
		///////
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const user = await prisma.staffMember.findUnique({ where: { email } });
		// Same answer for an unknown email and a wrong password, so the
		// endpoint can't be used to find out which emails are registered.
		if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
			res.status(401).json({ ok: false, message: 'Wrong email or password' });
			return;
		}
		// An inactive or suspended account would get a token that every other
		// endpoint rejects; refuse it here with a clear message instead.
		if (user.status !== 'ACTIVE') {
			res.status(403).json({
				ok: false,
				code: user.status === 'SUSPENDED' ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_INACTIVE',
				message: `This staff account is ${user.status.toLowerCase()}; contact a hospital administrator`,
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
		sendServerError(res, err, 'Could not sign in, please try again');
	}
};

// Fields an admin may change through this endpoint. Role, status, hospital
// and password have their own rules and are never written from here.
export const editStaffMember = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const { id } = req.params as { id: string };
	const body = req.body as Record<string, unknown> | undefined;

	if (!id || !validator.isUUID(id)) {
		res.status(400).json({ ok: false, message: 'A valid staff member id is required' });
		return;
	}
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		res.status(400).json({ ok: false, message: 'A JSON object body is required' });
		return;
	}

	const data: { firstName?: string; lastName?: string; email?: string } = {};
	for (const field of ['firstName', 'lastName', 'email'] as const) {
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
	if (data.email !== undefined && !validator.isEmail(data.email)) {
		res.status(400).json({ ok: false, message: 'A valid email is required' });
		return;
	}
	if (Object.keys(data).length === 0) {
		res.status(400).json({
			ok: false,
			message: 'Provide at least one of: firstName, lastName, email',
		});
		return;
	}

	try {
		const staffMember = await prisma.staffMember.update({
			where: { id },
			data,
			omit: { passwordHash: true },
		});
		res.status(200).json({
			ok: true,
			message: 'Staff member was updated successfully!!',
			data: staffMember,
		});
	} catch (err) {
		if (isUniqueViolation(err)) {
			res.status(409).json({ ok: false, message: 'That email is already in use' });
			return;
		}
		console.error('[staff] could not update staff member', err);
		res.status(500).json({ ok: false, message: 'Could not update the staff member' });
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
			omit: { passwordHash: true },
		});
		res.status(200).json({
			ok: true,
			message: 'Staff role changed successfully!!',
			data: staffMember,
		});
	} catch (err) {
		sendServerError(res, err, 'Something went wrong!!');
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
			omit: { passwordHash: true },
		});
		res.status(200).json({
			ok: true,
			message: `Staff member account ${action}d successfully!!`,
			data: staffMember,
		});
	} catch (err) {
		sendServerError(res, err, 'Something went wrong in server!!');
	}
};
