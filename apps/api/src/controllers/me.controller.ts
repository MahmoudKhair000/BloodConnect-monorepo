import type { Request, Response } from 'express';
import { prismaClient as prisma } from '../lib/prisma.js';
import type { AuthLocals } from '../middlewares/auth.middleware.js';
import { sendServerError } from '../utils/http-errors.js';

// GET /me — the signed-in account, fresh from the database. The client calls
// it on load so a blood group, role or status changed by someone else shows up
// without signing in again. `auth` has already checked the account is ACTIVE.
export const getMe = async (
	_req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const { id, type } = res.locals.session;
	try {
		const account =
			type === 'donor'
				? await prisma.donor.findUnique({
						where: { id },
						omit: { passwordHash: true },
					})
				: await prisma.staffMember.findUnique({
						where: { id },
						omit: { passwordHash: true },
					});
		if (!account) {
			res.status(401).json({ ok: false, message: 'This user account was not found' });
			return;
		}
		res.status(200).json({
			ok: true,
			message: 'Signed-in account retrieved',
			data: { type, ...account },
		});
	} catch (err) {
		sendServerError(res, err, 'Could not load your account');
	}
};
