import type { NextFunction, Request, Response } from 'express';
import { sendServerError } from '../utils/http-errors.js';

// Last in the chain (see app.ts). Controllers answer their own errors; these
// catch what gets past them, so clients always get JSON and never Express's
// default HTML page with a stack trace.

/** Unknown route: JSON 404. */
export function notFound(req: Request, res: Response): void {
	res.status(404).json({ ok: false, message: `No route for ${req.method} ${req.path}` });
}

/** Errors passed to next() or thrown in a handler (Express 5 forwards rejected promises). */
export function errorHandler(
	err: unknown,
	_req: Request,
	res: Response,
	next: NextFunction,
): void {
	if (res.headersSent) {
		next(err);
		return;
	}
	// Client errors raised by body-parser (malformed JSON, body too large, ...)
	// carry a 4xx status and a safe `expose` flag.
	const httpError = err as { status?: number; statusCode?: number; expose?: boolean; type?: string };
	const status = httpError.status ?? httpError.statusCode;
	if (status && status >= 400 && status < 500) {
		res.status(status).json({
			ok: false,
			message:
				httpError.type === 'entity.parse.failed'
					? 'The request body is not valid JSON'
					: httpError.expose && err instanceof Error
						? err.message
						: 'Bad request',
		});
		return;
	}
	sendServerError(res, err);
}
