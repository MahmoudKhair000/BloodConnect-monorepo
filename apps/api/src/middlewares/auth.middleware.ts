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
	try {
		const jwtPayload = //verify //(token, env_secret)
			jwt.verify(match[1] as string, jwtSecret) as JwtPayload;
		if (!jwtPayload || !jwtPayload.id || !jwtPayload.type) return;
		///////////////
		const { id, email, type } = jwtPayload as JwtPayload;
		///////////////
		const user = //
			type === 'donor'
				? await prismaClient.donor.findUnique({ where: { id } })
				: await prismaClient.staffMember.findUnique({ where: { id } });
		///////////////
		if (!user) {
			res.status(402).json({
				ok: false,
				message: `This user account is not found!!`,
			});
			return;
		} else if (user.status !== 'ACTIVE') {
			res.status(403).json({
				ok: false,
				message: `This user account is ${user.status.toLowerCase}!!`,
			});
			return;
		}
		// store a session in response locals, and
		// proceed to the next async after-middleware function
		res.locals.session = { id, email, type } as JwtPayload;
		///////////////
		next();
		///////////////
	} catch (err) {
		if (err instanceof jwt.JsonWebTokenError) {
			res.status(403).json({
				ok: false,
				message: 'Unauthorized',
			});
		} else if (err instanceof Error) {
			res.status(403).json({
				ok: false,
				message: 'Unauthorized',
			});
		}
		throw err;
	}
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
export const ownerOrAdmin = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
	next: NextFunction,
): Promise<void> => {
	//////////////////
	const resSession = (res.locals as AuthLocals).session;
	const { id, type } = resSession;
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
	const { id, type } = resSession;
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
	const { id, type } = resSession;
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
	const { id, type } = resSession;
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
