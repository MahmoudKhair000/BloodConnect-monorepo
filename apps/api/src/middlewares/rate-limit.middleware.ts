import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

const clientIp = (req: Request) => ipKeyGenerator(req.ip ?? 'unknown');

const emailFrom = (req: Request) => {
	const email = (req.body as { email?: unknown } | undefined)?.email;
	return typeof email === 'string' ? email.trim().toLowerCase() : '';
};

const tooManyRequests = (message: string) => ({ ok: false, message });

/**
 * Sign-in style endpoints (login, self-reactivation): at most 10 failed
 * attempts per IP + email in 15 minutes. Successful attempts don't count, so a
 * user who signs in normally is never blocked. Keying on the email as well
 * means many users behind one IP (e.g. the Next.js proxy) don't block each
 * other.
 */
export const signInLimiter = rateLimit({
	windowMs: FIFTEEN_MINUTES,
	limit: 10,
	skipSuccessfulRequests: true,
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	keyGenerator: (req) => `${clientIp(req)}:${emailFrom(req)}`,
	message: tooManyRequests(
		'Too many sign-in attempts. Please wait 15 minutes and try again.',
	),
});

/** Donor registration: at most 10 new accounts per IP per hour. */
export const registrationLimiter = rateLimit({
	windowMs: ONE_HOUR,
	limit: 10,
	standardHeaders: 'draft-8',
	legacyHeaders: false,
	keyGenerator: clientIp,
	message: tooManyRequests(
		'Too many accounts created from this network. Please try again later.',
	),
});
