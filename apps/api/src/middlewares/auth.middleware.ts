import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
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
		const decoded = jwt.verify(match[1] as string, jwtSecret);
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
	if (!resSession || !id || !type || type !== 'staffMember') {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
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
	if (!resSession || !id || !type || type !== 'staffMember') {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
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
	if (!resSession || !id || !type || type !== 'staffMember') {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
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
	if (!resSession || !id || !type || type !== 'staffMember') {
		res.status(401).json({
			ok: false,
			message: 'Unauthorized',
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
