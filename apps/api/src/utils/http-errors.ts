import type { Response } from 'express';

/**
 * Sends a 500 without leaking internals: the error (Prisma messages, file
 * paths, stack) is logged on the server and the client gets `publicMessage`.
 */
export function sendServerError(
	res: Response,
	err: unknown,
	publicMessage = 'Something went wrong, please try again',
): void {
	console.error(`[api] ${res.req.method} ${res.req.originalUrl} failed:`, err);
	if (res.headersSent) return;
	res.status(500).json({ ok: false, message: publicMessage });
}
