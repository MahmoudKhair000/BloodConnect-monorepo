// Server-side only: settings for the httpOnly session cookie that holds the
// API's JWT. Browser code never sees the token (see app/backend-api/[...path]).

export const SESSION_COOKIE = 'bc_session';

/** Express API origin (server-side; never exposed to the browser). */
export const apiOrigin = () =>
	(process.env.BLOODCONNECT_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

/**
 * API paths that sign a user in. On success the proxy moves the token from the
 * response body into the cookie. maxAge matches the JWT lifetime set by the
 * API (donor 1 hour, staff 3 hours).
 */
export const signInPaths: Record<string, { maxAge: number }> = {
	'donors/login': { maxAge: 60 * 60 },
	'donors/reactivate': { maxAge: 60 * 60 },
	'staff/login': { maxAge: 3 * 60 * 60 },
};

export const sessionCookieOptions = (maxAge: number) => ({
	httpOnly: true,
	sameSite: 'lax' as const,
	secure: process.env.NODE_ENV === 'production',
	path: '/',
	maxAge,
});

/** True when the request's Origin header names a different host (a cross-site write). */
export function isCrossSiteRequest(headers: Headers) {
	const origin = headers.get('origin');
	if (!origin) return false; // same-origin fetches may omit it; SameSite=Lax still applies
	const host = headers.get('x-forwarded-host') ?? headers.get('host');
	try {
		return new URL(origin).host !== host;
	} catch {
		return true;
	}
}
