import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_ALGORITHM } from '../config/env.js';
import { prismaClient } from '../lib/prisma.js';

export interface JwtPayload {
	id: string;
	email: string;
	type: 'staffMember' | 'donor';
}

export interface AuthLocals {
	session: JwtPayload;
}

export const auth = async (
	req: Request,
	res: Response,
	next: NextFunction,
): Promise<void> => {
	const jwtSecret = process.env.JWT_SECRET;
	if (!jwtSecret) {
		res.status(500).json({
			ok: false,
			message: "Authentication isn't configured",
		});
		return;
	}
	//////////
	const authorization = req.header('Authorization');
	const match = authorization?.match(/^Bearer\s+(\S+)$/i);
	if (!match) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	//////////
	// 1) Verify the token. Bad signature, malformed or expired -> 401.
	let jwtPayload: Partial<JwtPayload>;
	try {
		// Only HS256: a token claiming any other algorithm (e.g. "none") is rejected.
		const decoded = jwt.verify(match[1] as string, jwtSecret, {
			algorithms: [JWT_ALGORITHM],
		});
		if (typeof decoded !== 'object' || decoded === null) {
			throw new jwt.JsonWebTokenError('Invalid token payload');
		}
		jwtPayload = decoded as Partial<JwtPayload>;
	} catch (err) {
		res.status(401).json({
			ok: false,
			message:
				err instanceof jwt.TokenExpiredError
					? 'Session expired, please sign in again'
					: 'Unauthorized',
		});
		return;
	}
	///////////////
	// 2) The payload must carry an id and a known account type.
	const { id, email, type } = jwtPayload;
	if (!id || (type !== 'donor' && type !== 'staffMember')) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	///////////////
	// 3) The account must still exist and be active.
	try {
		const user = //
			type === 'donor'
				? await prismaClient.donor.findUnique({ where: { id } })
				: await prismaClient.staffMember.findUnique({ where: { id } });
		///////////////
		if (!user) {
			res.status(401).json({
				ok: false,
				message: 'This user account was not found',
			});
			return;
		}
		if (user.status !== 'ACTIVE') {
			res.status(403).json({
				ok: false,
				message: `This user account is ${user.status.toLowerCase()}`,
			});
			return;
		}
	} catch (err) {
		// A database failure is a server error, not an authentication failure.
		// Log the detail; never send internal errors to the client.
		console.error('[auth] could not load the session account', err);
		res.status(500).json({
			ok: false,
			message: 'Could not verify the session, please try again',
		});
		return;
	}
	///////////////
	// store a session in response locals, and
	// proceed to the next middleware/handler
	res.locals.session = { id, email: email ?? '', type } as JwtPayload;
	next();
};

// Works with the id in req.params
export const owner = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const paramsId = req.params.id;
	//////////////////
	if (
		!resSession
		|| !resSession.type
		|| (resSession.type !== 'donor' && resSession.type !== 'staffMember')
	) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	//////////////
	const user =
		resSession.type === 'staffMember'
			? await prismaClient.staffMember.findUnique({
					where: { id: resSession.id },
				})
			: await prismaClient.donor.findUnique({
					where: { id: resSession.id },
				});
	// // // // // //
	if (!user) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	////////////////
	const isOwner = user.id === paramsId;
	////////////////
	if (!isOwner) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	////////////////
	next();
};

// This works only with staff members
export const selfOrAdmin = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const id = resSession?.id;
	const type = resSession?.type;
	const paramsId = req.params.id;
	//////////////////
	if (!resSession || !id || !type) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	// Signed in, but as a donor: authenticated, just not allowed.
	if (type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can access this resource',
		});
		return;
	}
	//////////////
	const user = await prismaClient.staffMember.findUnique({
		where: { id },
	});

	// // // // // //
	if (!user) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	////////////////
	const isOwner = user.id == paramsId;
	const isAdmin = user.role === 'HOSPITAL_ADMIN';
	////////////////
	if (!isOwner && !isAdmin) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	/////////////////////
	next();
};

export const admin = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const id = resSession?.id;
	const type = resSession?.type;
	//////////////////
	if (!resSession || !id || !type) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	// Signed in, but as a donor: authenticated, just not allowed.
	if (type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can access this resource',
		});
		return;
	}
	////////////////
	const user = await prismaClient.staffMember.findUnique({
		where: { id },
	});
	////////////////
	if (!user) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	////////////////
	const isAdmin = user.role === 'HOSPITAL_ADMIN';
	////////////////
	if (!isAdmin) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	/////////////////////
	next();
};

export const verifier = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const id = resSession?.id;
	const type = resSession?.type;
	//////////////////
	if (!resSession || !id || !type) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	// Signed in, but as a donor: authenticated, just not allowed.
	if (type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can access this resource',
		});
		return;
	}
	////////////////
	const user = await prismaClient.staffMember.findUnique({
		where: { id },
	});
	////////////////
	if (!user) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	////////////////
	const isAdmin = user.role === 'MEDICAL_VERIFIER';
	////////////////
	if (!isAdmin) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	/////////////////////
	next();
};

export const coordinator = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const id = resSession?.id;
	const type = resSession?.type;
	//////////////////
	if (!resSession || !id || !type) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	// Signed in, but as a donor: authenticated, just not allowed.
	if (type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can access this resource',
		});
		return;
	}
	////////////////
	const user = await prismaClient.staffMember.findUnique({
		where: { id },
	});
	////////////////
	if (!user) {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
		});
		return;
	}
	////////////////
	const isAdmin = user.role === 'COORDINATOR';
	////////////////
	if (!isAdmin) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	/////////////////////
	next();
};

// Any active staff member (any role). Must run after `auth`.
export const staff = async (
	_req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	const session = (res.locals as Partial<AuthLocals>).session;
	if (!session?.id || session.type !== 'staffMember') {
		res.status(403).json({
			ok: false,
			message: 'Only hospital staff can access this resource',
		});
		return;
	}
	next();
};

// The donor whose id is in req.params.id, or any staff member. Must run after `auth`.
export const selfOrStaff = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	const session = (res.locals as Partial<AuthLocals>).session;
	const isSelf = session?.type === 'donor' && session.id === req.params.id;
	if (!session?.id || (!isSelf && session.type !== 'staffMember')) {
		res.status(403).json({
			ok: false,
			message: 'Action Forbidden !!',
		});
		return;
	}
	next();
};

/* ---------------------------------------------------------------------- */
/* Hospital scoping: staff (admins included) may only act on their own    */
/* hospital. These guards must run after `auth` (and usually `admin`).    */
/* ---------------------------------------------------------------------- */

const routeParam = (req: Request, name: string): string | undefined => {
	const value = req.params[name] as string | string[] | undefined;
	return Array.isArray(value) ? value[0] : value;
};

/**
 * Builds a guard that compares the caller's hospital with the hospital the
 * request targets. `resolveTarget` returns that hospital id, or `null` when the
 * target record does not exist (-> 404).
 */
const requireSameHospital =
	(
		resolveTarget: (req: Request) => Promise<string | null> | string | null,
		notFoundMessage = 'Not found',
	) =>
	async (
		req: Request,
		res: Response<unknown, AuthLocals>,
		next: NextFunction,
	): Promise<void> => {
		const session = (res.locals as Partial<AuthLocals>).session;
		if (!session?.id || session.type !== 'staffMember') {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can access this resource',
			});
			return;
		}
		try {
			const [caller, targetHospitalId] = await Promise.all([
				prismaClient.staffMember.findUnique({
					where: { id: session.id },
					select: { hospitalId: true },
				}),
				resolveTarget(req),
			]);
			if (!caller) {
				res.status(401).json({ ok: false, message: 'Unauthorized' });
				return;
			}
			if (targetHospitalId === null) {
				res.status(404).json({ ok: false, message: notFoundMessage });
				return;
			}
			if (targetHospitalId !== caller.hospitalId) {
				res.status(403).json({
					ok: false,
					message: 'You can only manage your own hospital',
				});
				return;
			}
			next();
		} catch (err) {
			console.error('[auth] could not check hospital scope', err);
			res.status(500).json({
				ok: false,
				message: 'Could not check access, please try again',
			});
		}
	};

/** The hospital id in a route param (`:id` for /hospitals, `:hid` for /staff/hospital). */
export const ownHospital = (param = 'id') =>
	requireSameHospital((req) => routeParam(req, param) ?? null);

/** The staff member in `:id` must work at the caller's hospital. */
export const sameHospitalStaff = requireSameHospital(async (req) => {
	const id = routeParam(req, 'id');
	if (!id) return null;
	const target = await prismaClient.staffMember
		.findUnique({ where: { id }, select: { hospitalId: true } })
		// A malformed (non-UUID) id makes Postgres reject the query: treat as not found.
		.catch(() => null);
	return target?.hospitalId ?? null;
}, 'Staff member was not found');

/** Blocks admins from changing their own role or account status (avoids lock-outs). */
export const notSelf = (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): void => {
	if (routeParam(req, 'id') === (res.locals as Partial<AuthLocals>).session?.id) {
		res.status(403).json({
			ok: false,
			message: 'You cannot change your own role or account status',
		});
		return;
	}
	next();
};
