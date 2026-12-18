// Browser-side API helper. Requests go to the same-origin /backend-api proxy
// (app/backend-api/[...path]/route.ts), which adds the JWT from an httpOnly
// cookie. Browser code never reads, stores or sends the token itself.
const backendUrl = '/backend-api';

/** Fired on `window` when the API answers 401: the session is gone. */
export const UNAUTHORIZED_EVENT = 'bloodconnect:unauthorized';

/** An error returned by the API, with its HTTP status and optional `code`. */
export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly code?: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

type ApiSuccess<T> = {
	ok: boolean;
	message: string;
	data?: T;
	user?: unknown;
};

type ApiOptions = {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	body?: unknown;
};

// Sign-in endpoints answer 401 for a wrong password; that is not a lost session.
const signInPaths = new Set(['donors/login', 'staff/login', 'donors/reactivate']);

export async function apiRequest<T>(
	path: string,
	{ method = 'GET', body }: ApiOptions = {},
): Promise<T> {
	const cleanPath = path.replace(/^\//, '');
	const headers = new Headers();
	if (body !== undefined) headers.set('Content-Type', 'application/json');

	const response = await fetch(`${backendUrl}/${cleanPath}`, {
		method,
		headers,
		credentials: 'same-origin',
		body:
			body === undefined //
				? undefined
				: JSON.stringify(body),
	});
	const result = (await response.json().catch(() => null)) as
		| ApiSuccess<T>
		| { message?: string; code?: string }
		| null;

	if (!response.ok) {
		if (
			response.status === 401
			&& !signInPaths.has(cleanPath.split('?')[0])
			&& typeof window !== 'undefined'
		) {
			window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
		}
		throw new ApiError(
			result && 'message' in result && result.message
				? result.message
				: `Request failed (${response.status})`,
			response.status,
			result && 'code' in result && typeof result.code === 'string'
				? result.code
				: undefined,
		);
	}

	if (!result || !('ok' in result) || !result.ok) {
		throw new Error(
			result && 'message' in result && result.message
				? result.message
				: 'The server returned an invalid response.',
		);
	}

	return 'data' in result //
		? (result.data as T)
		: (result as T);
}

/** Clears the httpOnly session cookie (POST /session/logout). */
export async function endSession() {
	await fetch('/session/logout', {
		method: 'POST',
		credentials: 'same-origin',
	}).catch(() => undefined);
}
